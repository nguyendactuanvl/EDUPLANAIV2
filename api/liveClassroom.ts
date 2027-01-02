import crypto from "crypto";
import express, { type Request, type Response } from "express";

export type LiveActivityType =
  | "idle"
  | "wordcloud"
  | "mcq"
  | "truefalse"
  | "shortanswer"
  | "photo";

export type TrueFalseMode = "single" | "four";

export interface LiveActivityState {
  id: string;
  type: LiveActivityType;
  prompt: string;
  slideLabel?: string;
  allowMultiple?: boolean; // for wordcloud or mcq
  tfMode?: TrueFalseMode; // 'single' or 'four' (a, b, c, d)
  correctAnswer?: string; // e.g., 'A', 'A,C', 'D', 'Đ,S,Đ,S', '12.5'
  locked: boolean;
  resultsVisible: boolean;
  answerRevealed: boolean;
  startedAt: number;
}

export interface LiveParticipant {
  id: string;
  name: string;
  joinedAt: number;
  lastSeenAt: number;
}

export interface LiveSubmission {
  id: string;
  activityId: string;
  activityType: LiveActivityType;
  studentId: string;
  studentName: string;
  value?: string; // text/choice/json summary
  choices?: string[]; // for mcq
  tfValues?: Record<string, boolean>; // { single: true } or { a: true, b: false, c: true, d: false }
  photoDataUrl?: string; // compressed image data URL
  caption?: string;
  createdAt: number;
  updatedAt: number;
}

interface InternalRoom {
  code: string;
  title: string;
  hostToken: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  activity: LiveActivityState;
  participants: Map<string, LiveParticipant>;
  submissions: LiveSubmission[];
  sseClients: Set<Response>;
  heartbeatTimer: NodeJS.Timeout | null;
}

const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_ROOMS = 80;
const MAX_PARTICIPANTS_PER_ROOM = 250;
const MAX_SUBMISSIONS_PER_ACTIVITY = 600;
const MAX_PHOTOS_PER_ACTIVITY = 60;
const MAX_PHOTO_DATA_URL_LEN = 650_000; // ~480KB raw JPEG
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I

const rooms = new Map<string, InternalRoom>();

function randomCode(len = 6): string {
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function generateUniqueCode(): string {
  for (let i = 0; i < 20; i++) {
    const code = randomCode(6);
    if (!rooms.has(code)) return code;
  }
  return randomCode(7);
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen);
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
}

function isValidPhotoDataUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  if (raw.length < 32 || raw.length > MAX_PHOTO_DATA_URL_LEN) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw);
}

function createDefaultActivity(): LiveActivityState {
  return {
    id: makeId("act"),
    type: "idle",
    prompt: "",
    allowMultiple: false,
    tfMode: "four",
    correctAnswer: "",
    locked: false,
    resultsVisible: true,
    answerRevealed: false,
    startedAt: Date.now(),
  };
}

function cleanupExpiredRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      closeRoomInternal(room, "expired");
      rooms.delete(code);
    }
  }
  if (rooms.size > MAX_ROOMS) {
    const sorted = Array.from(rooms.values()).sort((a, b) => a.updatedAt - b.updatedAt);
    const toRemove = sorted.slice(0, rooms.size - MAX_ROOMS);
    for (const r of toRemove) {
      closeRoomInternal(r, "capacity");
      rooms.delete(r.code);
    }
  }
}

const cleanupInterval = setInterval(cleanupExpiredRooms, 15 * 60 * 1000);
cleanupInterval.unref?.();

function serializeRoomForTeacher(room: InternalRoom) {
  const activeSubs = room.submissions.filter((s) => s.activityId === room.activity.id);
  return {
    code: room.code,
    title: room.title,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    version: room.version,
    activity: room.activity,
    participantCount: room.participants.size,
    participants: Array.from(room.participants.values())
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .slice(0, 120),
    submissions: activeSubs,
  };
}

function serializeRoomForStudent(room: InternalRoom, studentId?: string) {
  const activeSubs = room.submissions.filter((s) => s.activityId === room.activity.id);
  const mySubmissions = studentId
    ? activeSubs.filter((s) => s.studentId === studentId)
    : [];

  // Only reveal aggregate summary when teacher allows resultsVisible (or idle)
  let summary: Record<string, unknown> | null = null;
  if (room.activity.resultsVisible && room.activity.type !== "idle" && room.activity.type !== "photo") {
    if (room.activity.type === "mcq") {
      const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
      for (const s of activeSubs) {
        const list = Array.isArray(s.choices) && s.choices.length > 0 ? s.choices : s.value ? [s.value] : [];
        for (const c of list) {
          if (c in counts) counts[c]++;
        }
      }
      summary = { total: activeSubs.length, counts };
    } else if (room.activity.type === "truefalse") {
      const keys = room.activity.tfMode === "single" ? ["single"] : ["a", "b", "c", "d"];
      const counts: Record<string, { true: number; false: number }> = {};
      for (const k of keys) counts[k] = { true: 0, false: 0 };
      for (const s of activeSubs) {
        if (!s.tfValues) continue;
        for (const k of keys) {
          if (s.tfValues[k] === true) counts[k].true++;
          else if (s.tfValues[k] === false) counts[k].false++;
        }
      }
      summary = { total: activeSubs.length, counts };
    } else if (room.activity.type === "wordcloud") {
      const map = new Map<string, { text: string; count: number }>();
      for (const s of activeSubs) {
        const raw = (s.value || "").trim();
        if (!raw) continue;
        const key = raw.toLowerCase();
        const existing = map.get(key);
        if (existing) existing.count++;
        else map.set(key, { text: raw, count: 1 });
      }
      summary = {
        total: activeSubs.length,
        words: Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 40),
      };
    } else if (room.activity.type === "shortanswer") {
      const map = new Map<string, { text: string; count: number }>();
      for (const s of activeSubs) {
        const raw = (s.value || "").trim();
        if (!raw) continue;
        const key = raw.toLowerCase().replace(/\s+/g, " ");
        const existing = map.get(key);
        if (existing) existing.count++;
        else map.set(key, { text: raw, count: 1 });
      }
      summary = {
        total: activeSubs.length,
        answers: Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 30),
      };
    }
  }

  return {
    code: room.code,
    title: room.title,
    updatedAt: room.updatedAt,
    version: room.version,
    activity: {
      ...room.activity,
      correctAnswer: room.activity.answerRevealed ? room.activity.correctAnswer : undefined,
    },
    participantCount: room.participants.size,
    submissionCount: activeSubs.length,
    mySubmissions: mySubmissions.map((s) => ({
      id: s.id,
      value: s.value,
      choices: s.choices,
      tfValues: s.tfValues,
      caption: s.caption,
      hasPhoto: Boolean(s.photoDataUrl),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    })),
    summary,
  };
}

function writeSseEvent(res: Response, event: string, data: unknown) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // ignore broken pipe; close handler removes client
  }
}

function broadcastRoom(room: InternalRoom) {
  room.version++;
  room.updatedAt = Date.now();
  const teacherPayload = serializeRoomForTeacher(room);

  for (const res of room.sseClients) {
    const meta = (res as any).__liveMeta as { role: "teacher" | "student"; studentId?: string } | undefined;
    if (meta?.role === "teacher") {
      writeSseEvent(res, "state", teacherPayload);
    } else {
      writeSseEvent(res, "state", serializeRoomForStudent(room, meta?.studentId));
    }
  }
}

function closeRoomInternal(room: InternalRoom, reason: string) {
  if (room.heartbeatTimer) {
    clearInterval(room.heartbeatTimer);
    room.heartbeatTimer = null;
  }
  for (const res of room.sseClients) {
    writeSseEvent(res, "closed", { reason });
    try {
      res.end();
    } catch {
      // ignore
    }
  }
  room.sseClients.clear();
}

function ensureHeartbeat(room: InternalRoom) {
  if (room.heartbeatTimer) return;
  room.heartbeatTimer = setInterval(() => {
    if (room.sseClients.size === 0) {
      if (room.heartbeatTimer) {
        clearInterval(room.heartbeatTimer);
        room.heartbeatTimer = null;
      }
      return;
    }
    for (const res of room.sseClients) {
      try {
        res.write(": ping\n\n");
      } catch {
        room.sseClients.delete(res);
      }
    }
  }, 20_000);
  room.heartbeatTimer.unref?.();
}

function safeTokenEqual(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireHost(room: InternalRoom, req: Request, res: Response): boolean {
  const token = String(req.headers["x-host-token"] || req.body?.hostToken || req.query?.hostToken || "");
  if (!safeTokenEqual(token, room.hostToken)) {
    res.status(403).json({ error: "Không có quyền điều khiển lớp học này." });
    return false;
  }
  return true;
}

const VALID_TYPES = new Set<LiveActivityType>([
  "idle",
  "wordcloud",
  "mcq",
  "truefalse",
  "shortanswer",
  "photo",
]);

export function createLiveClassroomRouter() {
  const router = express.Router();
  router.use(express.json({ limit: "2mb" }));

  // Teacher creates a new classroom room
  router.post("/rooms", (req, res) => {
    try {
      cleanupExpiredRooms();
      const code = generateUniqueCode();
      const hostToken = crypto.randomBytes(24).toString("hex");
      const title = sanitizeText(req.body?.title, 120) || "Lớp học tương tác";
      const now = Date.now();

      const room: InternalRoom = {
        code,
        title,
        hostToken,
        createdAt: now,
        updatedAt: now,
        version: 1,
        activity: createDefaultActivity(),
        participants: new Map(),
        submissions: [],
        sseClients: new Set(),
        heartbeatTimer: null,
      };

      rooms.set(code, room);
      res.status(201).json({
        hostToken,
        room: serializeRoomForTeacher(room),
      });
    } catch (err: any) {
      console.error("[liveClassroom] create room error:", err);
      res.status(500).json({ error: err?.message || "Không thể khởi tạo phòng học QR." });
    }
  });

  // Get room state (teacher gets full data with hostToken, student gets safe view)
  router.get("/rooms/:code", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Không tìm thấy lớp học hoặc phiên học đã kết thúc." });
    }
    const hostToken = String(req.headers["x-host-token"] || req.query?.hostToken || "");
    if (safeTokenEqual(hostToken, room.hostToken)) {
      return res.status(200).json({ role: "teacher", room: serializeRoomForTeacher(room) });
    }
    const studentId = sanitizeText(req.query?.studentId, 80);
    return res.status(200).json({ role: "student", room: serializeRoomForStudent(room, studentId) });
  });

  // Real-time Server-Sent Events stream
  router.get("/rooms/:code/events", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Không tìm thấy lớp học." });
    }

    const hostToken = String(req.query?.hostToken || req.headers["x-host-token"] || "");
    const isTeacher = safeTokenEqual(hostToken, room.hostToken);

    const studentId = sanitizeText(req.query?.studentId, 80);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    (res as any).__liveMeta = { role: isTeacher ? "teacher" : "student", studentId };
    room.sseClients.add(res);
    ensureHeartbeat(room);

    // Send immediate initial snapshot
    writeSseEvent(
      res,
      "state",
      isTeacher ? serializeRoomForTeacher(room) : serializeRoomForStudent(room, studentId)
    );

    req.on("close", () => {
      room.sseClients.delete(res);
    });
  });

  // Student joins room
  router.post("/rooms/:code/join", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Mã lớp học không tồn tại hoặc đã đóng." });
    }

    const name = sanitizeText(req.body?.studentName, 60);
    if (!name) {
      return res.status(400).json({ error: "Vui lòng nhập họ tên để tham gia." });
    }

    const studentId = sanitizeText(req.body?.studentId, 80) || makeId("stu");
    const now = Date.now();
    const existing = room.participants.get(studentId);
    if (!existing && room.participants.size >= MAX_PARTICIPANTS_PER_ROOM) {
      return res.status(429).json({ error: "Lớp học đã đạt giới hạn số học sinh tối đa." });
    }

    room.participants.set(studentId, {
      id: studentId,
      name,
      joinedAt: existing?.joinedAt || now,
      lastSeenAt: now,
    });

    broadcastRoom(room);
    res.status(200).json({
      studentId,
      studentName: name,
      room: serializeRoomForStudent(room, studentId),
    });
  });

  // Teacher updates room title
  router.patch("/rooms/:code", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(404).json({ error: "Không tìm thấy lớp học." });
    if (!requireHost(room, req, res)) return;

    const nextTitle = sanitizeText(req.body?.title, 120);
    if (nextTitle) room.title = nextTitle;
    broadcastRoom(room);
    res.status(200).json({ room: serializeRoomForTeacher(room) });
  });

  // Teacher launches or updates an interactive activity
  router.post("/rooms/:code/activity", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(404).json({ error: "Không tìm thấy lớp học." });
    if (!requireHost(room, req, res)) return;

    const rawType = String(req.body?.type || "idle") as LiveActivityType;
    if (!VALID_TYPES.has(rawType)) {
      return res.status(400).json({ error: "Loại hoạt động không hợp lệ." });
    }

    const mode = req.body?.mode === "update" ? "update" : "new";
    if (mode === "update" && room.activity.type === rawType) {
      if (typeof req.body?.prompt === "string") room.activity.prompt = sanitizeText(req.body.prompt, 300);
      if (typeof req.body?.slideLabel === "string") room.activity.slideLabel = sanitizeText(req.body.slideLabel, 120);
      if (typeof req.body?.allowMultiple === "boolean") room.activity.allowMultiple = req.body.allowMultiple;
      if (req.body?.tfMode === "single" || req.body?.tfMode === "four") room.activity.tfMode = req.body.tfMode;
      if (typeof req.body?.correctAnswer === "string") room.activity.correctAnswer = sanitizeText(req.body.correctAnswer, 120);
      if (typeof req.body?.locked === "boolean") room.activity.locked = req.body.locked;
      if (typeof req.body?.resultsVisible === "boolean") room.activity.resultsVisible = req.body.resultsVisible;
      if (typeof req.body?.answerRevealed === "boolean") room.activity.answerRevealed = req.body.answerRevealed;
    } else {
      room.activity = {
        id: makeId("act"),
        type: rawType,
        prompt: sanitizeText(req.body?.prompt, 300),
        slideLabel: sanitizeText(req.body?.slideLabel, 120),
        allowMultiple: Boolean(req.body?.allowMultiple),
        tfMode: req.body?.tfMode === "single" ? "single" : "four",
        correctAnswer: sanitizeText(req.body?.correctAnswer, 120),
        locked: false,
        resultsVisible: typeof req.body?.resultsVisible === "boolean" ? req.body.resultsVisible : rawType === "wordcloud" || rawType === "photo",
        answerRevealed: false,
        startedAt: Date.now(),
      };
      // Keep only current activity submissions (prevents unbounded photo memory growth)
      room.submissions = [];
    }

    broadcastRoom(room);
    res.status(200).json({ room: serializeRoomForTeacher(room) });
  });

  // Teacher clears current activity submissions
  router.post("/rooms/:code/clear", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(404).json({ error: "Không tìm thấy lớp học." });
    if (!requireHost(room, req, res)) return;

    room.submissions = [];
    room.activity.locked = false;
    room.activity.answerRevealed = false;
    room.activity.startedAt = Date.now();
    broadcastRoom(room);
    res.status(200).json({ room: serializeRoomForTeacher(room) });
  });

  // Teacher removes a single submission (e.g. inappropriate word or blurry photo)
  router.delete("/rooms/:code/submissions/:submissionId", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(404).json({ error: "Không tìm thấy lớp học." });
    if (!requireHost(room, req, res)) return;

    const subId = sanitizeText(req.params.submissionId, 100);
    room.submissions = room.submissions.filter((s) => s.id !== subId);
    broadcastRoom(room);
    res.status(200).json({ room: serializeRoomForTeacher(room) });
  });

  // Student submits response for current activity
  router.post("/rooms/:code/submit", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(404).json({ error: "Không tìm thấy lớp học." });

    const activity = room.activity;
    if (activity.type === "idle") {
      return res.status(409).json({ error: "Giáo viên chưa mở câu hỏi hoặc hoạt động." });
    }
    if (activity.locked) {
      return res.status(423).json({ error: "Giáo viên đã khóa nhận bài cho câu này." });
    }

    const studentId = sanitizeText(req.body?.studentId, 80);
    const studentName = sanitizeText(req.body?.studentName, 60);
    if (!studentId || !studentName) {
      return res.status(400).json({ error: "Thiếu thông tin học sinh. Vui lòng tham gia lại." });
    }

    const now = Date.now();
    const existingParticipant = room.participants.get(studentId);
    if (!existingParticipant && room.participants.size >= MAX_PARTICIPANTS_PER_ROOM) {
      return res.status(429).json({ error: "Lớp học đã đạt giới hạn sĩ số." });
    }
    room.participants.set(studentId, {
      id: studentId,
      name: studentName,
      joinedAt: existingParticipant?.joinedAt || now,
      lastSeenAt: now,
    });

    if (room.submissions.length >= MAX_SUBMISSIONS_PER_ACTIVITY) {
      return res.status(429).json({ error: "Đã đạt số lượng phản hồi tối đa cho hoạt động này." });
    }

    if (activity.type === "wordcloud") {
      const text = sanitizeText(req.body?.value, 60);
      if (!text) return res.status(400).json({ error: "Vui lòng nhập từ khóa hoặc ý kiến." });
      // Allow up to 5 words per student per wordcloud
      const studentWordCount = room.submissions.filter(
        (s) => s.activityId === activity.id && s.studentId === studentId
      ).length;
      if (studentWordCount >= 5) {
        return res.status(429).json({ error: "Bạn đã gửi đủ tối đa 5 ý kiến cho đám mây này." });
      }
      room.submissions.push({
        id: makeId("sub"),
        activityId: activity.id,
        activityType: "wordcloud",
        studentId,
        studentName,
        value: text,
        createdAt: now,
        updatedAt: now,
      });
    } else if (activity.type === "mcq") {
      const rawChoices: unknown[] = Array.isArray(req.body?.choices)
        ? req.body.choices
        : req.body?.value
          ? [req.body.value]
          : [];
      const valid = Array.from(
        new Set(
          rawChoices
            .map((c) => String(c).trim().toUpperCase())
            .filter((c) => c === "A" || c === "B" || c === "C" || c === "D")
        )
      ).sort();
      if (valid.length === 0) {
        return res.status(400).json({ error: "Vui lòng chọn ít nhất 1 phương án A, B, C hoặc D." });
      }
      const chosen = activity.allowMultiple ? valid : [valid[0]];
      const existingSub = room.submissions.find(
        (s) => s.activityId === activity.id && s.studentId === studentId
      );
      if (existingSub) {
        existingSub.studentName = studentName;
        existingSub.choices = chosen;
        existingSub.value = chosen.join(", ");
        existingSub.updatedAt = now;
      } else {
        room.submissions.push({
          id: makeId("sub"),
          activityId: activity.id,
          activityType: "mcq",
          studentId,
          studentName,
          choices: chosen,
          value: chosen.join(", "),
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (activity.type === "truefalse") {
      const keys = activity.tfMode === "single" ? ["single"] : ["a", "b", "c", "d"];
      const rawObj = req.body?.tfValues;
      if (!rawObj || typeof rawObj !== "object") {
        return res.status(400).json({ error: "Vui lòng chọn Đúng hoặc Sai." });
      }
      const tfValues: Record<string, boolean> = {};
      for (const k of keys) {
        if (typeof (rawObj as any)[k] === "boolean") {
          tfValues[k] = (rawObj as any)[k];
        }
      }
      if (Object.keys(tfValues).length === 0) {
        return res.status(400).json({ error: "Vui lòng chọn ít nhất 1 mệnh đề." });
      }
      const summaryText = keys
        .filter((k) => k in tfValues)
        .map((k) => (k === "single" ? (tfValues[k] ? "Đúng" : "Sai") : `${k}: ${tfValues[k] ? "Đ" : "S"}`))
        .join(" | ");
      const existingSub = room.submissions.find(
        (s) => s.activityId === activity.id && s.studentId === studentId
      );
      if (existingSub) {
        existingSub.studentName = studentName;
        existingSub.tfValues = tfValues;
        existingSub.value = summaryText;
        existingSub.updatedAt = now;
      } else {
        room.submissions.push({
          id: makeId("sub"),
          activityId: activity.id,
          activityType: "truefalse",
          studentId,
          studentName,
          tfValues,
          value: summaryText,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (activity.type === "shortanswer") {
      const text = sanitizeText(req.body?.value, 160);
      if (!text) return res.status(400).json({ error: "Vui lòng nhập đáp án." });
      const existingSub = room.submissions.find(
        (s) => s.activityId === activity.id && s.studentId === studentId
      );
      if (existingSub) {
        existingSub.studentName = studentName;
        existingSub.value = text;
        existingSub.updatedAt = now;
      } else {
        room.submissions.push({
          id: makeId("sub"),
          activityId: activity.id,
          activityType: "shortanswer",
          studentId,
          studentName,
          value: text,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (activity.type === "photo") {
      const photoDataUrl = req.body?.photoDataUrl;
      if (!isValidPhotoDataUrl(photoDataUrl)) {
        return res.status(400).json({ error: "Ảnh không hợp lệ hoặc vượt quá dung lượng cho phép." });
      }
      const photoCount = room.submissions.filter(
        (s) => s.activityId === activity.id && Boolean(s.photoDataUrl)
      ).length;
      if (photoCount >= MAX_PHOTOS_PER_ACTIVITY) {
        return res.status(429).json({ error: "Đã đạt giới hạn 60 ảnh bài làm cho hoạt động này." });
      }
      const caption = sanitizeText(req.body?.caption, 140);
      const studentPhotoCount = room.submissions.filter(
        (s) => s.activityId === activity.id && s.studentId === studentId && Boolean(s.photoDataUrl)
      ).length;
      if (studentPhotoCount >= 3) {
        // Replace student's oldest photo so they can re-shoot cleanly
        const oldestIdx = room.submissions.findIndex(
          (s) => s.activityId === activity.id && s.studentId === studentId && Boolean(s.photoDataUrl)
        );
        if (oldestIdx >= 0) room.submissions.splice(oldestIdx, 1);
      }
      room.submissions.push({
        id: makeId("sub"),
        activityId: activity.id,
        activityType: "photo",
        studentId,
        studentName,
        photoDataUrl,
        caption,
        value: caption || "Ảnh bài làm",
        createdAt: now,
        updatedAt: now,
      });
    }

    broadcastRoom(room);
    res.status(200).json({
      ok: true,
      room: serializeRoomForStudent(room, studentId),
    });
  });

  // Teacher closes room
  router.delete("/rooms/:code", (req, res) => {
    const code = sanitizeRoomCode(req.params.code);
    const room = rooms.get(code);
    if (!room) return res.status(200).json({ ok: true });
    if (!requireHost(room, req, res)) return;

    closeRoomInternal(room, "ended");
    rooms.delete(code);
    res.status(200).json({ ok: true });
  });

  return router;
}

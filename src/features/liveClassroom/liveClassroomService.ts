import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../../lib/firebaseClient';
import type {
  LiveActivityState,
  LiveActivityType,
  LiveParticipant,
  LiveSubmission,
  LiveSummary,
  StudentLiveRoom,
  StudentOwnSubmission,
  TeacherLiveRoom,
  TrueFalseMode,
} from './types';

const ROOMS_COL = 'liveRooms';
const HOST_SESSION_KEY = 'eduplan_live_host_session_v2';
const STUDENT_PROFILE_KEY = 'eduplan_live_student_profile_v1';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_PHOTO_DATA_URL_LEN = 650_000;
const MAX_PARTICIPANTS_QUERY = 120;
const MAX_SUBMISSIONS_QUERY = 200;
const MAX_WORDCLOUD_SLOTS = 5;
const MAX_PHOTO_SLOTS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_ROOM_TTL_MS = 3 * 60 * 60 * 1000;

export interface StoredHostSession {
  code: string;
  hostUid: string;
  title: string;
  createdAt: number;
}

export interface StoredStudentProfile {
  studentId: string;
  studentName: string;
}

interface FirestoreRoomDoc {
  code: string;
  title: string;
  status: 'active' | 'closed';
  hostUid: string;
  version: number;
  participantCount?: number;
  submissionCount?: number;
  activity: LiveActivityState;
  summary?: LiveSummary | null;
  createdAt?: Timestamp | number;
  updatedAt?: Timestamp | number;
  expiresAt?: Timestamp | number;
}

// Kick off lightweight startup connection check once per browser tab
void testFirestoreConnection();

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getCurrentTeacherUser(): User | null {
  return auth.currentUser;
}

export function subscribeTeacherAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export const PENDING_LIVE_QR_KEY = 'eduplan_pending_live_qr_title_v1';

export function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function savePendingLiveQrTitle(title: string): void {
  try {
    sessionStorage.setItem(PENDING_LIVE_QR_KEY, title.trim() || 'Lớp học tương tác');
  } catch {
    // ignore storage errors
  }
}

export function hasPendingLiveQrTitle(): boolean {
  try {
    return Boolean(sessionStorage.getItem(PENDING_LIVE_QR_KEY));
  } catch {
    return false;
  }
}

export function consumePendingLiveQrTitle(): string | null {
  try {
    const val = sessionStorage.getItem(PENDING_LIVE_QR_KEY);
    if (val !== null) sessionStorage.removeItem(PENDING_LIVE_QR_KEY);
    return val;
  } catch {
    return null;
  }
}

let redirectResultChecked = false;
export async function completeTeacherRedirectSignIn(): Promise<User | null> {
  if (redirectResultChecked) return auth.currentUser;
  redirectResultChecked = true;
  try {
    const res = await getRedirectResult(auth);
    return res?.user || auth.currentUser;
  } catch {
    return auth.currentUser;
  }
}

export async function signInTeacherWithRedirect(roomTitle?: string): Promise<void> {
  savePendingLiveQrTitle(roomTitle || 'Lớp học tương tác');
  await signInWithRedirect(auth, googleProvider);
}

export async function signInTeacherWithGoogle(
  roomTitle?: string
): Promise<{ user: User | null; redirecting: boolean }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, redirecting: false };
  } catch (err: any) {
    const code = String(err?.code || '');
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Đã hủy đăng nhập Google.');
    }
    if (code === 'auth/popup-blocked') {
      if (!isEmbeddedIframe()) {
        // Standalone PWA / desktop / mobile browser blocked the pop-up -> use same-window redirect seamlessly
        await signInTeacherWithRedirect(roomTitle);
        return { user: null, redirecting: true };
      }
      throw new Error(
        'Trình duyệt đang chặn cửa sổ pop-up đăng nhập Google. Vui lòng cho phép pop-up trên thanh địa chỉ hoặc bấm mở tab mới để đăng nhập.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        'Tên miền hiện tại chưa được cấp phép đăng nhập Google trong Firebase Console (Authentication → Settings → Authorized domains).'
      );
    }
    throw new Error(friendlyErrorMessage(err, 'Không đăng nhập được bằng tài khoản Google.'));
  }
}

export async function signOutTeacher(): Promise<void> {
  saveStoredHostSession(null);
  await signOut(auth);
}

function requireTeacherUser(): User {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Vui lòng đăng nhập Google (Giáo viên) trước khi tạo hoặc điều khiển lớp học.');
  }
  return user;
}

function tsToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

/**
 * Returns end-of-day expiration Timestamp (23:59:59 local time).
 * Late-night classes get at least 3 hours so they don't cut off at midnight,
 * always capped at <= 24 hours to match Firestore security rules.
 */
function getRoomExpiresAt(): Timestamp {
  const now = new Date();
  const nowMs = now.getTime();
  const endOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
  const expiresMs = Math.min(Math.max(endOfDay, nowMs + MIN_ROOM_TTL_MS), nowMs + DAY_MS);
  return Timestamp.fromMillis(expiresMs);
}

function getExactParentExpiresAt(roomData: FirestoreRoomDoc): Timestamp {
  const raw = roomData.expiresAt;
  if (raw instanceof Timestamp) return raw;
  if (typeof raw === 'number') return Timestamp.fromMillis(raw);
  if (raw && typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return Timestamp.fromMillis((raw as { toMillis: () => number }).toMillis());
  }
  return getRoomExpiresAt();
}

function isRoomExpired(data: FirestoreRoomDoc): boolean {
  const now = Date.now();
  if (data.expiresAt) {
    return tsToMs(data.expiresAt) <= now;
  }
  if (data.createdAt) {
    return now - tsToMs(data.createdAt) > DAY_MS;
  }
  return false;
}

async function deleteCollectionInBatches(
  roomCode: string,
  subCol: 'participants' | 'submissions'
): Promise<void> {
  const colRef = collection(db, ROOMS_COL, roomCode, subCol);
  for (let i = 0; i < 10; i++) {
    const snap = await getDocs(query(colRef, limit(200)));
    if (snap.empty) break;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    if (snap.size < 200) break;
  }
}

async function purgeRoomDocsAsHost(roomCode: string): Promise<void> {
  const cleanCode = sanitizeRoomCode(roomCode);
  if (!cleanCode || cleanCode.length < 6 || !auth.currentUser) return;
  try {
    await deleteCollectionInBatches(cleanCode, 'submissions');
    await deleteCollectionInBatches(cleanCode, 'participants');
    await deleteDoc(doc(db, ROOMS_COL, cleanCode));
  } catch {
    // Best-effort cleanup; only the authenticated owner can purge
  }
}

function randomCode(len = 6): string {
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  }
  return out;
}

function randomHex(byteLen = 12): string {
  const arr = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < byteLen; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeId(prefix: string, byteLen = 6): string {
  return `${prefix}_${Date.now().toString(36)}_${randomHex(byteLen)}`;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
}

function sanitizeId(raw: unknown, maxLen = 80): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
}

function isValidPhotoDataUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  if (raw.length < 32 || raw.length > MAX_PHOTO_DATA_URL_LEN) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw);
}

function getOwnSubmissionIds(
  activityId: string,
  activityType: LiveActivityType,
  studentId: string
): string[] {
  if (!activityId || !studentId || activityType === 'idle') return [];
  if (activityType === 'wordcloud') {
    return Array.from({ length: MAX_WORDCLOUD_SLOTS }, (_, i) => `${activityId}_${studentId}_${i}`);
  }
  if (activityType === 'photo') {
    return Array.from({ length: MAX_PHOTO_SLOTS }, (_, i) => `${activityId}_${studentId}_${i}`);
  }
  return [`${activityId}_${studentId}`];
}

async function fetchOwnSubmissions(
  roomCode: string,
  activityId: string,
  activityType: LiveActivityType,
  studentId: string
): Promise<LiveSubmission[]> {
  const ids = getOwnSubmissionIds(activityId, activityType, studentId);
  if (ids.length === 0) return [];
  const snaps = await Promise.all(
    ids.map((id) =>
      getDoc(doc(db, ROOMS_COL, roomCode, 'submissions', id)).catch(() => null)
    )
  );
  const out: LiveSubmission[] = [];
  for (const s of snaps) {
    if (s && s.exists()) {
      out.push(mapSubmissionDoc(s.data(), s.id));
    }
  }
  return out;
}

function createDefaultActivity(): LiveActivityState {
  return {
    id: makeId('act', 4),
    type: 'idle',
    prompt: '',
    allowMultiple: false,
    tfMode: 'four',
    correctAnswer: '',
    locked: false,
    resultsVisible: true,
    answerRevealed: false,
    startedAt: Date.now(),
  };
}

function cleanActivityForFirestore(act: LiveActivityState): LiveActivityState {
  const cleaned: LiveActivityState = {
    id: sanitizeId(act.id, 80) || makeId('act', 4),
    type: act.type,
    prompt: sanitizeText(act.prompt, 300),
    allowMultiple: Boolean(act.allowMultiple),
    tfMode: act.tfMode === 'single' ? 'single' : 'four',
    correctAnswer: sanitizeText(act.correctAnswer, 120),
    locked: Boolean(act.locked),
    resultsVisible: Boolean(act.resultsVisible),
    answerRevealed: Boolean(act.answerRevealed),
    startedAt: typeof act.startedAt === 'number' ? act.startedAt : Date.now(),
  };
  const slideLabel = sanitizeText(act.slideLabel, 120);
  if (slideLabel) cleaned.slideLabel = slideLabel;
  return cleaned;
}

function computeSummary(
  activity: LiveActivityState,
  activeSubs: LiveSubmission[]
): LiveSummary | null {
  if (!activity.resultsVisible || activity.type === 'idle' || activity.type === 'photo') {
    return null;
  }
  if (activity.type === 'mcq') {
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const s of activeSubs) {
      const list =
        Array.isArray(s.choices) && s.choices.length > 0
          ? s.choices
          : s.value
            ? [s.value]
            : [];
      for (const c of list) {
        if (c in counts) counts[c]++;
      }
    }
    return { total: activeSubs.length, counts };
  }
  if (activity.type === 'truefalse') {
    const keys = activity.tfMode === 'single' ? ['single'] : ['a', 'b', 'c', 'd'];
    const counts: Record<string, { true: number; false: number }> = {};
    for (const k of keys) counts[k] = { true: 0, false: 0 };
    for (const s of activeSubs) {
      if (!s.tfValues) continue;
      for (const k of keys) {
        if (s.tfValues[k] === true) counts[k].true++;
        else if (s.tfValues[k] === false) counts[k].false++;
      }
    }
    return { total: activeSubs.length, counts };
  }
  if (activity.type === 'wordcloud') {
    const map = new Map<string, { text: string; count: number }>();
    for (const s of activeSubs) {
      const raw = (s.value || '').trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      const existing = map.get(key);
      if (existing) existing.count++;
      else map.set(key, { text: raw, count: 1 });
    }
    return {
      total: activeSubs.length,
      words: Array.from(map.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 40),
    };
  }
  if (activity.type === 'shortanswer') {
    const map = new Map<string, { text: string; count: number }>();
    for (const s of activeSubs) {
      const raw = (s.value || '').trim();
      if (!raw) continue;
      const key = raw.toLowerCase().replace(/\s+/g, ' ');
      const existing = map.get(key);
      if (existing) existing.count++;
      else map.set(key, { text: raw, count: 1 });
    }
    return {
      total: activeSubs.length,
      answers: Array.from(map.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 30),
    };
  }
  return null;
}

function mapParticipantDoc(data: any, fallbackId: string): LiveParticipant {
  return {
    id: String(data?.id || fallbackId),
    name: String(data?.name || 'Học sinh'),
    joinedAt: tsToMs(data?.joinedAt),
    lastSeenAt: tsToMs(data?.lastSeenAt),
  };
}

function mapSubmissionDoc(data: any, fallbackId: string): LiveSubmission {
  const out: LiveSubmission = {
    id: String(data?.id || fallbackId),
    activityId: String(data?.activityId || ''),
    activityType: (data?.activityType || 'wordcloud') as LiveActivityType,
    studentId: String(data?.studentId || ''),
    studentName: String(data?.studentName || 'Học sinh'),
    createdAt: tsToMs(data?.createdAt),
    updatedAt: tsToMs(data?.updatedAt),
  };
  if (typeof data?.value === 'string') out.value = data.value;
  if (Array.isArray(data?.choices)) out.choices = data.choices;
  if (data?.tfValues && typeof data.tfValues === 'object') out.tfValues = data.tfValues;
  if (typeof data?.photoDataUrl === 'string') out.photoDataUrl = data.photoDataUrl;
  if (typeof data?.caption === 'string') out.caption = data.caption;
  return out;
}

function toTeacherRoom(
  data: FirestoreRoomDoc,
  participants: LiveParticipant[],
  submissions: LiveSubmission[]
): TeacherLiveRoom {
  return {
    code: data.code,
    title: data.title,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
    version: data.version || 1,
    activity: data.activity,
    participantCount: Math.max(participants.length, data.participantCount || 0),
    participants: [...participants].sort((a, b) => b.lastSeenAt - a.lastSeenAt),
    submissions: [...submissions].sort((a, b) => b.updatedAt - a.updatedAt),
  };
}

function toStudentRoom(
  data: FirestoreRoomDoc,
  ownSubs: LiveSubmission[]
): StudentLiveRoom {
  const mySubmissions: StudentOwnSubmission[] = ownSubs
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((s) => ({
      id: s.id,
      ...(s.value !== undefined ? { value: s.value } : {}),
      ...(s.choices !== undefined ? { choices: s.choices } : {}),
      ...(s.tfValues !== undefined ? { tfValues: s.tfValues } : {}),
      ...(s.caption !== undefined ? { caption: s.caption } : {}),
      hasPhoto: Boolean(s.photoDataUrl),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

  return {
    code: data.code,
    title: data.title,
    updatedAt: tsToMs(data.updatedAt),
    version: data.version || 1,
    activity: {
      ...data.activity,
      correctAnswer: data.activity.answerRevealed ? data.activity.correctAnswer : undefined,
    },
    participantCount: data.participantCount || 0,
    submissionCount: data.submissionCount || 0,
    mySubmissions,
    summary: data.activity.resultsVisible ? data.summary || null : null,
  };
}

function friendlyErrorMessage(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/quota exceeded/i.test(msg)) {
    return 'Hạn mức Firestore miễn phí trong ngày đã đạt giới hạn. Hạn mức sẽ tự đặt lại vào ngày mai.';
  }
  if (/offline|network|unavailable/i.test(msg)) {
    return 'Không thể kết nối máy chủ dữ liệu. Vui lòng kiểm tra kết nối mạng.';
  }
  if (/permission/i.test(msg)) {
    return 'Không có quyền thực hiện thao tác trên phòng học này. Hãy kiểm tra tài khoản Google giáo viên hoặc phiên đã hết hạn.';
  }
  return msg || fallback;
}

export function loadStoredHostSession(): StoredHostSession | null {
  try {
    const raw = localStorage.getItem(HOST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredHostSession;
    if (parsed?.code && parsed?.hostUid) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredHostSession(session: StoredHostSession | null): void {
  try {
    if (!session) localStorage.removeItem(HOST_SESSION_KEY);
    else localStorage.setItem(HOST_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStoredStudentProfile(): StoredStudentProfile | null {
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredStudentProfile;
    if (parsed?.studentId && parsed?.studentName) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredStudentProfile(profile: StoredStudentProfile): void {
  try {
    localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function buildJoinUrl(roomCode: string): string {
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  if (typeof window === 'undefined') return `?live=${cleanCode}`;
  const origin = window.location.origin;
  const path = window.location.pathname || '/';
  return `${origin}${path}?live=${encodeURIComponent(cleanCode)}`;
}

async function generateUniqueRoomCode(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = randomCode(6);
    const snap = await getDoc(doc(db, ROOMS_COL, candidate));
    if (!snap.exists()) return candidate;
  }
  return randomCode(7);
}

async function assertHostAndGetRoom(code: string): Promise<FirestoreRoomDoc> {
  const user = requireTeacherUser();
  const cleanCode = sanitizeRoomCode(code);
  const snap = await getDoc(doc(db, ROOMS_COL, cleanCode));
  if (!snap.exists()) {
    throw new Error('Không tìm thấy lớp học hoặc phiên học đã kết thúc.');
  }
  const data = snap.data() as FirestoreRoomDoc;
  if (data.hostUid !== user.uid) {
    throw new Error('Tài khoản Google này không phải chủ phòng lớp học.');
  }
  if (data.status !== 'active') {
    throw new Error('Phiên lớp học đã kết thúc.');
  }
  if (isRoomExpired(data)) {
    await purgeRoomDocsAsHost(cleanCode);
    throw new Error('Phiên lớp học đã hết hạn trong ngày.');
  }
  return data;
}

export async function createLiveRoom(title: string): Promise<TeacherLiveRoom> {
  const user = requireTeacherUser();
  const safeTitle = sanitizeText(title, 120) || 'Lớp học tương tác';
  const activity = createDefaultActivity();
  let code = '';

  try {
    code = await generateUniqueRoomCode();
    const roomPayload = {
      code,
      title: safeTitle,
      status: 'active' as const,
      hostUid: user.uid,
      version: 1,
      participantCount: 0,
      submissionCount: 0,
      activity,
      summary: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      expiresAt: getRoomExpiresAt(),
    };
    await setDoc(doc(db, ROOMS_COL, code), roomPayload);
    const now = Date.now();
    return {
      code,
      title: safeTitle,
      createdAt: now,
      updatedAt: now,
      version: 1,
      activity,
      participantCount: 0,
      participants: [],
      submissions: [],
    };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, code ? `${ROOMS_COL}/${code}` : ROOMS_COL);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không thể tạo lớp học QR. Vui lòng thử lại.'));
    }
  }
}

export async function fetchTeacherRoom(code: string): Promise<TeacherLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const path = `${ROOMS_COL}/${cleanCode}`;
  try {
    const data = await assertHostAndGetRoom(cleanCode);
    const [partSnap, subSnap] = await Promise.all([
      getDocs(query(collection(db, ROOMS_COL, cleanCode, 'participants'), limit(MAX_PARTICIPANTS_QUERY))),
      getDocs(
        query(
          collection(db, ROOMS_COL, cleanCode, 'submissions'),
          where('activityId', '==', data.activity.id),
          limit(MAX_SUBMISSIONS_QUERY)
        )
      ),
    ]);
    const participants = partSnap.docs.map((d) => mapParticipantDoc(d.data(), d.id));
    const submissions = subSnap.docs.map((d) => mapSubmissionDoc(d.data(), d.id));
    return toTeacherRoom(data, participants, submissions);
  } catch (err) {
    if (
      err instanceof Error &&
      /Không tìm thấy|đã kết thúc|đã hết hạn|chủ phòng|đăng nhập Google/.test(err.message)
    ) {
      throw err;
    }
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không tải được dữ liệu lớp học.'));
    }
  }
}

export async function fetchStudentRoom(
  code: string,
  studentId?: string
): Promise<StudentLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  if (!cleanCode || cleanCode.length < 6) {
    throw new Error('Mã lớp học không hợp lệ.');
  }
  const path = `${ROOMS_COL}/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, ROOMS_COL, cleanCode));
    if (!snap.exists()) {
      throw new Error('Không tìm thấy lớp học hoặc phiên học đã kết thúc.');
    }
    const data = snap.data() as FirestoreRoomDoc;
    if (data.status !== 'active') {
      throw new Error('Phiên lớp học đã kết thúc.');
    }
    if (isRoomExpired(data)) {
      throw new Error('Phiên lớp học đã hết hạn trong ngày.');
    }
    let ownSubs: LiveSubmission[] = [];
    const cleanStuId = sanitizeId(studentId, 80);
    if (cleanStuId && data.activity?.id) {
      ownSubs = await fetchOwnSubmissions(cleanCode, data.activity.id, data.activity.type, cleanStuId);
    }
    return toStudentRoom(data, ownSubs);
  } catch (err) {
    if (err instanceof Error && /Không tìm thấy|đã kết thúc|đã hết hạn|không hợp lệ/.test(err.message)) {
      throw err;
    }
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không tải được thông tin lớp học.'));
    }
  }
}

export async function updateRoomTitle(code: string, title: string): Promise<TeacherLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const path = `${ROOMS_COL}/${cleanCode}`;
  const safeTitle = sanitizeText(title, 120) || 'Lớp học tương tác';
  try {
    const data = await assertHostAndGetRoom(cleanCode);
    await updateDoc(doc(db, ROOMS_COL, cleanCode), {
      title: safeTitle,
      version: (data.version || 1) + 1,
      updatedAt: serverTimestamp(),
    });
    return fetchTeacherRoom(cleanCode);
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không cập nhật được tên lớp học.'));
    }
  }
}

export interface SetActivityPayload {
  type: LiveActivityType;
  mode?: 'new' | 'update';
  prompt?: string;
  slideLabel?: string;
  allowMultiple?: boolean;
  tfMode?: TrueFalseMode;
  correctAnswer?: string;
  locked?: boolean;
  resultsVisible?: boolean;
  answerRevealed?: boolean;
}

async function deleteSubmissionsForActivity(roomCode: string, activityId: string): Promise<void> {
  try {
    const snap = await getDocs(
      query(
        collection(db, ROOMS_COL, roomCode, 'submissions'),
        where('activityId', '==', activityId),
        limit(MAX_SUBMISSIONS_QUERY)
      )
    );
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch {
    // non-fatal background cleanup
  }
}

export async function setLiveActivity(
  code: string,
  payload: SetActivityPayload
): Promise<TeacherLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const path = `${ROOMS_COL}/${cleanCode}`;
  try {
    const data = await assertHostAndGetRoom(cleanCode);
    const prevAct = data.activity;
    const mode = payload.mode === 'update' ? 'update' : 'new';

    let nextActivity: LiveActivityState;
    let isNewActivity = false;

    if (mode === 'update' && prevAct.type === payload.type) {
      nextActivity = cleanActivityForFirestore({
        ...prevAct,
        ...(typeof payload.prompt === 'string' ? { prompt: payload.prompt } : {}),
        ...(typeof payload.slideLabel === 'string' ? { slideLabel: payload.slideLabel } : {}),
        ...(typeof payload.allowMultiple === 'boolean' ? { allowMultiple: payload.allowMultiple } : {}),
        ...(payload.tfMode === 'single' || payload.tfMode === 'four' ? { tfMode: payload.tfMode } : {}),
        ...(typeof payload.correctAnswer === 'string' ? { correctAnswer: payload.correctAnswer } : {}),
        ...(typeof payload.locked === 'boolean' ? { locked: payload.locked } : {}),
        ...(typeof payload.resultsVisible === 'boolean' ? { resultsVisible: payload.resultsVisible } : {}),
        ...(typeof payload.answerRevealed === 'boolean' ? { answerRevealed: payload.answerRevealed } : {}),
      });
    } else {
      isNewActivity = true;
      nextActivity = cleanActivityForFirestore({
        id: makeId('act', 4),
        type: payload.type,
        prompt: payload.prompt || '',
        slideLabel: payload.slideLabel,
        allowMultiple: Boolean(payload.allowMultiple),
        tfMode: payload.tfMode === 'single' ? 'single' : 'four',
        correctAnswer: payload.correctAnswer || '',
        locked: false,
        resultsVisible:
          typeof payload.resultsVisible === 'boolean'
            ? payload.resultsVisible
            : payload.type === 'wordcloud' || payload.type === 'photo',
        answerRevealed: false,
        startedAt: Date.now(),
      });
    }

    const updatePayload: Record<string, unknown> = {
      activity: nextActivity,
      version: (data.version || 1) + 1,
      updatedAt: serverTimestamp(),
    };

    if (isNewActivity) {
      updatePayload.submissionCount = 0;
      updatePayload.summary = null;
    } else if (!nextActivity.resultsVisible) {
      updatePayload.summary = null;
    }

    await updateDoc(doc(db, ROOMS_COL, cleanCode), updatePayload);

    if (isNewActivity && prevAct.id) {
      void deleteSubmissionsForActivity(cleanCode, prevAct.id);
    }

    if (isNewActivity) {
      return toTeacherRoom(
        {
          ...data,
          activity: nextActivity,
          version: (data.version || 1) + 1,
          submissionCount: 0,
          summary: null,
        },
        [],
        []
      );
    }
    return fetchTeacherRoom(cleanCode);
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không cập nhật được hoạt động lớp học.'));
    }
  }
}

export async function clearActivitySubmissions(code: string): Promise<TeacherLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const path = `${ROOMS_COL}/${cleanCode}/submissions`;
  try {
    const data = await assertHostAndGetRoom(cleanCode);
    await deleteSubmissionsForActivity(cleanCode, data.activity.id);
    const nextActivity = cleanActivityForFirestore({
      ...data.activity,
      locked: false,
      answerRevealed: false,
      startedAt: Date.now(),
    });
    await updateDoc(doc(db, ROOMS_COL, cleanCode), {
      activity: nextActivity,
      submissionCount: 0,
      summary: null,
      version: (data.version || 1) + 1,
      updatedAt: serverTimestamp(),
    });
    return fetchTeacherRoom(cleanCode);
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không xóa được lượt nộp bài.'));
    }
  }
}

export async function deleteLiveSubmission(
  code: string,
  submissionId: string
): Promise<TeacherLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const cleanSubId = sanitizeId(submissionId, 120);
  const path = `${ROOMS_COL}/${cleanCode}/submissions/${cleanSubId}`;
  try {
    await assertHostAndGetRoom(cleanCode);
    await deleteDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', cleanSubId));
    return fetchTeacherRoom(cleanCode);
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, path);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không xóa được phản hồi này.'));
    }
  }
}

export async function closeLiveRoom(code: string): Promise<void> {
  const cleanCode = sanitizeRoomCode(code);
  const user = auth.currentUser;
  if (!user || !cleanCode) return;
  try {
    const snap = await getDoc(doc(db, ROOMS_COL, cleanCode));
    if (!snap.exists()) return;
    const data = snap.data() as FirestoreRoomDoc;
    if (data.hostUid !== user.uid) return;
    await purgeRoomDocsAsHost(cleanCode);
  } catch {
    // Closing an already closed, expired, or missing room is a no-op
  }
}

export async function joinLiveRoom(
  code: string,
  studentName: string,
  studentId?: string
): Promise<{ studentId: string; studentName: string; room: StudentLiveRoom }> {
  const cleanCode = sanitizeRoomCode(code);
  const cleanName = sanitizeText(studentName, 60);
  if (!cleanCode || cleanCode.length < 6) {
    throw new Error('Mã lớp học không hợp lệ.');
  }
  if (!cleanName) {
    throw new Error('Vui lòng nhập họ tên để tham gia.');
  }
  // High-entropy student ID (96 bits random) so direct-lookup IDs cannot be guessed
  const cleanStuId = sanitizeId(studentId, 80) || makeId('stu', 12);
  const partPath = `${ROOMS_COL}/${cleanCode}/participants/${cleanStuId}`;

  try {
    const roomSnap = await getDoc(doc(db, ROOMS_COL, cleanCode));
    if (!roomSnap.exists()) {
      throw new Error('Mã lớp học không tồn tại hoặc đã đóng.');
    }
    const roomData = roomSnap.data() as FirestoreRoomDoc;
    if (roomData.status !== 'active') {
      throw new Error('Phiên lớp học đã kết thúc.');
    }
    if (isRoomExpired(roomData)) {
      throw new Error('Phiên lớp học đã hết hạn trong ngày.');
    }

    const parentExpiresAt = getExactParentExpiresAt(roomData);
    const partRef = doc(db, ROOMS_COL, cleanCode, 'participants', cleanStuId);
    const existing = await getDoc(partRef);
    if (existing.exists()) {
      await updateDoc(partRef, {
        name: cleanName,
        lastSeenAt: serverTimestamp(),
      });
    } else {
      await setDoc(partRef, {
        id: cleanStuId,
        name: cleanName,
        joinedAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
        expiresAt: parentExpiresAt,
      });
    }

    const room = await fetchStudentRoom(cleanCode, cleanStuId);
    return { studentId: cleanStuId, studentName: cleanName, room };
  } catch (err) {
    if (
      err instanceof Error &&
      /không tồn tại|đã đóng|đã kết thúc|đã hết hạn|không hợp lệ|Vui lòng nhập/.test(err.message)
    ) {
      throw err;
    }
    try {
      handleFirestoreError(err, OperationType.WRITE, partPath);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không thể tham gia lớp học.'));
    }
  }
}

export interface SubmitResponsePayload {
  studentId: string;
  studentName: string;
  value?: string;
  choices?: string[];
  tfValues?: Record<string, boolean>;
  photoDataUrl?: string;
  caption?: string;
}

export async function submitLiveResponse(
  code: string,
  payload: SubmitResponsePayload
): Promise<StudentLiveRoom> {
  const cleanCode = sanitizeRoomCode(code);
  const cleanStuId = sanitizeId(payload.studentId, 80);
  const cleanName = sanitizeText(payload.studentName, 60);
  if (!cleanStuId || !cleanName) {
    throw new Error('Thiếu thông tin học sinh. Vui lòng tham gia lại.');
  }

  const roomPath = `${ROOMS_COL}/${cleanCode}`;
  try {
    const roomSnap = await getDoc(doc(db, ROOMS_COL, cleanCode));
    if (!roomSnap.exists()) {
      throw new Error('Không tìm thấy lớp học hoặc phiên học đã kết thúc.');
    }
    const roomData = roomSnap.data() as FirestoreRoomDoc;
    if (roomData.status !== 'active') {
      throw new Error('Phiên lớp học đã kết thúc.');
    }
    if (isRoomExpired(roomData)) {
      throw new Error('Phiên lớp học đã hết hạn trong ngày.');
    }
    const parentExpiresAt = getExactParentExpiresAt(roomData);
    const activity = roomData.activity;
    if (activity.type === 'idle') {
      throw new Error('Giáo viên chưa mở câu hỏi hoặc hoạt động.');
    }
    if (activity.locked) {
      throw new Error('Giáo viên đã khóa nhận bài cho câu này.');
    }

    // Keep participant lastSeen fresh (non-blocking)
    const partRef = doc(db, ROOMS_COL, cleanCode, 'participants', cleanStuId);
    void getDoc(partRef)
      .then((pSnap) => {
        if (pSnap.exists()) {
          return updateDoc(partRef, { name: cleanName, lastSeenAt: serverTimestamp() });
        }
        return setDoc(partRef, {
          id: cleanStuId,
          name: cleanName,
          joinedAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
          expiresAt: parentExpiresAt,
        });
      })
      .catch(() => {});

    let subId = `${activity.id}_${cleanStuId}`;
    let docPayload: Record<string, unknown> = {
      id: subId,
      activityId: activity.id,
      activityType: activity.type,
      studentId: cleanStuId,
      studentName: cleanName,
    };
    let isUpdateExisting = false;

    if (activity.type === 'wordcloud') {
      const text = sanitizeText(payload.value, 60);
      if (!text) throw new Error('Vui lòng nhập từ khóa hoặc ý kiến.');
      const slotIds = getOwnSubmissionIds(activity.id, 'wordcloud', cleanStuId);
      const slotSnaps = await Promise.all(
        slotIds.map((id) => getDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', id)))
      );
      const freeIdx = slotSnaps.findIndex((s) => !s.exists());
      if (freeIdx === -1) {
        throw new Error('Bạn đã gửi đủ tối đa 5 ý kiến cho đám mây này.');
      }
      subId = slotIds[freeIdx];
      docPayload = { ...docPayload, id: subId, value: text };
    } else if (activity.type === 'mcq') {
      const rawChoices: unknown[] = Array.isArray(payload.choices)
        ? payload.choices
        : payload.value
          ? [payload.value]
          : [];
      const valid = Array.from(
        new Set(
          rawChoices
            .map((c) => String(c).trim().toUpperCase())
            .filter((c) => c === 'A' || c === 'B' || c === 'C' || c === 'D')
        )
      ).sort();
      if (valid.length === 0) {
        throw new Error('Vui lòng chọn ít nhất 1 phương án A, B, C hoặc D.');
      }
      const chosen = activity.allowMultiple ? valid : [valid[0]];
      docPayload = { ...docPayload, choices: chosen, value: chosen.join(', ') };
      const existingSub = await getDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', subId));
      isUpdateExisting = existingSub.exists();
    } else if (activity.type === 'truefalse') {
      const keys = activity.tfMode === 'single' ? ['single'] : ['a', 'b', 'c', 'd'];
      const rawObj = payload.tfValues;
      if (!rawObj || typeof rawObj !== 'object') {
        throw new Error('Vui lòng chọn Đúng hoặc Sai.');
      }
      const tfValues: Record<string, boolean> = {};
      for (const k of keys) {
        if (typeof rawObj[k] === 'boolean') tfValues[k] = rawObj[k];
      }
      if (Object.keys(tfValues).length === 0) {
        throw new Error('Vui lòng chọn ít nhất 1 mệnh đề.');
      }
      const summaryText = keys
        .filter((k) => k in tfValues)
        .map((k) =>
          k === 'single'
            ? tfValues[k]
              ? 'Đúng'
              : 'Sai'
            : `${k}: ${tfValues[k] ? 'Đ' : 'S'}`
        )
        .join(' | ');
      docPayload = { ...docPayload, tfValues, value: summaryText };
      const existingSub = await getDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', subId));
      isUpdateExisting = existingSub.exists();
    } else if (activity.type === 'shortanswer') {
      const text = sanitizeText(payload.value, 160);
      if (!text) throw new Error('Vui lòng nhập đáp án.');
      docPayload = { ...docPayload, value: text };
      const existingSub = await getDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', subId));
      isUpdateExisting = existingSub.exists();
    } else if (activity.type === 'photo') {
      if (!isValidPhotoDataUrl(payload.photoDataUrl)) {
        throw new Error('Ảnh không hợp lệ hoặc vượt quá dung lượng cho phép.');
      }
      const caption = sanitizeText(payload.caption, 140);
      const slotIds = getOwnSubmissionIds(activity.id, 'photo', cleanStuId);
      const slotSnaps = await Promise.all(
        slotIds.map((id) => getDoc(doc(db, ROOMS_COL, cleanCode, 'submissions', id)))
      );
      const freeIdx = slotSnaps.findIndex((s) => !s.exists());
      if (freeIdx !== -1) {
        subId = slotIds[freeIdx];
        isUpdateExisting = false;
      } else {
        // Overwrite the oldest slot in place so students never need delete permission
        const oldest = slotSnaps
          .map((s, idx) => ({ idx, ms: tsToMs(s.data()?.updatedAt || s.data()?.createdAt) }))
          .sort((a, b) => a.ms - b.ms)[0];
        subId = slotIds[oldest.idx];
        isUpdateExisting = true;
      }
      docPayload = {
        ...docPayload,
        id: subId,
        photoDataUrl: payload.photoDataUrl,
        caption,
        value: caption || 'Ảnh bài làm',
      };
    }

    const subRef = doc(db, ROOMS_COL, cleanCode, 'submissions', subId);
    if (isUpdateExisting) {
      const updateFields: Record<string, unknown> = {
        studentName: cleanName,
        updatedAt: serverTimestamp(),
      };
      if ('value' in docPayload) updateFields.value = docPayload.value;
      if ('choices' in docPayload) updateFields.choices = docPayload.choices;
      if ('tfValues' in docPayload) updateFields.tfValues = docPayload.tfValues;
      if ('photoDataUrl' in docPayload) updateFields.photoDataUrl = docPayload.photoDataUrl;
      if ('caption' in docPayload) updateFields.caption = docPayload.caption;
      await updateDoc(subRef, updateFields);
    } else {
      await setDoc(subRef, {
        ...docPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        expiresAt: parentExpiresAt,
      });
    }

    return fetchStudentRoom(cleanCode, cleanStuId);
  } catch (err) {
    if (
      err instanceof Error &&
      /Vui lòng|Thiếu thông tin|Không tìm thấy|đã kết thúc|đã hết hạn|chưa mở|đã khóa|đã gửi đủ|vượt quá/.test(
        err.message
      )
    ) {
      throw err;
    }
    try {
      handleFirestoreError(err, OperationType.WRITE, `${roomPath}/submissions`);
    } catch {
      throw new Error(friendlyErrorMessage(err, 'Không gửi được phản hồi. Vui lòng thử lại.'));
    }
  }
}

/**
 * Direct real-time Firestore subscription with strict host-only list isolation:
 * - Teacher (authenticated hostUid) listens to room doc + participants + active submissions.
 * - Student listens ONLY to the single room doc and reads their own deterministic submission slots
 *   on activity change or reset (zero list queries on submissions/participants!).
 */
export function subscribeLiveRoom<T>(options: {
  code: string;
  isTeacher?: boolean;
  studentId?: string;
  onState: (room: T) => void;
  onClosed?: (reason: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}): () => void {
  const { code, isTeacher = false, studentId, onState, onClosed, onConnectionChange } = options;
  const cleanCode = sanitizeRoomCode(code);
  const cleanStuId = sanitizeId(studentId, 80);

  let disposed = false;
  let unsubRoom: Unsubscribe | null = null;
  let unsubParticipants: Unsubscribe | null = null;
  let unsubSubmissions: Unsubscribe | null = null;
  let currentRoomDoc: FirestoreRoomDoc | null = null;
  let currentActivityId = '';
  let lastActivityStartedAt = 0;
  let currentParticipants: LiveParticipant[] = [];
  let currentSubmissions: LiveSubmission[] = [];
  let summaryTimer: number | null = null;
  let lastPublishedSignature = '';

  const publishTeacherSummaryDebounced = () => {
    if (!isTeacher || disposed || !currentRoomDoc || currentRoomDoc.status !== 'active') return;
    if (!auth.currentUser || currentRoomDoc.hostUid !== auth.currentUser.uid) return;
    if (summaryTimer !== null) window.clearTimeout(summaryTimer);
    summaryTimer = window.setTimeout(async () => {
      if (disposed || !currentRoomDoc || currentRoomDoc.status !== 'active') return;
      const summary = computeSummary(currentRoomDoc.activity, currentSubmissions);
      const participantCount = currentParticipants.length;
      const submissionCount = currentSubmissions.length;
      const signature = JSON.stringify({
        actId: currentRoomDoc.activity.id,
        participantCount,
        submissionCount,
        summary,
      });
      if (signature === lastPublishedSignature) return;
      lastPublishedSignature = signature;
      try {
        await updateDoc(doc(db, ROOMS_COL, cleanCode), {
          participantCount,
          submissionCount,
          summary,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // non-fatal stats sync
      }
    }, 1500);
  };

  const emitState = () => {
    if (disposed || !currentRoomDoc) return;
    if (isTeacher) {
      onState(toTeacherRoom(currentRoomDoc, currentParticipants, currentSubmissions) as unknown as T);
      publishTeacherSummaryDebounced();
    } else {
      onState(toStudentRoom(currentRoomDoc, currentSubmissions) as unknown as T);
    }
  };

  const attachTeacherSubmissionsListener = (activityId: string) => {
    if (unsubSubmissions) {
      unsubSubmissions();
      unsubSubmissions = null;
    }
    currentSubmissions = [];
    if (!activityId) return;

    const q = query(
      collection(db, ROOMS_COL, cleanCode, 'submissions'),
      where('activityId', '==', activityId),
      limit(MAX_SUBMISSIONS_QUERY)
    );
    unsubSubmissions = onSnapshot(
      q,
      (snap) => {
        if (disposed) return;
        currentSubmissions = snap.docs.map((d) => mapSubmissionDoc(d.data(), d.id));
        onConnectionChange?.(true);
        emitState();
      },
      (error) => {
        onConnectionChange?.(false);
        try {
          handleFirestoreError(error, OperationType.LIST, `${ROOMS_COL}/${cleanCode}/submissions`);
        } catch {
          // logged cleanly
        }
      }
    );
  };

  if (isTeacher && auth.currentUser) {
    const pq = query(
      collection(db, ROOMS_COL, cleanCode, 'participants'),
      limit(MAX_PARTICIPANTS_QUERY)
    );
    unsubParticipants = onSnapshot(
      pq,
      (snap) => {
        if (disposed) return;
        currentParticipants = snap.docs.map((d) => mapParticipantDoc(d.data(), d.id));
        emitState();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `${ROOMS_COL}/${cleanCode}/participants`);
        } catch {
          // logged cleanly
        }
      }
    );
  }

  let purgingExpired = false;
  unsubRoom = onSnapshot(
    doc(db, ROOMS_COL, cleanCode),
    (snap) => {
      if (disposed) return;
      onConnectionChange?.(true);
      if (!snap.exists()) {
        onClosed?.('ended');
        return;
      }
      const nextDoc = snap.data() as FirestoreRoomDoc;
      if (nextDoc.status === 'closed') {
        onClosed?.('ended');
        return;
      }
      if (isRoomExpired(nextDoc)) {
        if (isTeacher && auth.currentUser && nextDoc.hostUid === auth.currentUser.uid && !purgingExpired) {
          purgingExpired = true;
          void purgeRoomDocsAsHost(cleanCode);
        }
        onClosed?.('expired');
        return;
      }
      currentRoomDoc = nextDoc;
      const nextActId = nextDoc.activity?.id || '';
      const nextStartedAt = nextDoc.activity?.startedAt || 0;
      const activityChanged = nextActId !== currentActivityId;
      const activityReset = nextStartedAt !== lastActivityStartedAt;

      if (activityChanged || activityReset) {
        currentActivityId = nextActId;
        lastActivityStartedAt = nextStartedAt;
        if (isTeacher) {
          if (activityChanged) attachTeacherSubmissionsListener(nextActId);
        } else if (cleanStuId && nextActId) {
          void fetchOwnSubmissions(cleanCode, nextActId, nextDoc.activity.type, cleanStuId).then(
            (ownSubs) => {
              if (disposed || currentActivityId !== nextActId) return;
              currentSubmissions = ownSubs;
              emitState();
            }
          );
        }
      }
      emitState();
    },
    (error) => {
      onConnectionChange?.(false);
      try {
        handleFirestoreError(error, OperationType.GET, `${ROOMS_COL}/${cleanCode}`);
      } catch {
        // logged cleanly
      }
    }
  );

  return () => {
    disposed = true;
    if (summaryTimer !== null) window.clearTimeout(summaryTimer);
    unsubRoom?.();
    unsubParticipants?.();
    unsubSubmissions?.();
  };
}

/**
 * Compresses a student's notebook photo client-side into a crisp, lean JPEG data URL
 * (max 1080px, ~50-180KB) so it uploads rapidly over classroom Wi-Fi/4G and fits under
 * Firestore's 1MB document limit with plenty of headroom.
 */
export function compressStudentNotebookPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Vui lòng chọn hoặc chụp một file hình ảnh.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh từ thiết bị.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không được trình duyệt hỗ trợ.'));
      img.onload = () => {
        const MAX_DIM = 1080;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không khởi tạo được bộ nén ảnh.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 520_000 && quality > 0.36) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        canvas.width = 0;
        canvas.height = 0;

        if (dataUrl.length > 640_000) {
          reject(new Error('Ảnh vẫn quá nặng sau khi nén. Vui lòng chụp lại rõ và gần hơn.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function formatTimeAgoVi(timestamp: number): string {
  const sec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (sec < 10) return 'Vừa xong';
  if (sec < 60) return `${sec} giây trước`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  return new Date(timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

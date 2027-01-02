import type {
  LiveActivityType,
  StudentLiveRoom,
  TeacherLiveRoom,
  TrueFalseMode,
} from './types';

const API_BASE = '/api/live-classroom';
const HOST_SESSION_KEY = 'eduplan_live_host_session_v1';
const STUDENT_PROFILE_KEY = 'eduplan_live_student_profile_v1';

export interface StoredHostSession {
  code: string;
  hostToken: string;
  title: string;
  createdAt: number;
}

export interface StoredStudentProfile {
  studentId: string;
  studentName: string;
}

export function loadStoredHostSession(): StoredHostSession | null {
  try {
    const raw = localStorage.getItem(HOST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredHostSession;
    if (parsed?.code && parsed?.hostToken) return parsed;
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

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Lỗi kết nối máy chủ (${res.status}).`);
  }
  return data as T;
}

export async function createLiveRoom(title: string): Promise<{
  hostToken: string;
  room: TeacherLiveRoom;
}> {
  const res = await fetch(`${API_BASE}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  return parseJsonResponse(res);
}

export async function fetchTeacherRoom(
  code: string,
  hostToken: string
): Promise<TeacherLiveRoom> {
  const res = await fetch(
    `${API_BASE}/rooms/${encodeURIComponent(code)}?hostToken=${encodeURIComponent(hostToken)}`,
    { headers: { 'x-host-token': hostToken } }
  );
  const data = await parseJsonResponse<{ role: string; room: TeacherLiveRoom }>(res);
  if (data.role !== 'teacher') {
    throw new Error('Không còn quyền điều khiển lớp học này.');
  }
  return data.room;
}

export async function fetchStudentRoom(
  code: string,
  studentId?: string
): Promise<StudentLiveRoom> {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}${qs}`);
  const data = await parseJsonResponse<{ role: string; room: StudentLiveRoom }>(res);
  return data.room;
}

export async function updateRoomTitle(
  code: string,
  hostToken: string,
  title: string
): Promise<TeacherLiveRoom> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-host-token': hostToken,
    },
    body: JSON.stringify({ title }),
  });
  const data = await parseJsonResponse<{ room: TeacherLiveRoom }>(res);
  return data.room;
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

export async function setLiveActivity(
  code: string,
  hostToken: string,
  payload: SetActivityPayload
): Promise<TeacherLiveRoom> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/activity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-host-token': hostToken,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ room: TeacherLiveRoom }>(res);
  return data.room;
}

export async function clearActivitySubmissions(
  code: string,
  hostToken: string
): Promise<TeacherLiveRoom> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/clear`, {
    method: 'POST',
    headers: { 'x-host-token': hostToken },
  });
  const data = await parseJsonResponse<{ room: TeacherLiveRoom }>(res);
  return data.room;
}

export async function deleteLiveSubmission(
  code: string,
  hostToken: string,
  submissionId: string
): Promise<TeacherLiveRoom> {
  const res = await fetch(
    `${API_BASE}/rooms/${encodeURIComponent(code)}/submissions/${encodeURIComponent(submissionId)}`,
    {
      method: 'DELETE',
      headers: { 'x-host-token': hostToken },
    }
  );
  const data = await parseJsonResponse<{ room: TeacherLiveRoom }>(res);
  return data.room;
}

export async function closeLiveRoom(code: string, hostToken: string): Promise<void> {
  await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}`, {
    method: 'DELETE',
    headers: { 'x-host-token': hostToken },
  }).catch(() => {});
}

export async function joinLiveRoom(
  code: string,
  studentName: string,
  studentId?: string
): Promise<{ studentId: string; studentName: string; room: StudentLiveRoom }> {
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentName, studentId }),
  });
  return parseJsonResponse(res);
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
  const res = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ ok: boolean; room: StudentLiveRoom }>(res);
  return data.room;
}

/**
 * Subscribe to real-time updates via Server-Sent Events with automatic reconnect
 * and gentle fallback polling if EventSource is blocked by a proxy.
 */
export function subscribeLiveRoom<T>(options: {
  code: string;
  hostToken?: string;
  studentId?: string;
  onState: (room: T) => void;
  onClosed?: (reason: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}): () => void {
  const { code, hostToken, studentId, onState, onClosed, onConnectionChange } = options;
  const params = new URLSearchParams();
  if (hostToken) params.set('hostToken', hostToken);
  if (studentId) params.set('studentId', studentId);
  const sseUrl = `${API_BASE}/rooms/${encodeURIComponent(code)}/events?${params.toString()}`;

  let disposed = false;
  let source: EventSource | null = null;
  let pollTimer: number | null = null;
  let sseHealthy = false;

  const startFallbackPolling = () => {
    if (pollTimer !== null || disposed) return;
    pollTimer = window.setInterval(async () => {
      if (disposed || sseHealthy) return;
      try {
        const room = hostToken
          ? ((await fetchTeacherRoom(code, hostToken)) as unknown as T)
          : ((await fetchStudentRoom(code, studentId)) as unknown as T);
        if (!disposed) {
          onConnectionChange?.(true);
          onState(room);
        }
      } catch (err: any) {
        if (!disposed && /không tìm thấy|đã kết thúc|đã đóng/i.test(err?.message || '')) {
          onClosed?.('ended');
        }
      }
    }, 2500);
  };

  try {
    source = new EventSource(sseUrl);
    source.addEventListener('open', () => {
      if (disposed) return;
      sseHealthy = true;
      onConnectionChange?.(true);
    });
    source.addEventListener('state', (evt) => {
      if (disposed) return;
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as T;
        sseHealthy = true;
        onConnectionChange?.(true);
        onState(parsed);
      } catch {
        // ignore malformed chunk
      }
    });
    source.addEventListener('closed', (evt) => {
      if (disposed) return;
      let reason = 'ended';
      try {
        const parsed = JSON.parse((evt as MessageEvent).data);
        if (parsed?.reason) reason = String(parsed.reason);
      } catch {
        // ignore
      }
      onClosed?.(reason);
      source?.close();
    });
    source.addEventListener('error', () => {
      if (disposed) return;
      sseHealthy = false;
      onConnectionChange?.(false);
      startFallbackPolling();
    });
  } catch {
    onConnectionChange?.(false);
    startFallbackPolling();
  }

  return () => {
    disposed = true;
    if (pollTimer !== null) window.clearInterval(pollTimer);
    try {
      source?.close();
    } catch {
      // ignore
    }
  };
}

/**
 * Compresses a student's notebook photo client-side into a crisp, lean JPEG data URL
 * (max 1080px, ~50-180KB) so it uploads rapidly over classroom Wi-Fi/4G.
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

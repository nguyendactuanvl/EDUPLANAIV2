import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  Grid,
  Hash,
  ListChecks,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  PanelRight,
  Power,
  QrCode,
  Radio,
  RotateCcw,
  Trash2,
  Unlock,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import type { User } from 'firebase/auth';
import {
  buildJoinUrl,
  clearActivitySubmissions,
  closeLiveRoom,
  completeTeacherRedirectSignIn,
  consumePendingLiveQrTitle,
  createLiveRoom,
  deleteLiveSubmission,
  fetchTeacherRoom,
  formatTimeAgoVi,
  getCurrentTeacherUser,
  isEmbeddedIframe,
  loadStoredHostSession,
  saveStoredHostSession,
  setLiveActivity,
  signInTeacherWithGoogle,
  signInTeacherWithRedirect,
  signOutTeacher,
  subscribeLiveRoom,
  subscribeTeacherAuth,
} from './liveClassroomService';
import {
  LIVE_ACTIVITY_OPTIONS,
  type LiveActivityType,
  type LiveSubmission,
  type TeacherLiveRoom,
  type TrueFalseMode,
} from './types';

export type LivePanelViewMode = 'dock' | 'panel' | 'spotlight';

interface TeacherLivePanelProps {
  isOpen: boolean;
  onClosePanel: () => void;
  currentSlideLabel?: string;
  onInsertStudentPhoto: (dataUrl: string, studentName: string, caption?: string) => Promise<void> | void;
  onRoomStatusChange?: (status: { active: boolean; code?: string; participantCount: number; submissionCount: number }) => void;
}

const WORD_COLORS = [
  'text-indigo-700 dark:text-indigo-300',
  'text-blue-600 dark:text-sky-300',
  'text-emerald-600 dark:text-emerald-300',
  'text-rose-600 dark:text-rose-300',
  'text-amber-600 dark:text-amber-300',
  'text-violet-600 dark:text-violet-300',
  'text-teal-600 dark:text-teal-300',
  'text-fuchsia-600 dark:text-fuchsia-300',
];

const MCQ_BAR_COLOR: Record<string, string> = {
  A: 'bg-rose-500',
  B: 'bg-blue-500',
  C: 'bg-amber-500',
  D: 'bg-emerald-500',
};

const ACTIVITY_ICON: Record<LiveActivityType, React.ReactNode> = {
  idle: <QrCode className="w-3.5 h-3.5" />,
  wordcloud: <Cloud className="w-3.5 h-3.5" />,
  mcq: <ListChecks className="w-3.5 h-3.5" />,
  truefalse: <CheckCircle2 className="w-3.5 h-3.5" />,
  shortanswer: <Hash className="w-3.5 h-3.5" />,
  photo: <Camera className="w-3.5 h-3.5" />,
};

export function TeacherLivePanel({
  isOpen,
  onClosePanel,
  currentSlideLabel,
  onInsertStudentPhoto,
  onRoomStatusChange,
}: TeacherLivePanelProps) {
  const [room, setRoom] = useState<TeacherLiveRoom | null>(null);
  const [teacherUser, setTeacherUser] = useState<User | null>(() => getCurrentTeacherUser());
  const [authReady, setAuthReady] = useState(false);
  const [connected, setConnected] = useState(true);
  const [viewMode, setViewMode] = useState<LivePanelViewMode>('panel');
  const [showQrModal, setShowQrModal] = useState(false);
  const [showStudentNames, setShowStudentNames] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [roomTitleDraft, setRoomTitleDraft] = useState('Lớp học tương tác');

  // Local editable drafts synced cleanly when activity changes
  const [promptDraft, setPromptDraft] = useState('');
  const [answerDraft, setAnswerDraft] = useState('');
  const [spotlightPhotoId, setSpotlightPhotoId] = useState<string | null>(null);
  const [insertingPhotoId, setInsertingPhotoId] = useState<string | null>(null);

  // Track authenticated teacher identity & finish any same-window redirect sign-in
  useEffect(() => {
    const savedTitle = consumePendingLiveQrTitle();
    if (savedTitle) setRoomTitleDraft(savedTitle);
    void completeTeacherRedirectSignIn().then((redirectUser) => {
      if (redirectUser) setTeacherUser(redirectUser);
    });
    const unsub = subscribeTeacherAuth((user) => {
      setTeacherUser(user);
      setAuthReady(true);
      if (!user) {
        setRoom(null);
      }
    });
    return unsub;
  }, []);

  // Resume existing host session once teacher auth is confirmed and UID matches
  useEffect(() => {
    if (!authReady || !teacherUser) return;
    const stored = loadStoredHostSession();
    if (!stored || stored.hostUid !== teacherUser.uid) return;
    let cancelled = false;
    fetchTeacherRoom(stored.code)
      .then((existing) => {
        if (cancelled) return;
        setRoom(existing);
      })
      .catch(() => {
        if (!cancelled) saveStoredHostSession(null);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, teacherUser?.uid]);

  // Live Firestore subscription for authenticated room host
  useEffect(() => {
    if (!room?.code || !teacherUser) return;
    const unsubscribe = subscribeLiveRoom<TeacherLiveRoom>({
      code: room.code,
      isTeacher: true,
      onState: (next) => {
        setRoom(next);
      },
      onClosed: () => {
        setRoom(null);
        saveStoredHostSession(null);
        setErrorMsg('Phiên lớp học đã kết thúc hoặc hết hạn trong ngày.');
      },
      onConnectionChange: (isConn) => setConnected(isConn),
    });
    return unsubscribe;
  }, [room?.code, teacherUser?.uid]);

  // Keep parent TeachingBoardWorkspace informed for toolbar badge count
  useEffect(() => {
    onRoomStatusChange?.({
      active: Boolean(room),
      code: room?.code,
      participantCount: room?.participantCount || 0,
      submissionCount: room?.submissions?.length || 0,
    });
  }, [room, onRoomStatusChange]);

  // Generate QR code whenever room code changes
  const joinUrl = useMemo(() => (room?.code ? buildJoinUrl(room.code) : ''), [room?.code]);
  useEffect(() => {
    if (!joinUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(joinUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  // Sync prompt & answer draft on activity switch
  useEffect(() => {
    if (!room?.activity) return;
    setPromptDraft(room.activity.prompt || '');
    setAnswerDraft(room.activity.correctAnswer || '');
  }, [room?.activity?.id]);

  const handleStartRoom = async () => {
    setIsBusy(true);
    setErrorMsg('');
    try {
      let currentUser = teacherUser;
      if (!currentUser) {
        const res = await signInTeacherWithGoogle(roomTitleDraft.trim() || 'Lớp học tương tác');
        if (res.redirecting || !res.user) {
          // Navigating to Google sign-in in the same window (pop-up was blocked)
          return;
        }
        currentUser = res.user;
        setTeacherUser(currentUser);
      }
      const created = await createLiveRoom(roomTitleDraft.trim() || 'Lớp học tương tác');
      setRoom(created);
      saveStoredHostSession({
        code: created.code,
        hostUid: currentUser.uid,
        title: created.title,
        createdAt: created.createdAt,
      });
      setShowQrModal(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không tạo được phòng lớp học.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRedirectLogin = async () => {
    setIsBusy(true);
    setErrorMsg('');
    try {
      await signInTeacherWithRedirect(roomTitleDraft.trim() || 'Lớp học tương tác');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không chuyển sang trang đăng nhập Google được.');
      setIsBusy(false);
    }
  };

  const handleSwitchTeacherAccount = async () => {
    setIsBusy(true);
    setErrorMsg('');
    try {
      await signOutTeacher();
      setRoom(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleEndRoom = async () => {
    if (!room) return;
    setIsBusy(true);
    try {
      await closeLiveRoom(room.code);
    } finally {
      setRoom(null);
      saveStoredHostSession(null);
      setConfirmEnd(false);
      setShowQrModal(false);
      setIsBusy(false);
    }
  };

  const handleLaunchActivity = useCallback(
    async (type: LiveActivityType) => {
      if (!room || !teacherUser) return;
      const meta = LIVE_ACTIVITY_OPTIONS.find((x) => x.type === type);
      setIsBusy(true);
      setErrorMsg('');
      try {
        const updated = await setLiveActivity(room.code, {
          type,
          mode: 'new',
          prompt: meta?.defaultPrompt || '',
          slideLabel: currentSlideLabel || '',
          tfMode: 'four',
          resultsVisible: type === 'wordcloud' || type === 'photo',
        });
        setRoom(updated);
        setSpotlightPhotoId(null);
        if (viewMode === 'dock') setViewMode('panel');
      } catch (err: any) {
        setErrorMsg(err?.message || 'Không chuyển được hoạt động.');
      } finally {
        setIsBusy(false);
      }
    },
    [room, teacherUser, currentSlideLabel, viewMode]
  );

  const handleUpdateActivity = useCallback(
    async (patch: {
      prompt?: string;
      allowMultiple?: boolean;
      tfMode?: TrueFalseMode;
      correctAnswer?: string;
      locked?: boolean;
      resultsVisible?: boolean;
      answerRevealed?: boolean;
    }) => {
      if (!room || !teacherUser) return;
      try {
        const updated = await setLiveActivity(room.code, {
          type: room.activity.type,
          mode: 'update',
          slideLabel: currentSlideLabel || room.activity.slideLabel,
          ...patch,
        });
        setRoom(updated);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Không cập nhật được cài đặt.');
      }
    },
    [room, teacherUser, currentSlideLabel]
  );

  const handleClearResults = async () => {
    if (!room || !teacherUser) return;
    setIsBusy(true);
    try {
      const updated = await clearActivitySubmissions(room.code);
      setRoom(updated);
      setSpotlightPhotoId(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không xóa được kết quả.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteSub = async (subId: string) => {
    if (!room || !teacherUser) return;
    try {
      const updated = await deleteLiveSubmission(room.code, subId);
      setRoom(updated);
      if (spotlightPhotoId === subId) setSpotlightPhotoId(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không xóa được mục này.');
    }
  };

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleInsertPhoto = async (sub: LiveSubmission) => {
    if (!sub.photoDataUrl) return;
    setInsertingPhotoId(sub.id);
    try {
      await onInsertStudentPhoto(sub.photoDataUrl, sub.studentName, sub.caption);
      setSpotlightPhotoId(null);
      setViewMode('dock');
    } finally {
      setInsertingPhotoId(null);
    }
  };

  // Aggregated data for charts
  const mcqStats = useMemo(() => {
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    if (!room || room.activity.type !== 'mcq') return { counts, total: 0 };
    for (const s of room.submissions) {
      const list = Array.isArray(s.choices) && s.choices.length ? s.choices : s.value ? [s.value] : [];
      for (const c of list) {
        if (c in counts) counts[c]++;
      }
    }
    return { counts, total: room.submissions.length };
  }, [room]);

  const tfStats = useMemo(() => {
    if (!room || room.activity.type !== 'truefalse') return { keys: [] as string[], counts: {} as Record<string, { true: number; false: number }> };
    const keys = room.activity.tfMode === 'single' ? ['single'] : ['a', 'b', 'c', 'd'];
    const counts: Record<string, { true: number; false: number }> = {};
    for (const k of keys) counts[k] = { true: 0, false: 0 };
    for (const s of room.submissions) {
      if (!s.tfValues) continue;
      for (const k of keys) {
        if (s.tfValues[k] === true) counts[k].true++;
        else if (s.tfValues[k] === false) counts[k].false++;
      }
    }
    return { keys, counts };
  }, [room]);

  const wordCloudItems = useMemo(() => {
    if (!room || room.activity.type !== 'wordcloud') return [];
    const map = new Map<string, { text: string; count: number; subIds: string[] }>();
    for (const s of room.submissions) {
      const text = (s.value || '').trim();
      if (!text) continue;
      const key = text.toLowerCase();
      const prev = map.get(key);
      if (prev) {
        prev.count++;
        prev.subIds.push(s.id);
      } else {
        map.set(key, { text, count: 1, subIds: [s.id] });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [room]);

  const shortAnswerGroups = useMemo(() => {
    if (!room || room.activity.type !== 'shortanswer') return [];
    const map = new Map<string, { text: string; count: number; students: string[]; subIds: string[] }>();
    for (const s of room.submissions) {
      const text = (s.value || '').trim();
      if (!text) continue;
      const key = text.toLowerCase().replace(/\s+/g, ' ');
      const prev = map.get(key);
      if (prev) {
        prev.count++;
        prev.students.push(s.studentName);
        prev.subIds.push(s.id);
      } else {
        map.set(key, { text, count: 1, students: [s.studentName], subIds: [s.id] });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [room]);

  const photoSubmissions = useMemo(() => {
    if (!room || room.activity.type !== 'photo') return [];
    return room.submissions.filter((s) => Boolean(s.photoDataUrl)).sort((a, b) => b.createdAt - a.createdAt);
  }, [room]);

  const spotlightIdx = spotlightPhotoId
    ? photoSubmissions.findIndex((p) => p.id === spotlightPhotoId)
    : -1;
  const spotlightPhoto = spotlightIdx >= 0 ? photoSubmissions[spotlightIdx] : null;

  if (!isOpen) return null;

  // Create room prompt when no active session
  if (!room) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5" />
              <h3 className="text-base font-extrabold">Mở lớp học tương tác QR</h3>
            </div>
            <button
              type="button"
              onClick={onClosePanel}
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Tạo mã QR và mã lớp 6 ký tự để học sinh quét bằng điện thoại và tương tác trực tiếp
              ngay trên màn chiếu bài giảng PowerPoint / PDF.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50">
                <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                Đám mây từ khảo sát
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/50">
                <ListChecks className="w-3.5 h-3.5 text-blue-600" />
                Trắc nghiệm A-B-C-D
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Đúng / Sai &amp; TLN
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50">
                <Camera className="w-3.5 h-3.5 text-amber-600" />
                Chụp ảnh vở lên bảng
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                Tên buổi học / Lớp
              </label>
              <input
                type="text"
                value={roomTitleDraft}
                onChange={(e) => setRoomTitleDraft(e.target.value.slice(0, 120))}
                placeholder="VD: Toán 12A1 — Hàm số"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
              {teacherUser ? (
                <>
                  <span className="truncate font-semibold">
                    GV: {teacherUser.displayName || teacherUser.email}
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleSwitchTeacherAccount}
                    className="text-indigo-600 dark:text-sky-300 font-bold hover:underline shrink-0 cursor-pointer"
                  >
                    Đổi tài khoản
                  </button>
                </>
              ) : (
                <span className="leading-snug">
                  Chỉ giáo viên đăng nhập Google để bảo vệ quyền điều khiển &amp; xóa dữ liệu phòng. Học sinh quét QR vào ngay không cần đăng nhập.
                </span>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={handleStartRoom}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
            >
              {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
              {teacherUser ? 'Tạo mã QR & Bắt đầu lớp học' : 'Đăng nhập Google & Tạo mã QR'}
            </button>

            {!teacherUser && (
              <div className="text-center">
                {isEmbeddedIframe() ? (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-indigo-600 dark:text-sky-300 hover:underline"
                  >
                    Bị chặn pop-up? Mở trong tab mới để đăng nhập Google
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleRedirectLogin}
                    className="text-xs font-semibold text-indigo-600 dark:text-sky-300 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Đăng nhập trực tiếp (không cần pop-up)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activity = room.activity;
  const correctList = (activity.correctAnswer || '')
    .split(/[,;|]/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const renderActivityBody = (isLarge: boolean) => {
    if (activity.type === 'idle') {
      return (
        <div className="flex flex-col items-center justify-center text-center py-6 px-4 gap-4">
          {qrDataUrl && (
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="p-3 rounded-2xl bg-white shadow-md border border-slate-200 hover:scale-[1.02] transition cursor-pointer"
              title="Bấm để phóng to QR cho cả lớp quét"
            >
              <img
                src={qrDataUrl}
                alt="QR vào lớp học"
                className={cn(isLarge ? 'w-60 h-60' : 'w-40 h-40', 'object-contain')}
              />
            </button>
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mã lớp học
            </p>
            <p
              className={cn(
                'font-black tracking-[0.22em] text-indigo-700 dark:text-sky-300 mt-0.5',
                isLarge ? 'text-5xl' : 'text-3xl'
              )}
            >
              {room.code}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Học sinh quét QR hoặc nhập mã lớp → chọn một hoạt động ở trên để bắt đầu!
            </p>
          </div>
        </div>
      );
    }

    if (activity.type === 'wordcloud') {
      const maxCount = Math.max(1, ...wordCloudItems.map((w) => w.count));
      return (
        <div className="space-y-3">
          {wordCloudItems.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-400 font-medium">
              Đang chờ học sinh gửi từ khóa lên đám mây…
            </div>
          ) : (
            <div
              className={cn(
                'flex flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4',
                isLarge ? 'min-h-[300px] p-8 gap-x-6 gap-y-4' : 'min-h-[190px]'
              )}
            >
              {wordCloudItems.map((item, idx) => {
                const ratio = item.count / maxCount;
                const fontSize = isLarge
                  ? Math.round(22 + ratio * 42)
                  : Math.round(15 + ratio * 24);
                return (
                  <span
                    key={item.text}
                    className={cn(
                      'group relative inline-flex items-baseline gap-1 font-black leading-none transition-all duration-300',
                      WORD_COLORS[idx % WORD_COLORS.length]
                    )}
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    <span>{item.text}</span>
                    {item.count > 1 && (
                      <sup className="text-[11px] font-bold text-slate-400">×{item.count}</sup>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteSub(item.subIds[item.subIds.length - 1])}
                      className="opacity-0 group-hover:opacity-100 -top-2 -right-2 absolute w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      title="Xóa 1 lượt của từ này"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (activity.type === 'mcq') {
      const total = Math.max(1, mcqStats.total);
      return (
        <div className="space-y-3">
          {/* Quick MCQ options */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activity.allowMultiple)}
                onChange={(e) => handleUpdateActivity({ allowMultiple: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              Cho phép chọn nhiều đáp án
            </label>
            <div className="inline-flex items-center gap-1">
              <span className="text-slate-500 font-semibold mr-1">Đáp án đúng:</span>
              {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                const active = correctList.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      const next = activity.allowMultiple
                        ? active
                          ? correctList.filter((x) => x !== opt)
                          : [...correctList, opt].sort()
                        : active
                          ? []
                          : [opt];
                      handleUpdateActivity({ correctAnswer: next.join(',') });
                    }}
                    className={cn(
                      'w-6 h-6 rounded-md text-xs font-black border cursor-pointer',
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={cn('space-y-3', isLarge && 'space-y-4')}>
            {(['A', 'B', 'C', 'D'] as const).map((opt) => {
              const count = mcqStats.counts[opt] || 0;
              const pct = mcqStats.total > 0 ? Math.round((count / total) * 100) : 0;
              const isCorrect = activity.answerRevealed && correctList.includes(opt);
              return (
                <div
                  key={opt}
                  className={cn(
                    'rounded-xl border p-2.5 transition',
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center justify-center rounded-lg text-white font-black',
                          MCQ_BAR_COLOR[opt],
                          isLarge ? 'w-9 h-9 text-lg' : 'w-7 h-7 text-sm'
                        )}
                      >
                        {opt}
                      </span>
                      {isCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <Check className="w-4 h-4" /> Đáp án đúng
                        </span>
                      )}
                    </div>
                    <span className={cn('font-extrabold tabular-nums text-slate-800 dark:text-slate-100', isLarge ? 'text-xl' : 'text-sm')}>
                      {activity.resultsVisible || activity.answerRevealed ? `${count} (${pct}%)` : '•••'}
                    </span>
                  </div>
                  <div className={cn('w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden', isLarge ? 'h-5' : 'h-3')}>
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        isCorrect ? 'bg-emerald-500' : MCQ_BAR_COLOR[opt]
                      )}
                      style={{
                        width: activity.resultsVisible || activity.answerRevealed ? `${pct}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (activity.type === 'truefalse') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => handleUpdateActivity({ tfMode: 'single' })}
                className={cn(
                  'px-2.5 py-1 rounded-md font-bold cursor-pointer',
                  activity.tfMode === 'single'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 shadow-xs'
                    : 'text-slate-500'
                )}
              >
                1 mệnh đề
              </button>
              <button
                type="button"
                onClick={() => handleUpdateActivity({ tfMode: 'four' })}
                className={cn(
                  'px-2.5 py-1 rounded-md font-bold cursor-pointer',
                  activity.tfMode !== 'single'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 shadow-xs'
                    : 'text-slate-500'
                )}
              >
                4 ý a, b, c, d
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {tfStats.keys.map((key) => {
              const bucket = tfStats.counts[key] || { true: 0, false: 0 };
              const total = bucket.true + bucket.false;
              const truePct = total > 0 ? Math.round((bucket.true / total) * 100) : 0;
              const falsePct = total > 0 ? 100 - truePct : 0;
              return (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm font-extrabold">
                    <span className="text-slate-800 dark:text-slate-100">
                      {key === 'single' ? 'Mệnh đề' : `Ý ${key})`}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                      <span className="text-emerald-600">
                        Đúng: {activity.resultsVisible || activity.answerRevealed ? `${bucket.true} (${truePct}%)` : '••'}
                      </span>
                      <span className="text-rose-600">
                        Sai: {activity.resultsVisible || activity.answerRevealed ? `${bucket.false} (${falsePct}%)` : '••'}
                      </span>
                    </div>
                  </div>
                  <div className={cn('w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-700', isLarge ? 'h-5' : 'h-3')}>
                    {(activity.resultsVisible || activity.answerRevealed) && total > 0 && (
                      <>
                        <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${truePct}%` }} />
                        <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${falsePct}%` }} />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value.slice(0, 80))}
              placeholder="Ghi đáp án chuẩn (VD: Đ, S, Đ, Đ)"
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold outline-none"
            />
            <button
              type="button"
              onClick={() => handleUpdateActivity({ correctAnswer: answerDraft.trim() })}
              className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              Lưu
            </button>
          </div>
        </div>
      );
    }

    if (activity.type === 'shortanswer') {
      const normalizedTarget = (activity.correctAnswer || '').trim().toLowerCase().replace(/\s+/g, ' ');
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value.slice(0, 80))}
              placeholder="Đáp án đúng (tuỳ chọn, VD: 12,5)"
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold outline-none"
            />
            <button
              type="button"
              onClick={() => handleUpdateActivity({ correctAnswer: answerDraft.trim() })}
              className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              Lưu
            </button>
            <button
              type="button"
              onClick={() => setShowStudentNames((v) => !v)}
              className={cn(
                'px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer',
                showStudentNames
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              )}
              title="Hiện/Ẩn tên học sinh"
            >
              {showStudentNames ? 'Ẩn tên' : 'Hiện tên'}
            </button>
          </div>

          {shortAnswerGroups.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-400 font-medium">
              Đang chờ học sinh gửi đáp án trả lời ngắn…
            </div>
          ) : !activity.resultsVisible && !activity.answerRevealed ? (
            <div className="text-center py-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 font-semibold">
              Đã nhận <span className="text-indigo-600 font-black">{room.submissions.length}</span> câu trả lời — bấm{' '}
              <strong>Hiện kết quả</strong> để công bố!
            </div>
          ) : (
            <div className={cn('grid gap-2', isLarge ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-1')}>
              {shortAnswerGroups.map((g) => {
                const isMatch =
                  activity.answerRevealed &&
                  normalizedTarget &&
                  g.text.toLowerCase().replace(/\s+/g, ' ') === normalizedTarget;
                return (
                  <div
                    key={g.text}
                    className={cn(
                      'rounded-xl border p-3 flex flex-col gap-1',
                      isMatch
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('font-extrabold text-slate-900 dark:text-slate-100 break-words', isLarge ? 'text-xl' : 'text-sm')}>
                        {g.text}
                      </span>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-sky-300 text-xs font-black tabular-nums">
                        {g.count}
                      </span>
                    </div>
                    {showStudentNames && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {g.students.join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // PHOTO GALLERY
    return (
      <div className="space-y-3">
        {photoSubmissions.length === 0 ? (
          <div className="text-center py-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-400 font-medium space-y-1">
            <Camera className="w-8 h-8 mx-auto opacity-50" />
            <p>Đang chờ học sinh chụp ảnh vở bài tập gửi lên…</p>
          </div>
        ) : (
          <div className={cn('grid gap-3', isLarge ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2')}>
            {photoSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setSpotlightPhotoId(sub.id)}
                  className="relative aspect-[4/3] bg-slate-900 overflow-hidden cursor-pointer"
                >
                  <img
                    src={sub.photoDataUrl}
                    alt={`Bài của ${sub.studentName}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                  />
                </button>
                <div className="p-2 flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {sub.studentName}
                      </p>
                      <p className="text-[10px] text-slate-500">{formatTimeAgoVi(sub.createdAt)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSub(sub.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Xóa ảnh này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {sub.caption && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
                      {sub.caption}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={insertingPhotoId === sub.id}
                    onClick={() => handleInsertPhoto(sub)}
                    className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {insertingPhotoId === sub.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <FilePlus2 className="w-3 h-3" />
                    )}
                    Chèn vào bảng chấm
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Compact Floating Dock Mode (leaves PPT/PDF completely open!)
  if (viewMode === 'dock') {
    return (
      <div className="fixed bottom-4 right-4 z-40 rounded-2xl bg-slate-900/95 text-white border border-slate-700 shadow-2xl p-2.5 flex items-center gap-3 backdrop-blur-md max-w-[calc(100vw-2rem)]">
        {qrDataUrl && (
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="p-1 rounded-lg bg-white shrink-0 cursor-pointer"
            title="Phóng to QR lớp học"
          >
            <img src={qrDataUrl} alt="QR" className="w-11 h-11" />
          </button>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black tracking-[0.18em] text-sky-300">{room.code}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
              <Users className="w-3 h-3" /> {room.participantCount}
            </span>
            <span className="text-[11px] font-bold text-amber-300">
              {room.submissions.length} gửi
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1">
            {LIVE_ACTIVITY_OPTIONS.map((opt) => (
              <button
                key={opt.type}
                type="button"
                onClick={() => handleLaunchActivity(opt.type)}
                className={cn(
                  'px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition whitespace-nowrap',
                  activity.type === opt.type
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                )}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 pl-1 border-l border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode('panel')}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="Mở bảng kết quả bên phải"
          >
            <PanelRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('spotlight')}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            title="Phóng to kết quả toàn màn hình"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClosePanel}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
            title="Ẩn tạm (lớp vẫn đang mở)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Main Live Panel (Side Drawer OR Fullscreen Spotlight) */}
      <div
        className={cn(
          'fixed z-40 flex flex-col bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden',
          viewMode === 'spotlight'
            ? 'inset-3 sm:inset-6 rounded-2xl border'
            : 'top-14 bottom-3 right-3 w-[calc(100vw-1.5rem)] sm:w-[430px] rounded-2xl border'
        )}
      >
        {/* Header: Class code + status + view switcher */}
        <div className="shrink-0 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-indigo-800 font-black text-sm tracking-[0.14em] shadow-xs cursor-pointer hover:bg-indigo-50"
              title="Bấm để phóng to mã QR cho cả lớp quét"
            >
              <QrCode className="w-4 h-4" />
              {room.code}
            </button>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 bg-white/15 px-2 py-0.5 rounded-md">
                <Users className="w-3.5 h-3.5" />
                {room.participantCount}
              </span>
              <span title={connected ? 'Đang đồng bộ trực tiếp' : 'Đang kết nối lại'}>
                {connected ? <Wifi className="w-3.5 h-3.5 text-emerald-300" /> : <WifiOff className="w-3.5 h-3.5 text-amber-300" />}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
              title="Sao chép link tham gia cho học sinh"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'spotlight' ? 'panel' : 'spotlight')}
              className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
              title={viewMode === 'spotlight' ? 'Thu về cột bên phải' : 'Phóng to chiếu cả lớp'}
            >
              {viewMode === 'spotlight' ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('dock')}
              className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
              title="Thu gọn xuống góc dưới để xem toàn bộ slide"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClosePanel}
              className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
              title="Ẩn tạm (lớp học vẫn giữ kết nối)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Activity Switcher Strip */}
        <div className="shrink-0 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 px-2.5 py-2 flex items-center gap-1 overflow-x-auto">
          {LIVE_ACTIVITY_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              disabled={isBusy}
              onClick={() => handleLaunchActivity(opt.type)}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition border',
                activity.type === opt.type
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              )}
            >
              {ACTIVITY_ICON[opt.type]}
              {opt.shortLabel}
            </button>
          ))}
        </div>

        {/* Prompt & Controls Bar */}
        {activity.type !== 'idle' && (
          <div className="shrink-0 px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={promptDraft}
                onChange={(e) => setPromptDraft(e.target.value.slice(0, 300))}
                placeholder="Nội dung câu hỏi / yêu cầu (để trống nếu đã có trên slide)…"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => handleUpdateActivity({ prompt: promptDraft.trim() })}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Gửi
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleUpdateActivity({ locked: !activity.locked })}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer',
                    activity.locked
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  )}
                >
                  {activity.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {activity.locked ? 'Mở nhận bài' : 'Khóa bài'}
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdateActivity({ resultsVisible: !activity.resultsVisible })}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer',
                    activity.resultsVisible
                      ? 'bg-blue-50 border-blue-300 text-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  )}
                >
                  {activity.resultsVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {activity.resultsVisible ? 'Đang hiện KQ' : 'Hiện kết quả'}
                </button>

                {(activity.type === 'mcq' || activity.type === 'truefalse' || activity.type === 'shortanswer') && (
                  <button
                    type="button"
                    onClick={() => handleUpdateActivity({ answerRevealed: !activity.answerRevealed })}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer',
                      activity.answerRevealed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    )}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {activity.answerRevealed ? 'Ẩn đáp án' : 'Hiện đáp án'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black tabular-nums text-indigo-700 dark:text-sky-300">
                  {room.submissions.length} phản hồi
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClearResults}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Xóa kết quả để sang câu mới"
                >
                  <RotateCcw className="w-3 h-3" />
                  Làm mới
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Results Area */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {errorMsg && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {renderActivityBody(viewMode === 'spotlight')}
        </div>

        {/* Footer: End Session */}
        <div className="shrink-0 px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="font-bold text-indigo-600 dark:text-sky-300 hover:underline cursor-pointer"
          >
            Phóng to mã QR lớp học
          </button>

          {confirmEnd ? (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-rose-600">Đóng lớp?</span>
              <button
                type="button"
                onClick={handleEndRoom}
                className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmEnd(false)}
                className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              className="inline-flex items-center gap-1 font-bold text-rose-600 hover:underline cursor-pointer"
            >
              <Power className="w-3 h-3" />
              Kết thúc lớp
            </button>
          )}
        </div>
      </div>

      {/* Giant QR Projector Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl text-center space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">
                Quét mã để tương tác ngay
              </p>
              <h3 className="text-2xl font-black mt-1">{room.title}</h3>
            </div>
            {qrDataUrl && (
              <div className="inline-block p-4 rounded-3xl border-2 border-slate-200 bg-white shadow-inner">
                <img src={qrDataUrl} alt="Mã QR lớp học" className="w-64 h-64 sm:w-72 sm:h-72 mx-auto" />
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Hoặc nhập mã lớp học
              </p>
              <p className="text-5xl sm:text-6xl font-black tracking-[0.22em] text-indigo-700 mt-1">
                {room.code}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? 'Đã sao chép đường dẫn' : 'Sao chép link tham gia'}
              </button>
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                <Users className="w-4 h-4" />
                {room.participantCount} học sinh đã vào lớp
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Notebook Photo Spotlight Modal */}
      {spotlightPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex flex-col p-4"
          onClick={() => setSpotlightPhotoId(null)}
        >
          <div
            className="flex items-center justify-between text-white mb-3 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-lg font-extrabold">{spotlightPhoto.studentName}</h3>
              {spotlightPhoto.caption && (
                <p className="text-sm text-slate-300">{spotlightPhoto.caption}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={insertingPhotoId === spotlightPhoto.id}
                onClick={() => handleInsertPhoto(spotlightPhoto)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {insertingPhotoId === spotlightPhoto.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FilePlus2 className="w-4 h-4" />
                )}
                Chèn vào bảng viết để chấm
              </button>
              <button
                type="button"
                onClick={() => setSpotlightPhotoId(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 min-h-0 flex items-center justify-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            {spotlightIdx > 0 && (
              <button
                type="button"
                onClick={() => setSpotlightPhotoId(photoSubmissions[spotlightIdx - 1].id)}
                className="absolute left-2 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            <img
              src={spotlightPhoto.photoDataUrl}
              alt={`Bài làm của ${spotlightPhoto.studentName}`}
              className="max-h-full max-w-full object-contain rounded-xl shadow-2xl bg-white"
            />
            {spotlightIdx < photoSubmissions.length - 1 && (
              <button
                type="button"
                onClick={() => setSpotlightPhotoId(photoSubmissions[spotlightIdx + 1].id)}
                className="absolute right-2 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default TeacherLivePanel;

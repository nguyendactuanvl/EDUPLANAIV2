import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Radio,
  Send,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
  X,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  compressStudentNotebookPhoto,
  joinLiveRoom,
  loadStoredStudentProfile,
  saveStoredStudentProfile,
  submitLiveResponse,
  subscribeLiveRoom,
} from './liveClassroomService';
import type { StudentLiveRoom } from './types';

interface StudentLiveViewProps {
  initialCode?: string;
}

const MCQ_OPTIONS = ['A', 'B', 'C', 'D'] as const;
const MCQ_STYLE: Record<string, { idle: string; active: string }> = {
  A: {
    idle: 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100',
    active: 'border-rose-600 bg-rose-600 text-white shadow-lg shadow-rose-500/25',
  },
  B: {
    idle: 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100',
    active: 'border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-500/25',
  },
  C: {
    idle: 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100',
    active: 'border-amber-500 bg-amber-500 text-white shadow-lg shadow-amber-500/25',
  },
  D: {
    idle: 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100',
    active: 'border-emerald-600 bg-emerald-600 text-white shadow-lg shadow-emerald-500/25',
  },
};

export function StudentLiveView({ initialCode = '' }: StudentLiveViewProps) {
  const stored = useMemo(() => loadStoredStudentProfile(), []);
  const [roomCodeInput, setRoomCodeInput] = useState(
    initialCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  );
  const [studentName, setStudentName] = useState(stored?.studentName || '');
  const [studentId, setStudentId] = useState(stored?.studentId || '');
  const [activeCode, setActiveCode] = useState('');
  const [room, setRoom] = useState<StudentLiveRoom | null>(null);
  const [connected, setConnected] = useState(true);
  const [roomClosedReason, setRoomClosedReason] = useState<string | null>(null);

  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Activity-specific draft inputs
  const [wordInput, setWordInput] = useState('');
  const [selectedMcq, setSelectedMcq] = useState<string[]>([]);
  const [tfDraft, setTfDraft] = useState<Record<string, boolean>>({});
  const [shortInput, setShortInput] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);

  const lastActivityIdRef = useRef<string>('');
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const showFeedback = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    if (type === 'ok') {
      window.setTimeout(() => {
        setFeedback((prev) => (prev?.text === text ? null : prev));
      }, 2800);
    }
  }, []);

  // Reset local draft when teacher starts a new activity
  useEffect(() => {
    if (!room?.activity?.id) return;
    if (room.activity.id !== lastActivityIdRef.current) {
      lastActivityIdRef.current = room.activity.id;
      const myFirst = room.mySubmissions[0];
      setWordInput('');
      setSelectedMcq(myFirst?.choices ? [...myFirst.choices] : []);
      setTfDraft(myFirst?.tfValues ? { ...myFirst.tfValues } : {});
      setShortInput(room.activity.type === 'shortanswer' ? myFirst?.value || '' : '');
      setPhotoPreview(null);
      setPhotoCaption('');
      setFeedback(null);
    }
  }, [room]);

  // Subscribe to real-time updates after joining
  useEffect(() => {
    if (!activeCode || !studentId) return;
    const unsubscribe = subscribeLiveRoom<StudentLiveRoom>({
      code: activeCode,
      studentId,
      onState: (nextRoom) => {
        setRoomClosedReason(null);
        setRoom(nextRoom);
      },
      onClosed: (reason) => {
        setRoomClosedReason(reason || 'ended');
      },
      onConnectionChange: (isConn) => setConnected(isConn),
    });
    return unsubscribe;
  }, [activeCode, studentId]);

  const handleJoin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = roomCodeInput.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const name = studentName.trim();
    if (!code || code.length < 4) {
      setJoinError('Vui lòng nhập mã lớp học hợp lệ (ví dụ: AB12CD).');
      return;
    }
    if (!name) {
      setJoinError('Vui lòng nhập họ và tên của em.');
      return;
    }

    setIsJoining(true);
    setJoinError('');
    try {
      const res = await joinLiveRoom(code, name, studentId || undefined);
      setStudentId(res.studentId);
      setStudentName(res.studentName);
      saveStoredStudentProfile({ studentId: res.studentId, studentName: res.studentName });
      setRoom(res.room);
      setRoomClosedReason(null);
      setActiveCode(res.room.code);
    } catch (err: any) {
      setJoinError(err?.message || 'Không vào được lớp học. Hãy kiểm tra mã lớp.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeave = () => {
    setActiveCode('');
    setRoom(null);
    setRoomClosedReason(null);
    setFeedback(null);
  };

  const submitPayload = async (payload: {
    value?: string;
    choices?: string[];
    tfValues?: Record<string, boolean>;
    photoDataUrl?: string;
    caption?: string;
  }, okMessage: string) => {
    if (!room || !activeCode || isSubmitting) return;
    setIsSubmitting(true);
    setFeedback(null);
    try {
      const updated = await submitLiveResponse(activeCode, {
        studentId,
        studentName,
        ...payload,
      });
      setRoom(updated);
      showFeedback('ok', okMessage);
      return true;
    } catch (err: any) {
      showFeedback('err', err?.message || 'Không gửi được câu trả lời. Thử lại nhé.');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = wordInput.trim();
    if (!text) return;
    const ok = await submitPayload({ value: text }, 'Đã gửi ý kiến lên màn chiếu!');
    if (ok) setWordInput('');
  };

  const handleMcqTap = async (option: string) => {
    if (!room || room.activity.locked) return;
    if (room.activity.allowMultiple) {
      setSelectedMcq((prev) =>
        prev.includes(option) ? prev.filter((x) => x !== option) : [...prev, option].sort()
      );
      return;
    }
    setSelectedMcq([option]);
    await submitPayload({ choices: [option] }, `Đã chọn đáp án ${option}`);
  };

  const handleMcqMultiSubmit = async () => {
    if (!selectedMcq.length) return;
    await submitPayload({ choices: selectedMcq }, `Đã gửi lựa chọn: ${selectedMcq.join(', ')}`);
  };

  const handleTfTap = (key: string, val: boolean) => {
    if (!room || room.activity.locked) return;
    setTfDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleTfSubmit = async () => {
    if (!room) return;
    const keys = room.activity.tfMode === 'single' ? ['single'] : ['a', 'b', 'c', 'd'];
    const filtered: Record<string, boolean> = {};
    for (const k of keys) {
      if (typeof tfDraft[k] === 'boolean') filtered[k] = tfDraft[k];
    }
    if (Object.keys(filtered).length === 0) {
      showFeedback('err', 'Hãy chọn Đúng hoặc Sai trước khi gửi nhé.');
      return;
    }
    await submitPayload({ tfValues: filtered }, 'Đã gửi bài Đúng / Sai!');
  };

  const handleShortSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = shortInput.trim();
    if (!text) return;
    await submitPayload({ value: text }, 'Đã gửi đáp án lên màn chiếu!');
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setIsCompressingPhoto(true);
    setFeedback(null);
    try {
      const compressed = await compressStudentNotebookPhoto(file);
      setPhotoPreview(compressed);
    } catch (err: any) {
      showFeedback('err', err?.message || 'Không xử lý được ảnh.');
    } finally {
      setIsCompressingPhoto(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handlePhotoSend = async () => {
    if (!photoPreview) return;
    const ok = await submitPayload(
      { photoDataUrl: photoPreview, caption: photoCaption.trim() },
      'Đã gửi ảnh bài làm lên bảng của cô/thầy!'
    );
    if (ok) {
      setPhotoPreview(null);
      setPhotoCaption('');
    }
  };

  // Join screen
  if (!activeCode || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-6 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Lớp học tương tác trực tiếp
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">Tham gia lớp học</h1>
            <p className="text-sm text-blue-100 mt-1">
              Nhập mã lớp và tên của em để trả lời câu hỏi, khảo sát và gửi ảnh bài làm.
            </p>
          </div>

          <form onSubmit={handleJoin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Mã lớp học
              </label>
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) =>
                  setRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))
                }
                placeholder="VD: AB12CD"
                autoCapitalize="characters"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-center text-2xl font-black tracking-[0.22em] text-indigo-700 placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Họ và tên học sinh
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value.slice(0, 60))}
                placeholder="VD: Nguyễn Minh Anh"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-base font-semibold text-slate-800"
              />
            </div>

            {joinError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{joinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isJoining}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {isJoining ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang kết nối…
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Vào lớp ngay
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activity = room.activity;
  const tfKeys = activity.tfMode === 'single' ? ['single'] : ['a', 'b', 'c', 'd'];
  const correctParts = (activity.correctAnswer || '')
    .split(/[,;|]/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold',
                connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              )}
            >
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {room.code}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <Users className="w-3 h-3" />
              {room.participantCount}
            </span>
          </div>
          <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{studentName}</p>
        </div>

        <button
          type="button"
          onClick={handleLeave}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Đổi lớp
        </button>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-5 flex flex-col gap-4">
        {roomClosedReason && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 text-center space-y-3">
            <p className="text-base font-bold text-amber-900">Phiên học đã kết thúc</p>
            <p className="text-sm text-amber-700">
              Giáo viên đã đóng lớp học này. Cảm ơn em đã tham gia!
            </p>
            <button
              type="button"
              onClick={handleLeave}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-bold cursor-pointer"
            >
              Quay lại nhập mã mới
            </button>
          </div>
        )}

        {/* Activity Prompt Card */}
        {!roomClosedReason && activity.type !== 'idle' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                {activity.type === 'wordcloud' && 'Khảo sát đám mây từ'}
                {activity.type === 'mcq' && 'Trắc nghiệm A / B / C / D'}
                {activity.type === 'truefalse' && 'Đúng / Sai'}
                {activity.type === 'shortanswer' && 'Trả lời ngắn'}
                {activity.type === 'photo' && 'Chụp ảnh vở bài tập'}
              </span>
              {activity.slideLabel && (
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[160px]">
                  {activity.slideLabel}
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              {activity.prompt || 'Quan sát màn chiếu và gửi câu trả lời của em:'}
            </h2>
            {activity.locked && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                <Lock className="w-3.5 h-3.5" />
                Đã khóa nhận bài
              </div>
            )}
          </div>
        )}

        {/* Feedback Toast Banner */}
        {feedback && (
          <div
            className={cn(
              'rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm font-semibold border shadow-xs',
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            )}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* IDLE Waiting State */}
        {!roomClosedReason && activity.type === 'idle' && (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-xs my-auto">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Radio className="w-8 h-8 animate-pulse" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">{room.title}</h2>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              Đã kết nối thành công! Hãy chờ giáo viên mở câu hỏi, khảo sát hoặc yêu cầu chụp bài
              trên màn chiếu.
            </p>
          </div>
        )}

        {/* WORD CLOUD */}
        {!roomClosedReason && activity.type === 'wordcloud' && (
          <div className="space-y-4">
            <form onSubmit={handleWordSubmit} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
              <input
                type="text"
                disabled={activity.locked || isSubmitting || room.mySubmissions.length >= 5}
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value.slice(0, 60))}
                placeholder="Nhập 1 từ hoặc cụm từ ngắn…"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-base font-semibold disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={activity.locked || isSubmitting || !wordInput.trim() || room.mySubmissions.length >= 5}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                Gửi lên đám mây từ ({room.mySubmissions.length}/5)
              </button>
            </form>

            {room.mySubmissions.length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Em đã gửi:</p>
                <div className="flex flex-wrap gap-2">
                  {room.mySubmissions.map((s) => (
                    <span
                      key={s.id}
                      className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-sm font-bold border border-indigo-100"
                    >
                      {s.value}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {room.summary?.words && room.summary.words.length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Đám mây cả lớp ({room.submissionCount} ý kiến)
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 py-2">
                  {room.summary.words.slice(0, 20).map((w) => (
                    <span
                      key={w.text}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold"
                      style={{ fontSize: `${Math.min(24, 13 + w.count * 2)}px` }}
                    >
                      {w.text}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MCQ (A, B, C, D) */}
        {!roomClosedReason && activity.type === 'mcq' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {MCQ_OPTIONS.map((opt) => {
                const isSelected = selectedMcq.includes(opt);
                const isCorrect = activity.answerRevealed && correctParts.includes(opt);
                const count = room.summary?.counts?.[opt] ?? 0;
                const total = Math.max(1, room.summary?.total ?? 0);
                const pct = room.summary ? Math.round((count / total) * 100) : 0;

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={activity.locked || isSubmitting}
                    onClick={() => handleMcqTap(opt)}
                    className={cn(
                      'relative rounded-2xl border-2 h-28 flex flex-col items-center justify-center transition active:scale-[0.97] disabled:opacity-70 cursor-pointer overflow-hidden',
                      isSelected ? MCQ_STYLE[opt].active : MCQ_STYLE[opt].idle,
                      isCorrect && 'ring-4 ring-emerald-400'
                    )}
                  >
                    <span className="text-4xl font-black tracking-tight">{opt}</span>
                    {isSelected && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold opacity-95">
                        <Check className="w-3.5 h-3.5" /> Đã chọn
                      </span>
                    )}
                    {room.activity.resultsVisible && room.summary && (
                      <span className="absolute bottom-1.5 right-2 text-[11px] font-bold opacity-85">
                        {pct}% ({count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activity.allowMultiple && !activity.locked && (
              <button
                type="button"
                disabled={isSubmitting || selectedMcq.length === 0}
                onClick={handleMcqMultiSubmit}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Gửi các đáp án ({selectedMcq.join(', ') || 'chưa chọn'})
              </button>
            )}

            {activity.answerRevealed && activity.correctAnswer && (
              <div className="rounded-xl bg-emerald-600 text-white p-3.5 text-center font-bold">
                Đáp án đúng: {activity.correctAnswer}
              </div>
            )}
          </div>
        )}

        {/* TRUE / FALSE */}
        {!roomClosedReason && activity.type === 'truefalse' && (
          <div className="space-y-3">
            {tfKeys.map((key) => {
              const val = tfDraft[key];
              return (
                <div
                  key={key}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3 shadow-xs"
                >
                  <span className="text-base font-extrabold text-slate-800">
                    {key === 'single' ? 'Mệnh đề' : `Ý ${key})`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={activity.locked}
                      onClick={() => handleTfTap(key, true)}
                      className={cn(
                        'px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold transition cursor-pointer disabled:opacity-60',
                        val === true
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      )}
                    >
                      Đúng
                    </button>
                    <button
                      type="button"
                      disabled={activity.locked}
                      onClick={() => handleTfTap(key, false)}
                      className={cn(
                        'px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold transition cursor-pointer disabled:opacity-60',
                        val === false
                          ? 'bg-rose-600 border-rose-600 text-white shadow-md'
                          : 'bg-rose-50 border-rose-200 text-rose-700'
                      )}
                    >
                      Sai
                    </button>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              disabled={activity.locked || isSubmitting}
              onClick={handleTfSubmit}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Gửi kết quả Đúng / Sai
            </button>

            {activity.answerRevealed && activity.correctAnswer && (
              <div className="rounded-xl bg-emerald-600 text-white p-3.5 text-center font-bold">
                Đáp án chuẩn: {activity.correctAnswer}
              </div>
            )}
          </div>
        )}

        {/* SHORT ANSWER (TLN) */}
        {!roomClosedReason && activity.type === 'shortanswer' && (
          <div className="space-y-4">
            <form onSubmit={handleShortSubmit} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
              <input
                type="text"
                disabled={activity.locked || isSubmitting}
                value={shortInput}
                onChange={(e) => setShortInput(e.target.value.slice(0, 160))}
                placeholder="VD: 12,5 hoặc 3/4 hoặc x = 2…"
                className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-lg font-bold text-center disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={activity.locked || isSubmitting || !shortInput.trim()}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {room.mySubmissions.length > 0 ? 'Cập nhật đáp án' : 'Gửi đáp án'}
              </button>
            </form>

            {room.mySubmissions[0]?.value && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-center text-sm font-bold text-indigo-800">
                Đáp án em đã gửi: {room.mySubmissions[0].value}
              </div>
            )}

            {activity.answerRevealed && activity.correctAnswer && (
              <div className="rounded-xl bg-emerald-600 text-white p-3.5 text-center font-bold">
                Đáp án đúng: {activity.correctAnswer}
              </div>
            )}
          </div>
        )}

        {/* NOTEBOOK PHOTO UPLOAD */}
        {!roomClosedReason && activity.type === 'photo' && (
          <div className="space-y-4">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => handlePhotoFile(e.target.files?.[0])}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handlePhotoFile(e.target.files?.[0])}
            />

            {!photoPreview ? (
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  disabled={activity.locked || isCompressingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                  className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white py-6 px-4 flex flex-col items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {isCompressingPhoto ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    <Camera className="w-9 h-9" />
                  )}
                  <span className="text-base font-extrabold">
                    {isCompressingPhoto ? 'Đang nén ảnh cho nhanh…' : 'Mở camera chụp vở bài tập'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={activity.locked || isCompressingPhoto}
                  onClick={() => galleryInputRef.current?.click()}
                  className="rounded-2xl bg-white border-2 border-slate-200 hover:bg-slate-50 text-slate-700 py-3.5 px-4 flex items-center justify-center gap-2 font-bold disabled:opacity-50 cursor-pointer"
                >
                  <ImagePlus className="w-5 h-5 text-indigo-600" />
                  Hoặc chọn ảnh có sẵn từ thư viện
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm space-y-3">
                <div className="relative rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src={photoPreview}
                    alt="Xem trước ảnh bài làm"
                    className="w-full max-h-[50vh] object-contain mx-auto"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/75 text-white cursor-pointer"
                    title="Chụp lại"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value.slice(0, 140))}
                  placeholder="Ghi chú thêm (không bắt buộc, VD: Câu 3 cách 2)…"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm font-medium"
                />

                <button
                  type="button"
                  disabled={activity.locked || isSubmitting}
                  onClick={handlePhotoSend}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Gửi ảnh lên màn chiếu
                </button>
              </div>
            )}

            {room.mySubmissions.length > 0 && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center text-sm font-bold text-emerald-800">
                Em đã gửi {room.mySubmissions.length} ảnh bài làm lên bảng (tối đa 3 ảnh/câu).
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default StudentLiveView;

/**
 * Utilities for parsing Vietnamese / ISO exam submission timestamps,
 * filtering results strictly to the current month, and sorting by most recent first.
 */

export function parseFlexibleDateValue(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value <= 0) return null;
    const ms = value >= 1e12 ? value : value >= 1e9 ? value * 1000 : null;
    if (ms === null) return null;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const raw = String(value).trim();
  if (!raw) return null;

  // 1. Pure numeric epoch string
  if (/^\d{10,13}$/.test(raw)) {
    const num = Number(raw);
    const ms = raw.length >= 13 ? num : num * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // 2. Date-only ISO YYYY-MM-DD (parse in local time to prevent UTC day/month shift)
  const isoDateOnly = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]);
    const day = Number(isoDateOnly[3]);
    const d = new Date(year, month - 1, day, 0, 0, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // 3. Full ISO 8601 (YYYY-MM-DDTHH:mm:ss... or YYYY-MM-DD HH:mm:ss)
  if (/^\d{4}-\d{1,2}-\d{1,2}[T\s]\d{1,2}:\d{2}/.test(raw)) {
    const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
    const d = new Date(normalized);
    if (!Number.isNaN(d.getTime())) return d;
  }

  const applyMeridiem = (hour: number, meridiem?: string): number => {
    if (!meridiem) return hour;
    const m = meridiem.trim().toUpperCase();
    if ((m === 'PM' || m === 'CH') && hour < 12) return hour + 12;
    if ((m === 'AM' || m === 'SA') && hour === 12) return 0;
    return hour;
  };

  const buildSlashDate = (
    p1: number,
    p2: number,
    yearRaw: number,
    hour = 0,
    minute = 0,
    second = 0,
    meridiem?: string
  ): Date | null => {
    const year = yearRaw < 100 ? 2000 + yearRaw : yearRaw;
    let day = p1;
    let month = p2;
    // Vietnamese DD/MM/YYYY default; flip only if second part clearly exceeds 12 (MM/DD/YYYY)
    if (p1 <= 12 && p2 > 12) {
      month = p1;
      day = p2;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const h = applyMeridiem(hour, meridiem);
    const d = new Date(year, month - 1, day, h, minute, second, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  // 4. Time first, then date (standard Chrome vi-VN: "20:05:12 01/12/2026" or "8:05:12 CH, 1/12/2026")
  const timeFirstMatch = raw.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|SA|CH)?[\s,]+(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/i
  );
  if (timeFirstMatch) {
    const d = buildSlashDate(
      Number(timeFirstMatch[5]),
      Number(timeFirstMatch[6]),
      Number(timeFirstMatch[7]),
      Number(timeFirstMatch[1]),
      Number(timeFirstMatch[2]),
      timeFirstMatch[3] ? Number(timeFirstMatch[3]) : 0,
      timeFirstMatch[4]
    );
    if (d) return d;
  }

  // 5. Date first, optional time (e.g. "01/12/2026 20:05:12", "1/12/2026, 8:05:12 PM", "01/12/2026")
  const dateFirstMatch = raw.match(
    /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:[\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|SA|CH)?)?$/i
  );
  if (dateFirstMatch) {
    const d = buildSlashDate(
      Number(dateFirstMatch[1]),
      Number(dateFirstMatch[2]),
      Number(dateFirstMatch[3]),
      dateFirstMatch[4] ? Number(dateFirstMatch[4]) : 0,
      dateFirstMatch[5] ? Number(dateFirstMatch[5]) : 0,
      dateFirstMatch[6] ? Number(dateFirstMatch[6]) : 0,
      dateFirstMatch[7]
    );
    if (d) return d;
  }

  // 6. Standard JS Date fallback (RFC2822, GMT strings, etc.)
  const fallback = new Date(raw);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function parseSubmissionDate(item: any): Date | null {
  if (!item || typeof item !== 'object') return null;
  // Prefer unambiguous ISO submittedAt first, then formatted timestamp fields
  const candidates = [
    item.submittedAt,
    item.submitTime,
    item.timestamp,
    item.createdAt,
    item.date
  ];
  for (const val of candidates) {
    const parsed = parseFlexibleDateValue(val);
    if (parsed) return parsed;
  }
  return null;
}

export function getSubmissionTimestampMs(item: any): number {
  const parsed = parseSubmissionDate(item);
  return parsed ? parsed.getTime() : 0;
}

export function compareSubmissionsByLatest(a: any, b: any): number {
  return getSubmissionTimestampMs(b) - getSubmissionTimestampMs(a);
}

export function isSubmissionInCurrentMonth(item: any, referenceDate: Date = new Date()): boolean {
  const parsed = parseSubmissionDate(item);
  if (!parsed) return false;
  return (
    parsed.getFullYear() === referenceDate.getFullYear() &&
    parsed.getMonth() === referenceDate.getMonth()
  );
}

export function filterCurrentMonthAndSortLatest<T>(
  items: T[],
  referenceDate: Date = new Date()
): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items
    .filter((item) => isSubmissionInCurrentMonth(item, referenceDate))
    .sort(compareSubmissionsByLatest);
}

export function formatCurrentMonthLabel(referenceDate: Date = new Date()): string {
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const year = referenceDate.getFullYear();
  return `${month}/${year}`;
}

/**
 * Returns December 1st 00:00:00 of the current December (or the most recent December
 * if evaluated outside December). All exam results strictly before this cutoff are purged.
 */
export function getDecemberRetentionCutoff(referenceDate: Date = new Date()): Date {
  const year = referenceDate.getMonth() === 11
    ? referenceDate.getFullYear()
    : referenceDate.getFullYear() - 1;
  return new Date(year, 11, 1, 0, 0, 0, 0);
}

/**
 * Keeps ONLY exam submissions dated from December 1st onward (in December, this means strictly December).
 * Any submission from before December (or without a valid date) returns false and is purged.
 */
export function isSubmissionFromDecemberOnward(
  item: any,
  referenceDate: Date = new Date()
): boolean {
  const parsed = parseSubmissionDate(item);
  if (!parsed) return false;
  const cutoff = getDecemberRetentionCutoff(referenceDate);
  return parsed.getTime() >= cutoff.getTime();
}

export function filterDecemberResultsAndSortLatest<T>(
  items: T[],
  referenceDate: Date = new Date()
): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items
    .filter((item) => isSubmissionFromDecemberOnward(item, referenceDate))
    .sort(compareSubmissionsByLatest);
}


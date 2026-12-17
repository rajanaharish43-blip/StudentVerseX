/**
 * Timezone-safe date, time, and duration helpers for StudentVerse X.
 * Study planner calculations operate on calendar YYYY-MM-DD and HH:MM strings
 * to prevent UTC offset and DST bugs.
 */

/**
 * Parses "HH:MM" or "HH:MM:SS" into total minutes from midnight.
 */
export function timeStringToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return NaN;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return NaN;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return NaN;
  }
  return hours * 60 + minutes;
}

/**
 * Calculates positive duration in minutes between startTime ("HH:MM") and endTime ("HH:MM").
 * Returns 0 when invalid or when endTime <= startTime.
 */
export function calculateDurationMinutes(startTime, endTime) {
  const start = timeStringToMinutes(startTime);
  const end = timeStringToMinutes(endTime);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }
  return end - start;
}

export function formatDuration(minutes) {
  const mins = Math.max(0, Math.round(Number(minutes) || 0));
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

/**
 * Returns local calendar date string "YYYY-MM-DD" without UTC conversion drift.
 */
export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses "YYYY-MM-DD" safely into a local midnight Date.
 */
export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/**
 * Returns an array of 7 "YYYY-MM-DD" strings (Monday..Sunday) for the week containing dateStr.
 */
export function getWeekDates(dateStr = getLocalDateString()) {
  const base = parseLocalDate(dateStr) || new Date();
  const dayOfWeek = base.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return getLocalDateString(d);
  });
}

export function formatTime12h(timeStr) {
  const mins = timeStringToMinutes(timeStr);
  if (Number.isNaN(mins)) return timeStr || '';
  const h24 = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${m} ${period}`;
}

export function formatShortDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr || '';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatDateTime(isoStr) {
  if (!isoStr) return 'No due date';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateTimeLocalValue(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function isTaskOverdue(task, now = new Date()) {
  if (!task || task.status === 'completed' || !task.due_date) return false;
  const due = new Date(task.due_date);
  return !Number.isNaN(due.getTime()) && due.getTime() < now.getTime();
}

export function isTaskDueSoon(task, hours = 48, now = new Date()) {
  if (!task || task.status === 'completed' || !task.due_date) return false;
  const due = new Date(task.due_date);
  if (Number.isNaN(due.getTime())) return false;
  const diffMs = due.getTime() - now.getTime();
  return diffMs >= 0 && diffMs <= hours * 3600 * 1000;
}

import { describe, expect, it } from 'vitest';
import {
  calculateDurationMinutes,
  formatDuration,
  getWeekDates,
  isTaskDueSoon,
  isTaskOverdue,
} from '../utils/dateTime';

describe('Study Planner timezone-safe duration & week helpers', () => {
  it('calculates positive duration accurately from HH:MM strings', () => {
    expect(calculateDurationMinutes('09:00', '10:30')).toBe(90);
    expect(calculateDurationMinutes('22:15', '23:45')).toBe(90);
    expect(calculateDurationMinutes('08:00:00', '08:45:00')).toBe(45);
  });

  it('returns 0 when end time is before or equal to start time', () => {
    expect(calculateDurationMinutes('14:00', '14:00')).toBe(0);
    expect(calculateDurationMinutes('15:00', '14:30')).toBe(0);
    expect(calculateDurationMinutes('', '12:00')).toBe(0);
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(135)).toBe('2h 15m');
  });

  it('returns 7 consecutive dates Monday through Sunday', () => {
    const week = getWeekDates('2026-12-17'); // Thursday
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-12-14'); // Monday
    expect(week[6]).toBe('2026-12-20'); // Sunday
  });
});

describe('Task deadline helpers', () => {
  it('detects overdue incomplete tasks', () => {
    const now = new Date('2026-12-17T12:00:00Z');
    expect(
      isTaskOverdue({ status: 'pending', due_date: '2026-12-17T10:00:00Z' }, now)
    ).toBe(true);
    expect(
      isTaskOverdue({ status: 'completed', due_date: '2026-12-17T10:00:00Z' }, now)
    ).toBe(false);
  });

  it('detects tasks due soon within window', () => {
    const now = new Date('2026-12-17T12:00:00Z');
    expect(
      isTaskDueSoon({ status: 'pending', due_date: '2026-12-18T10:00:00Z' }, 24, now)
    ).toBe(true);
    expect(
      isTaskDueSoon({ status: 'pending', due_date: '2026-12-20T10:00:00Z' }, 24, now)
    ).toBe(false);
  });
});

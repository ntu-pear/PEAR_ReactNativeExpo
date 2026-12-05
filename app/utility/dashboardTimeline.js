import { centreDay } from 'app/utility/centreClock';

// Match ActivityCard's 180dp width and 1dp margin on each side.
export const DASHBOARD_CARD_PITCH = 182;
export const calendarDay = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
export const calendarDate = (day) => {
  const [year, month, date] = day.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, date, 12);
};
const displayMinutes = (value) => {
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};
export const dashboardTimeline = (activities, day, now = new Date()) => {
  if (day !== centreDay(now) || !activities.length) return null;
  const shifted = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const minute = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
  for (let index = 0; index < activities.length; index += 1) {
    const start = displayMinutes(activities[index].startTime);
    const end = displayMinutes(activities[index].endTime);
    if (end <= start) continue;
    if (minute >= start && minute < end) {
      return (index + (minute - start) / (end - start)) * DASHBOARD_CARD_PITCH;
    }
  }
  return null;
};
export const dashboardScrollOffset = (position, count, viewport) => {
  if (position == null || viewport <= 0) return 0;
  return Math.max(
    0,
    Math.min(position - viewport / 3, count * DASHBOARD_CARD_PITCH - viewport),
  );
};

// ---- Redesigned timeline helpers (time-scaled layout) ----
// Minute of day for an activity time, as displayed (device local time,
// consistent with ActivityCard / formatTimeHM24).
export const minuteOfDay = (value) => displayMinutes(value);

// Current minute of day on the centre clock (UTC+8).
export const centreMinuteOfDay = (now = new Date()) => {
  const shifted = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
};

// Back-to-back blocks of the same activity become one block. Medications of
// merged blocks are kept together.
export const mergeAdjacentActivities = (activities = []) => {
  const sorted = [...activities].sort(
    (a, b) => displayMinutes(a.startTime) - displayMinutes(b.startTime),
  );
  const merged = [];
  sorted.forEach((activity) => {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.activityTitle === activity.activityTitle &&
      displayMinutes(last.endTime) === displayMinutes(activity.startTime)
    ) {
      merged[merged.length - 1] = {
        ...last,
        endTime: activity.endTime,
        medications: [
          ...(last.medications || []),
          ...(activity.medications || []),
        ],
      };
    } else {
      merged.push({ ...activity });
    }
  });
  return merged;
};

// Whole-hour range [startMinute, endMinute] covering every activity in the
// given rows, with a sensible default when there is nothing scheduled.
export const timelineRange = (rows = [], fallback = [8 * 60, 18 * 60]) => {
  let min = Infinity;
  let max = -Infinity;
  rows.forEach((row) =>
    (row.activities || []).forEach((activity) => {
      const start = displayMinutes(activity.startTime);
      const end = displayMinutes(activity.endTime);
      if (end <= start) return;
      min = Math.min(min, start);
      max = Math.max(max, end);
    }),
  );
  if (!Number.isFinite(min)) return fallback;
  return [
    Math.floor(min / 60) * 60,
    Math.min(24 * 60, Math.ceil(max / 60) * 60),
  ];
};

// The timeline always spans at least the centre day, so staff can scroll to
// empty hours; activities outside it widen the range.
export const DAY_WINDOW = [8 * 60, 18 * 60];
export const withDayWindow = ([start, end], window = DAY_WINDOW) => [
  Math.min(start, window[0]),
  Math.max(end, window[1]),
];

// 'past' | 'current' | 'upcoming' relative to the centre clock.
export const activityStatus = (activity, day, now = new Date()) => {
  const today = centreDay(now);
  if (day < today) return 'past';
  if (day > today) return 'upcoming';
  const minute = centreMinuteOfDay(now);
  const start = displayMinutes(activity.startTime);
  const end = displayMinutes(activity.endTime);
  if (minute >= end) return 'past';
  if (minute >= start) return 'current';
  return 'upcoming';
};

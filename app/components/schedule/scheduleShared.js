import { formatTimeHM24 } from 'app/utility/miscFunctions';
import { centreDay } from 'app/utility/centreClock';
import {
  activityStatus,
  centreMinuteOfDay,
  minuteOfDay,
} from 'app/utility/dashboardTimeline';

export const timeRangeLabel = (activity) =>
  `${formatTimeHM24(activity.startTime)}–${formatTimeHM24(activity.endTime)}`;

export const hhmm = (minute) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(
    minute % 60,
  ).padStart(2, '0')}`;

// Secondary line for a block: "In progress", "in 59 min" (today) etc.
export const statusLabel = (activity, day, now) => {
  const status = activityStatus(activity, day, now);
  if (status === 'current') return 'In progress';
  // "in N min" only for today and within the next 2 hours.
  if (status === 'upcoming' && day === centreDay(now)) {
    const diff = minuteOfDay(activity.startTime) - centreMinuteOfDay(now);
    if (diff > 0 && diff <= 120) return `in ${diff} min`;
  }
  return null;
};

export const displayName = (row) =>
  row.patientPreferredName ||
  (row.patientFullName || '').trim() ||
  row.patientName ||
  '';

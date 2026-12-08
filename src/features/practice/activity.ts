import type { SessionRecord } from './model';

function shiftDay(day: Date, offset: number) {
  const shifted = new Date(day);
  shifted.setDate(shifted.getDate() + offset);
  return shifted;
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function getPracticeActivity(records: readonly Pick<SessionRecord, 'date' | 'status'>[], today: Date) {
  const monday = shiftDay(today, -((today.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const tomorrow = shiftDay(today, 1);
  tomorrow.setHours(0, 0, 0, 0);

  const practiced = new Set<string>();
  let sessionsThisWeek = 0;

  for (const record of records) {
    if (record.status !== 'complete') continue;
    const day = new Date(record.date);
    if (!Number.isFinite(day.getTime()) || day >= tomorrow) continue;
    practiced.add(dayKey(day));
    if (day >= monday) sessionsThisWeek += 1;
  }

  const todayKey = dayKey(today);
  // Today is open until midnight, so an unbroken run can still end yesterday.
  let cursor = practiced.has(todayKey) ? today : shiftDay(today, -1);
  let streak = 0;
  while (practiced.has(dayKey(cursor))) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }

  const week = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDay(monday, index);
    const key = dayKey(date);
    return { date, key, practiced: practiced.has(key), today: key === todayKey };
  });

  return { week, streak, sessionsThisWeek };
}

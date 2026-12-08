import test from 'node:test';
import assert from 'node:assert/strict';
import { getPracticeActivity } from '../src/features/practice/activity.ts';

const date = (day, hour = 12) => new Date(2026, 11, day, hour);
const record = (day, status = 'complete') => ({ date: date(day).toISOString(), status });

test('marks recorded days once while the weekly goal counts every completed session', () => {
  const result = getPracticeActivity([record(6), record(7), record(7), record(8), record(9, 'stopped')], date(9));
  assert.equal(result.streak, 4);
  assert.equal(result.sessionsThisWeek, 3);
  assert.deepEqual(result.week.map(({ practiced }) => practiced), [true, true, true, false, false, false, false]);
  assert.deepEqual(result.week.map(({ today }) => today), [false, false, true, false, false, false, false]);
});

test('resets after a full local day without a completed session and starts again at one', () => {
  const records = [record(7, 'stopped')];
  assert.equal(getPracticeActivity(records, date(8, 23)).streak, 1);
  const afterMidnight = getPracticeActivity(records, date(9, 0));
  assert.equal(afterMidnight.streak, 0);
  assert.equal(afterMidnight.week[0].practiced, true);
  assert.equal(getPracticeActivity([...records, record(9)], date(9)).streak, 1);
});

test('rolls the calendar week on Monday without breaking a consecutive streak', () => {
  const records = [record(5), record(6), record(7)];
  const result = getPracticeActivity(records, date(7));
  assert.equal(result.week[0].date.getDay(), 1);
  assert.equal(result.week[6].date.getDay(), 0);
  assert.equal(result.streak, 3);
  assert.equal(result.sessionsThisWeek, 1);
});

test('uses local calendar dates and ignores invalid and future-day records', () => {
  const recordNearMidnight = { date: date(7, 0).toISOString(), status: 'complete' };
  const result = getPracticeActivity([recordNearMidnight, record(8), { date: 'invalid', status: 'complete' }], date(7));
  assert.equal(result.streak, 1);
  assert.equal(result.sessionsThisWeek, 1);
  assert.equal(result.week[0].practiced, true);
  assert.equal(result.week[1].practiced, false);
});

test('December 7 and 8 practice records count when a session stopped early', () => {
  const today = date(8);
  for (const statuses of [['stopped', 'complete'], ['stopped', 'stopped']]) {
    const result = getPracticeActivity([record(7, statuses[0]), record(8, statuses[1])], today);
    assert.deepEqual(result.week.slice(0, 2).map(({ practiced }) => practiced), [true, true]);
    assert.equal(result.streak, 2);
    assert.equal(result.sessionsThisWeek, statuses.filter((status) => status === 'complete').length);
  }
});

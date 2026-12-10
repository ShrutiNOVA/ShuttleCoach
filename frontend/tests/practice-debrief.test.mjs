import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, clockReducer, toRecord } from '../src/features/practice/clock.ts';
import { initialPlan } from '../src/features/practice/model.ts';
import { countShots, countZones, coverageObservation, nextSession, percent, recordedTiming } from '../src/features/practice/debrief/insights.ts';

const plan = { ...initialPlan, reps: 2, ready: 3, active: 5, rest: 3 };
const cues = [{ player: 1, opponent: 2, shot: 'Clear' }, { player: 6, opponent: 1, shot: 'Smash' }];
const start = (sessionPlan = plan) => clockReducer(null, {
  type: 'start', plan: sessionPlan, cues, now: 0, date: '2026-12-09T12:00:00.000Z', id: 'one',
});
const issue = (state) => clockReducer(state, { type: 'issueCue', id: state.id, rep: state.rep });

test('records issued cues once, including a partial repetition, and excludes unused cues', () => {
  const active = issue(advance(start(), 3000));
  assert.equal(issue(active), active);
  const paused = clockReducer(active, { type: 'pause', now: 4900 });
  const record = toRecord(paused);
  assert.deepEqual(record.issuedCues, [{ ...cues[0], rep: 1 }]);
  assert.equal(record.timedReps, 0);
  assert.deepEqual(record.timing, { ready: 3, active: 1, recovery: 0 });
  assert.equal(record.seconds, 4);
});

test('skipped phase and stale cue notices cannot become issued instructions', () => {
  const second = advance(start(), 11100);
  assert.equal(second.rep, 2);
  assert.equal(clockReducer(second, { type: 'issueCue', id: second.id, rep: 1 }), second);
  assert.equal(clockReducer(second, { type: 'issueCue', id: 'stale', rep: 2 }), second);
  assert.deepEqual(toRecord(advance(issue(second), 16000)).issuedCues, [{ ...cues[1], rep: 2 }]);
});

test('timing reconciles after a partial recovery and excludes pauses from completed time', () => {
  const active = issue(advance(start(), 3000));
  const paused = clockReducer(active, { type: 'pause', now: 4800 });
  const resumed = clockReducer(paused, { type: 'resume', now: 14800 });
  const recovery = advance(resumed, 19800);
  assert.deepEqual(toRecord(recovery).timing, { ready: 3, active: 5, recovery: 1 });
  const finished = toRecord(advance(resumed, 26000));
  assert.deepEqual(recordedTiming(finished), { ready: 3, active: 10, recovery: 3 });
  assert.equal(finished.seconds, 16);
});

test('one repetition yields no recovery and older records retain missing timing', () => {
  const finished = toRecord(advance(issue(advance(start({ ...plan, reps: 1 }), 3000)), 8000));
  assert.equal(finished.timedReps, 1);
  assert.deepEqual(finished.timing, { ready: 3, active: 5, recovery: 0 });
  assert.equal(recordedTiming({ ...finished, timing: undefined }), undefined);
  assert.equal(recordedTiming({ ...finished, seconds: 10 }), undefined);
});

test('coverage and shot percentages only use recorded cues and handle a zero denominator', () => {
  const issued = [{ ...cues[0], rep: 1 }, { ...cues[1], rep: 2 }, { ...cues[0], rep: 3 }];
  assert.deepEqual(countShots(issued), [['Clear', 2], ['Smash', 1]]);
  const player = countZones(issued, 'player');
  const opponent = countZones(issued, 'opponent');
  assert.deepEqual(player.map(({ count }) => count), [2, 0, 0, 0, 0, 1]);
  assert.deepEqual(opponent.map(({ count }) => count), [1, 2, 0, 0, 0, 0]);
  assert.match(coverageObservation(player, 'player'), /2 of the 6 movement zones/);
  assert.equal(percent(player[0].count, issued.length), 66.7);
  assert.equal(percent(0, 0), 0);
});

test('pace recommendations suggest supported steps without changing the plan', () => {
  const saved = { ...plan, active: 12, reps: 38 };
  assert.match(nextSession(saved, 'easy'), /40 reps/);
  assert.match(nextSession(saved, 'fast'), /15 seconds per repetition/);
  assert.match(nextSession(saved, 'right'), /Repeat/);
  assert.equal(saved.reps, 38);
});

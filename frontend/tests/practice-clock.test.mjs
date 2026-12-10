import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, clockReducer, toRecord } from '../src/features/practice/clock.ts';
import { availableShots, duration, initialPlan, makeCues } from '../src/features/practice/model.ts';

const plan = { ...initialPlan, reps: 4, ready: 3, active: 5, rest: 3 };
const start = () => clockReducer(null, {
  type: 'start', now: 0, plan, cues: makeCues(plan), id: 'session',
  date: '2026-12-07T12:00:00.000Z',
});

test('phase progression includes countdown and exactly three recoveries for four repetitions', () => {
  let state = start();
  const phases = [state.phase];
  for (const now of [3000, 8000, 11000, 16000, 19000, 24000, 27000, 32000]) {
    state = advance(state, now);
    phases.push(state.phase);
  }
  assert.deepEqual(phases, ['ready', 'active', 'recovery', 'active', 'recovery', 'active', 'recovery', 'active', 'complete']);
  assert.equal(toRecord(state).seconds, duration(plan));
  assert.equal(toRecord(state).timedReps, 4);
});

test('pause and resume preserve a fractional second and exclude the pause from elapsed time', () => {
  const active = advance(start(), 3000);
  const paused = clockReducer(active, { type: 'pause', now: 3125 });
  assert.equal(paused.remainingMs, 4875);
  assert.deepEqual(clockReducer(paused, { type: 'tick', now: 12000 }), paused);
  const resumed = clockReducer(paused, { type: 'resume', now: 15000 });
  assert.equal(resumed.deadline, 19875);
  assert.equal(advance(resumed, 19874).phase, 'active');
  assert.equal(advance(resumed, 19875).phase, 'recovery');
  assert.equal(toRecord(advance(resumed, 19875)).seconds, 8);
});

test('delayed ticks preserve scheduled deadlines', () => {
  const state = advance(start(), 19500);
  assert.equal(state.rep, 3);
  assert.equal(state.phase, 'active');
  assert.equal(state.deadline, 24000);
  assert.equal(state.remainingMs, 4500);
});

test('a stopped session counts only full active intervals', () => {
  const stopped = toRecord(clockReducer(start(), { type: 'pause', now: 12100 }));
  assert.equal(stopped.status, 'stopped');
  assert.equal(stopped.timedReps, 1);
  assert.equal(stopped.seconds, 12);
});

test('local Drive cues use only selected centre destinations and retain opponent IDs', () => {
  assert(!availableShots([1, 2, 5, 6]).some(({ id }) => id === 'Drive'));
  const cues = makeCues({ ...plan, players: [1, 3, 4], opponents: [6, 2], shots: ['Drive'] });
  assert(cues.every(({ player, shot }) => [3, 4].includes(player) && shot === 'Drive'));
  assert.deepEqual(cues.map(({ opponent }) => opponent), [6, 2, 6, 2]);
});

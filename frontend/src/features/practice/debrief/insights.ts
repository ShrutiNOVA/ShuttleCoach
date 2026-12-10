import type { IssuedCue, PaceFeedback, PracticePlan, SessionRecord } from '../model';

type Side = 'player' | 'opponent';

export function percent(count: number, total: number) {
  return total > 0 ? Math.min(100, Math.max(0, Math.round(count / total * 1000) / 10)) : 0;
}

export function recordedTiming(record: SessionRecord) {
  const time = record.timing;
  if (!time) return undefined;
  const values = [time.ready, time.active, time.recovery];
  return values.every((value) => Number.isInteger(value) && value >= 0)
    && values.reduce((sum, value) => sum + value, 0) === record.seconds ? time : undefined;
}

export function countShots(cues: readonly IssuedCue[]) {
  const counts = new Map<IssuedCue['shot'], number>();
  for (const { shot } of cues) counts.set(shot, (counts.get(shot) ?? 0) + 1);
  return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
}

export function countZones(cues: readonly IssuedCue[], side: Side) {
  return Array.from({ length: 6 }, (_, index) => {
    const id = index + 1;
    const matching = cues.filter((cue) => cue[side] === id);
    return { id, count: matching.length, shots: countShots(matching) };
  });
}

export function coverageObservation(counts: ReturnType<typeof countZones>, side: Side) {
  const covered = counts.filter(({ count }) => count > 0).length;
  const label = side === 'player' ? 'movement zones' : 'opponent targets';
  return covered === 0 ? 'No court cues were recorded.'
    : `The app gave cues for ${covered} of the 6 ${label}.`;
}

export function nextSession(plan: PracticePlan, pace: PaceFeedback) {
  if (pace === 'easy') {
    if (plan.reps < 40) return `Try ${Math.min(40, plan.reps + 2)} reps with the same timing.`;
    if (plan.players.length < 6) return 'Keep your timing and add one movement zone you can reach comfortably.';
    return 'Repeat this setup and focus on resetting to base after each cue.';
  }
  if (pace === 'fast') {
    const active = [5, 8, 10, 12, 15].find((seconds) => seconds > plan.active);
    if (active) return `Give yourself ${active} seconds per repetition so there’s more time to move and reset.`;
    const rest = [3, 4, 6, 8].find((seconds) => seconds > plan.rest);
    if (rest) return `Try ${rest} seconds of recovery between repetitions.`;
    if (plan.players.length > 1) return 'Choose fewer movement zones and keep the timing you used today.';
    return 'Keep the same pace and try a shorter session.';
  }
  return 'Repeat these settings to build a familiar rhythm before changing the drill.';
}

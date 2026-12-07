export const levels = [
  { id: 'L0', name: 'Easy', detail: 'One side-to-side pattern', zones: [1, 2] },
  { id: 'L1', name: 'Medium', detail: 'Front and back corners', zones: [1, 2, 5, 6] },
  { id: 'L2', name: 'Hard', detail: 'All six movement zones', zones: [1, 2, 3, 4, 5, 6] },
] as const;

export type Difficulty = (typeof levels)[number]['id'];

export const destinations = [
  { id: 1, label: 'Front left' }, { id: 2, label: 'Front right' },
  { id: 3, label: 'Centre left' }, { id: 4, label: 'Centre right' },
  { id: 5, label: 'Back left' }, { id: 6, label: 'Back right' },
] as const;

export const targets = [
  { id: 1, label: 'Far back left' }, { id: 2, label: 'Far back right' },
  { id: 3, label: 'Mid left' }, { id: 4, label: 'Mid right' },
  { id: 5, label: 'Net left' }, { id: 6, label: 'Net right' },
] as const;

export const shots = [
  { id: 'Clear', text: 'High and deep', path: 'M3 19Q12 -2 21 19' },
  { id: 'Drop Shot', text: 'Soft touch over the net', path: 'M3 19Q16 1 21 17' },
  { id: 'Smash', text: 'Fast, downward attack', path: 'M3 5 21 19' },
  { id: 'Net Shot', text: 'Short control near the tape', path: 'M3 18Q12 7 21 18' },
  { id: 'Drive', text: 'Fast, flat trajectory', path: 'M3 13 21 11' },
] as const;

export type Shot = (typeof shots)[number]['id'];

export type PracticePlan = {
  level: Difficulty;
  players: number[];
  opponents: number[];
  shots: Shot[];
  reps: number;
  active: number;
  rest: number;
  ready: number;
};

export const initialPlan: PracticePlan = {
  level: 'L1', players: [1, 2, 5, 6], opponents: [1, 2],
  shots: ['Clear', 'Drop Shot', 'Smash'], reps: 12, active: 8, rest: 4, ready: 5,
};

export type DrillCue = { player: number; opponent: number; shot: Shot };
export type SessionRecord = {
  id: string;
  date: string;
  plan: PracticePlan;
  timedReps: number;
  seconds: number;
  status: 'complete' | 'stopped';
};

export function levelInfo(level: Difficulty) {
  return levels.find((option) => option.id === level) ?? levels[1];
}

export function availableShots(players: number[]) {
  return shots.filter((shot) => shot.id !== 'Drive' || players.some((id) => id === 3 || id === 4));
}

export function movementName(id: number) {
  return destinations.find((zone) => zone.id === id)?.label ?? 'Centre base';
}

export function targetName(id: number) {
  return targets.find((zone) => zone.id === id)?.label ?? '';
}

export function duration(plan: PracticePlan) {
  return plan.ready + plan.reps * plan.active + (plan.reps - 1) * plan.rest;
}

export function clockText(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function makeCues(plan: PracticePlan): DrillCue[] {
  const randomItem = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
  const pool = plan.shots.flatMap((shot) => {
    const players = shot === 'Drive' ? plan.players.filter((id) => id === 3 || id === 4) : plan.players;
    return players.map((player) => ({ player, shot }));
  });
  if (!pool.length || !plan.opponents.length) return [];

  return Array.from({ length: plan.reps }, (_, index) => ({
    ...(index === 0 ? pool[0] : randomItem(pool)),
    opponent: plan.opponents[index % plan.opponents.length],
  }));
}

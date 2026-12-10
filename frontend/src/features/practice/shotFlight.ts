import { project, zoneLocation } from '@/components/journal/courtProjection';
import type { DrillCue, Shot } from './model';

const trajectories = {
  Clear: { release: 16, net: 21, rise: 11, carry: 11, fall: 0.9, duration: 2450 },
  'Drop Shot': { release: 17, net: 12.5, rise: 2.5, carry: 0, fall: 2.4, duration: 1950 },
  Smash: { release: 25, net: 11.5, rise: 0, carry: 0, fall: 1.2, duration: 1450 },
  'Net Shot': { release: 7, net: 11, rise: 1.5, carry: 0.7, fall: 2.1, duration: 1850 },
  Drive: { release: 12.5, net: 11.5, rise: 0, carry: 0, fall: 0.45, duration: 1550 },
} satisfies Record<Shot, { release: number; net: number; rise: number; carry: number; fall: number; duration: number }>;

export function shotFlight(cue: DrillCue, coach: boolean) {
  const start = zoneLocation(cue.player, 'player', coach);
  const target = zoneLocation(cue.opponent, 'opponent', coach);
  const profile = trajectories[cue.shot];
  const netCrossing = (0.5 - start.depth) / (target.depth - start.depth);

  const steps = Array.from({ length: 25 }, (_, index) => index / 24);
  // Include the exact net crossing so every guide clears the raised tape.
  if (!steps.includes(netCrossing)) steps.splice(steps.findIndex((time) => time >= netCrossing), 0, netCrossing);
  const points = steps.map((time) => {
    const beforeNet = time <= netCrossing;
    const u = beforeNet ? time / netCrossing : (time - netCrossing) / (1 - netCrossing);
    const height = beforeNet
      ? profile.release * (1 - u) + profile.net * u + 4 * profile.rise * u * (1 - u)
      : profile.net * (1 - u) ** profile.fall + 4 * profile.carry * u * (1 - u);

    return project(start.x + (target.x - start.x) * time, start.depth + (target.depth - start.depth) * time, height);
  });

  return { steps, points, duration: profile.duration };
}

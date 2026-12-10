export type Side = 'player' | 'opponent';
export type Point = { x: number; y: number };

const rows = { opponent: [0.09, 0.29, 0.46], player: [0.62, 0.78, 0.93] };

export function project(x: number, depth: number, height = 0): Point {
  const perspective = depth / (1.4 - 0.4 * depth);
  const halfWidth = 28 + 17 * perspective;
  return { x: 50 + x * halfWidth, y: 7 + 84 * perspective - height * (0.67 + 0.33 * perspective) };
}

export function pointString(points: Point[]) {
  return points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

export function zoneLocation(id: number, side: Side, coach: boolean) {
  const column = id % 2 ? -0.49 : 0.49;
  const row = Math.floor((id - 1) / 2);
  const opposite = side === 'player' ? 'opponent' : 'player';
  return { x: coach ? -column : column, depth: coach ? rows[opposite][2 - row] : rows[side][row] };
}

export function zonePoint(id: number, side: Side, coach: boolean) {
  const { x, depth } = zoneLocation(id, side, coach);
  return project(x, depth);
}

export function at(point: Point) {
  return { left: `${point.x}%` as const, top: `${point.y}%` as const };
}

export function baseLocation(coach: boolean) {
  return { x: 0, depth: coach ? 0.29 : 0.78 };
}

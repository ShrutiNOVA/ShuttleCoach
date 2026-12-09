import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, Line, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { destinations, targets } from '@/features/practice/model';
import { Copy, Tap } from './Primitives';
import { colors, layout } from './tokens';

type Side = 'player' | 'opponent';
type Point = { x: number; y: number };
type Props = {
  side: Side;
  selected: readonly number[];
  onSelect: (id: number) => void;
  coach: boolean;
  contrast: boolean;
  reduced: boolean;
};

const rows = { opponent: [0.09, 0.29, 0.46], player: [0.62, 0.78, 0.93] };
const singlesEdge = 0.83;

function project(x: number, depth: number, height = 0): Point {
  const perspective = depth / (1.4 - 0.4 * depth);
  const halfWidth = 28 + 17 * perspective;
  return { x: 50 + x * halfWidth, y: 7 + 84 * perspective - height * (0.67 + 0.33 * perspective) };
}

function pointString(points: Point[]) {
  return points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

function zoneLocation(id: number, side: Side, coach: boolean) {
  const column = id % 2 ? -0.49 : 0.49;
  const row = Math.floor((id - 1) / 2);
  const opposite = side === 'player' ? 'opponent' : 'player';
  return { x: coach ? -column : column, depth: coach ? rows[opposite][2 - row] : rows[side][row] };
}

function zonePoint(id: number, side: Side, coach: boolean) {
  const { x, depth } = zoneLocation(id, side, coach);
  return project(x, depth);
}

function at(point: Point) {
  return { left: `${point.x}%` as const, top: `${point.y}%` as const };
}

function CourtLine({ a, b, stroke, strokeWidth = 0.34, opacity = 1 }: {
  a: Point; b: Point; stroke: string; strokeWidth?: number; opacity?: number;
}) {
  return <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />;
}

function CourtMarker({ id, label, code, point, checked, band, reduced, onSelect }: {
  id: number; label: string; code: string; point: Point; checked: boolean;
  band: string; reduced: boolean; onSelect: (id: number) => void;
}) {
  const [bounce] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduced) bounce.setValue(1);
    return () => bounce.stopAnimation();
  }, [bounce, reduced]);

  const press = () => {
    onSelect(id);
    if (reduced) return;
    bounce.stopAnimation();
    bounce.setValue(0.88);
    Animated.spring(bounce, {
      toValue: 1, speed: 28, bounciness: 10, useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    }).start();
  };

  return (
    <Tap accessibilityLabel={`${label}, ${code}`} selected={checked} onPress={press} style={[styles.hit, at(point)]}>
      <Animated.View style={[styles.pad, checked && { backgroundColor: band, borderColor: band },
        reduced ? undefined : { transform: [{ scale: bounce }] }]}>
        <Copy variant="button" color={checked ? colors.ink : colors.paper} style={styles.padCode}>{code}{checked ? ' ✓' : ''}</Copy>
      </Animated.View>
    </Tap>
  );
}

export function SelectionCourt({ side, selected, onSelect, coach, contrast, reduced }: Props) {
  const [lastZone, setLastZone] = useState<number | undefined>();
  const choices = side === 'player' ? destinations : targets;
  const band = side === 'player' ? colors.accent : colors.target;
  const lines = contrast ? colors.paper : colors.courtLine;
  const base = project(0, coach ? 0.29 : 0.78);
  const highlighted = lastZone !== undefined && selected.includes(lastZone) ? lastZone : selected[0];
  const end = highlighted === undefined ? undefined : zonePoint(highlighted, side, coach);
  const tl = project(-1, 0), tr = project(1, 0), bl = project(-1, 1), br = project(1, 1);
  const nl = project(-1, 0.5), nr = project(1, 0.5);
  const netLeft = project(-1.04, 0.5, 10), netRight = project(1.04, 0.5, 10);
  const farSide = (side === 'opponent') !== coach;
  const select = (id: number) => {
    setLastZone(id);
    onSelect(id);
  };

  return (
    <View style={styles.scene}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.courtFar} />
              <Stop offset="1" stopColor={colors.court} />
            </LinearGradient>
            <LinearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.brand} />
              <Stop offset="1" stopColor={colors.live} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="50" cy="95" rx="47" ry="4" fill={colors.ink} opacity={0.6} />
          <Polygon points={pointString([bl, br, { x: br.x - 1.5, y: 96 }, { x: bl.x + 1.5, y: 96 }])} fill="url(#edge)" />
          <Polygon points={pointString([tl, tr, br, bl])} fill="url(#floor)" />
          <Polygon points={pointString(farSide ? [tl, tr, nr, nl] : [nl, nr, br, bl])} fill={band} opacity={0.10} />
          {choices.filter(({ id }) => selected.includes(id)).map(({ id }) => {
            const { x, depth } = zoneLocation(id, side, coach);
            return <Polygon key={id} points={pointString([
              project(x - 0.29, depth - 0.052), project(x + 0.29, depth - 0.052),
              project(x + 0.29, depth + 0.052), project(x - 0.29, depth + 0.052),
            ])} fill={band} opacity={id === highlighted ? 0.44 : 0.22} />;
          })}
          <Polygon points={pointString([tl, tr, br, bl])} fill="none" stroke={lines} strokeWidth={0.48} />
          {[-singlesEdge, singlesEdge].map((x) => <CourtLine key={x} a={project(x, 0)} b={project(x, 1)} stroke={lines} />)}
          {[0.09, 0.35, 0.65, 0.91].map((d) => <CourtLine key={d} a={project(-1, d)} b={project(1, d)} stroke={lines} />)}
          <CourtLine a={project(0, 0)} b={project(0, 0.35)} stroke={lines} />
          <CourtLine a={project(0, 0.65)} b={project(0, 1)} stroke={lines} />
          <Polygon points={pointString([netLeft, netRight, nr, nl])} fill={colors.live} opacity={0.42} />
          {Array.from({ length: 15 }, (_, i) => {
            const x = -1 + i / 7;
            return <CourtLine key={x} a={project(x, 0.5, 10)} b={project(x, 0.5)} stroke={lines} opacity={0.28} strokeWidth={0.22} />;
          })}
          {[2.5, 5, 7.5].map((h) => <CourtLine key={h} a={project(-1, 0.5, h)} b={project(1, 0.5, h)} stroke={lines} opacity={0.28} strokeWidth={0.22} />)}
          <CourtLine a={netLeft} b={netRight} stroke={colors.paper} strokeWidth={0.85} />
          <CourtLine a={netLeft} b={project(-1.04, 0.5)} stroke={colors.paper} strokeWidth={0.72} />
          <CourtLine a={netRight} b={project(1.04, 0.5)} stroke={colors.paper} strokeWidth={0.72} />
          {end && <Path d={side === 'player' ? `M${base.x},${base.y} L${end.x},${end.y}`
            : `M${base.x},${base.y} Q${end.x},${end.y - 13} ${end.x},${end.y}`}
            fill="none" stroke={band} strokeWidth={0.66} opacity={0.86} strokeDasharray="1.4 1.2" />}
        </Svg>
      </View>
      <View style={[styles.base, at(base)]} pointerEvents="none" accessible accessibilityLabel="Centre base, position zero">
        <Copy variant="label" color={colors.paper}>0</Copy>
      </View>
      {choices.map(({ id, label }) => (
        <CourtMarker key={id} id={id} label={label} code={side === 'player' ? String(id) : `T${id}`}
          checked={selected.includes(id)} point={zonePoint(id, side, coach)} band={band} reduced={reduced} onSelect={select} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { height: 390, position: 'relative', borderRadius: 20, backgroundColor: colors.live, overflow: 'hidden' },
  hit: { position: 'absolute', width: 58, height: layout.touch, transform: [{ translateX: -29 }, { translateY: -layout.touch / 2 }], borderRadius: 14, alignItems: 'center' },
  pad: { minWidth: 43, height: 38, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine, boxShadow: '0px 4px 0px rgba(5, 31, 36, 0.75)' },
  padCode: { fontSize: 13 },
  base: { position: 'absolute', width: 27, height: 27, transform: [{ translateX: -13.5 }, { translateY: -13.5 }], alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine },
});

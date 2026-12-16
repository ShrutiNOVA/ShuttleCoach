import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { destinations, targets } from '@/features/practice/model';
import { useColors, createThemeStyles } from './tokens';
import { Copy, Tap } from './Primitives';

type Props = {
  mode?: 'player' | 'opponent';
  selected?: number[];
  allowed?: readonly number[];
  onSelect?: (id: number) => void;
  player?: number;
  opponent?: number;
  coach?: boolean;
  contrast?: boolean;
  compact?: boolean;
  routes?: boolean;
};

const all = [1, 2, 3, 4, 5, 6];
const rows = { player: [63, 76, 89], opponent: [11, 24, 37] };
const base = { x: 50, y: 75 };

function coordinates(id: number, side: 'player' | 'opponent', coach: boolean) {
  const y = rows[side][Math.floor((id - 1) / 2)];
  const x = id % 2 ? 31 : 69;
  return { x: coach ? 100 - x : x, y: coach ? 100 - y : y };
}

export function Court({ mode = 'player', selected = [], allowed = all, onSelect, player, opponent,
  coach = false, contrast = false, compact = false, routes = false }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const marker = coach ? { x: 50, y: 25 } : base;
  const playerPoint = player ? coordinates(player, 'player', coach) : undefined;
  const targetPoint = opponent ? coordinates(opponent, 'opponent', coach) : undefined;
  const lines = contrast ? colors.onDark : colors.courtLine;

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Polygon points="18,4 82,4 96,95 4,95" fill={colors.court} />
          <Polygon points="18,4 82,4 89,49 11,49" fill={colors.courtFar} />
          <Path d="M18 4H82L96 95H4ZM25 4 13 95M75 4 87 95M16 16H84M13 37H87M9 63H91M6 84H94M50 4V37M50 63V95"
            fill="none" stroke={lines} strokeWidth={0.33} />
          <Path d="M9 48H91v4H9z" fill={colors.live} opacity={0.4} />
          <Line x1="7" y1="49.5" x2="93" y2="49.5" stroke={colors.onDark} strokeWidth=".7" />
          <Circle cx="7" cy="49.5" r="0.95" fill={colors.onDark} />
          <Circle cx="93" cy="49.5" r="0.95" fill={colors.onDark} />
          {routes && [1, 2, 3, 4, 5, 6].map((id) => {
            const point = coordinates(id, 'player', coach);
            return <Line key={id} x1={marker.x} y1={marker.y} x2={point.x} y2={point.y} stroke={colors.accent} strokeWidth=".46" opacity={0.7} strokeDasharray="1.2 1.3" />;
          })}
          {playerPoint && <Line x1={marker.x} y1={marker.y} x2={playerPoint.x} y2={playerPoint.y} stroke={colors.accent} strokeWidth=".65" strokeDasharray="1.4 1.1" />}
          {playerPoint && targetPoint && <Line x1={playerPoint.x} y1={playerPoint.y} x2={targetPoint.x} y2={targetPoint.y} stroke={colors.target} strokeWidth=".45" strokeDasharray="1 1.3" />}
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.net, { top: '50%' }]}>
        <Copy variant="label" color={colors.onDark} style={styles.smallText}>NET</Copy>
      </View>
      <View pointerEvents="none" style={[styles.base, { left: `${marker.x}%`, top: `${marker.y}%` }, player === 0 && styles.baseCurrent]}
        accessibilityLabel="Centre base, position zero">
        <Copy variant="label" color={player === 0 ? colors.onAccent : colors.onDark}>0</Copy>
      </View>
      {onSelect ? (mode === 'player' ? destinations : targets).map(({ id, label }) => {
        const { x, y } = coordinates(id, mode, coach);
        const checked = selected.includes(id);
        const disabled = !allowed.includes(id);
        const name = mode === 'opponent' ? `T${id}` : String(id);
        return (
          <Tap key={id} accessibilityLabel={`${label}, ${name}`} selected={checked} disabled={disabled}
            onPress={() => onSelect(id)} style={[
              styles.marker, { left: `${x}%`, top: `${y}%` },
              checked && (mode === 'player' ? styles.player : styles.target),
            ]}>
            <Copy variant="button" color={checked ? colors.onAccent : colors.onDark}>{name}{checked ? ' ✓' : ''}</Copy>
          </Tap>
        );
      }) : (
        <>
          {playerPoint && <View style={[styles.liveMarker, styles.player, { left: `${playerPoint.x}%`, top: `${playerPoint.y}%` }]}><Copy variant="label">{player}</Copy></View>}
          {targetPoint && <View style={[styles.liveMarker, styles.target, { left: `${targetPoint.x}%`, top: `${targetPoint.y}%` }]}><Copy variant="label">T{opponent}</Copy></View>}
        </>
      )}
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  wrap: { backgroundColor: colors.live, height: 365, position: 'relative', borderRadius: 19, overflow: 'hidden' },
  compact: { height: 190 },
  marker: { position: 'absolute', width: 58, height: 48, transform: [{ translateX: -29 }, { translateY: -24 }], backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine, alignItems: 'center', borderRadius: 24 },
  liveMarker: { position: 'absolute', width: 34, height: 30, transform: [{ translateX: -17 }, { translateY: -15 }], alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  player: { backgroundColor: colors.accent, borderColor: colors.accent },
  target: { backgroundColor: colors.target, borderColor: colors.target },
  base: { position: 'absolute', width: 27, height: 27, transform: [{ translateX: -13.5 }, { translateY: -13.5 }], alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine },
  baseCurrent: { backgroundColor: colors.accent },
  net: { position: 'absolute', left: '50%', paddingHorizontal: 6, borderRadius: 4, backgroundColor: colors.live, transform: [{ translateX: -19 }, { translateY: -9 }] },
  smallText: { fontSize: 10 },
}));

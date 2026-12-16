import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Path, Polygon } from 'react-native-svg';
import { destinations, targets } from '@/features/practice/model';
import { Copy, Tap } from './Primitives';
import { useColors, createThemeStyles, layout } from './tokens';
import { CourtScene } from './CourtScene';
import { at, baseLocation, pointString, project, zoneLocation, zonePoint, type Point, type Side } from './courtProjection';

type Props = {
  side: Side;
  selected: readonly number[];
  onSelect: (id: number) => void;
  coach: boolean;
  contrast: boolean;
  reduced: boolean;
};

function CourtMarker({ id, label, code, point, checked, band, reduced, onSelect }: {
  id: number; label: string; code: string; point: Point; checked: boolean;
  band: string; reduced: boolean; onSelect: (id: number) => void;
}) {
  const colors = useColors();
  const styles = useStyles();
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
        <Copy variant="button" color={checked ? colors.onAccent : colors.onDark} style={styles.padCode}>{code}{checked ? ' ✓' : ''}</Copy>
      </Animated.View>
    </Tap>
  );
}

export function SelectionCourt({ side, selected, onSelect, coach, contrast, reduced }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const [lastZone, setLastZone] = useState<number | undefined>();
  const choices = side === 'player' ? destinations : targets;
  const band = side === 'player' ? colors.accent : colors.target;
  const base = project(0, baseLocation(coach).depth);
  const highlighted = lastZone !== undefined && selected.includes(lastZone) ? lastZone : selected[0];
  const end = highlighted === undefined ? undefined : zonePoint(highlighted, side, coach);
  const tl = project(-1, 0), tr = project(1, 0), bl = project(-1, 1), br = project(1, 1);
  const nl = project(-1, 0.5), nr = project(1, 0.5);
  const farSide = (side === 'opponent') !== coach;
  const select = (id: number) => {
    setLastZone(id);
    onSelect(id);
  };

  return (
    <View style={styles.scene}>
      <CourtScene contrast={contrast} floorMarks={<>
          <Polygon points={pointString(farSide ? [tl, tr, nr, nl] : [nl, nr, br, bl])} fill={band} opacity={0.10} />
          {choices.filter(({ id }) => selected.includes(id)).map(({ id }) => {
            const { x, depth } = zoneLocation(id, side, coach);
            return <Polygon key={id} points={pointString([
              project(x - 0.29, depth - 0.052), project(x + 0.29, depth - 0.052),
              project(x + 0.29, depth + 0.052), project(x - 0.29, depth + 0.052),
            ])} fill={band} opacity={id === highlighted ? 0.44 : 0.22} />;
          })}
      </>}>
          {end && <Path d={side === 'player' ? `M${base.x},${base.y} L${end.x},${end.y}`
            : `M${base.x},${base.y} Q${end.x},${end.y - 13} ${end.x},${end.y}`}
            fill="none" stroke={band} strokeWidth={0.66} opacity={0.86} strokeDasharray="1.4 1.2" />}
      </CourtScene>
      <View style={[styles.base, at(base)]} pointerEvents="none" accessible accessibilityLabel="Centre base, position zero">
        <Copy variant="label" color={colors.onDark}>0</Copy>
      </View>
      {choices.map(({ id, label }) => (
        <CourtMarker key={id} id={id} label={label} code={side === 'player' ? String(id) : `T${id}`}
          checked={selected.includes(id)} point={zonePoint(id, side, coach)} band={band} reduced={reduced} onSelect={select} />
      ))}
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  scene: { height: 390, position: 'relative', borderRadius: 20, backgroundColor: colors.live, overflow: 'hidden' },
  hit: { position: 'absolute', width: 58, height: layout.touch, transform: [{ translateX: -29 }, { translateY: -layout.touch / 2 }], borderRadius: 14, alignItems: 'center' },
  pad: { minWidth: 43, height: 38, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine, boxShadow: '0px 4px 0px rgba(5, 31, 36, 0.75)' },
  padCode: { fontSize: 13 },
  base: { position: 'absolute', width: 27, height: 27, transform: [{ translateX: -13.5 }, { translateY: -13.5 }], alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.live, borderWidth: 1, borderColor: colors.courtLine },
}));

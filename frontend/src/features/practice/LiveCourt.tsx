import { memo, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Circle, Line, Polyline } from 'react-native-svg';
import { CourtScene } from '@/components/journal/CourtScene';
import { at, baseLocation, pointString, project, zonePoint, type Point } from '@/components/journal/courtProjection';
import { Icon } from '@/components/journal/Icon';
import { Copy } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import type { DrillCue } from './model';
import { shotFlight } from './shotFlight';

const launchAt = 0.38;
const headroom = 16;
const returnPreviewMs = 1400;

type Props = {
  cue: DrillCue;
  phase: 'ready' | 'active' | 'recovery';
  deadline: number;
  durationMs: number;
  pausedRemainingMs?: number;
  coach: boolean;
  contrast: boolean;
  reduced: boolean;
};

function sceneY(point: Point) {
  return (point.y + headroom) * 100 / (100 + headroom);
}

function Marker({ point, text, color, base = false }: { point: Point; text: string; color: string; base?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.marker, at({ x: point.x, y: sceneY(point) }), { backgroundColor: color }, base && styles.base]}>
      <Copy variant="label" color={base ? colors.onDark : colors.onAccent}>{text}</Copy>
    </View>
  );
}

function Legend({ label, color }: { label: string; color: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Copy variant="small" color={colors.liveMuted}>{label}</Copy>
    </View>
  );
}

export const LiveCourt = memo(function LiveCourt({ cue, phase, deadline, durationMs, pausedRemainingMs, coach, contrast, reduced }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const [progress] = useState(() => new Animated.Value(0));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const base = project(0, baseLocation(coach).depth);
  const player = zonePoint(cue.player, 'player', coach);
  const target = zonePoint(cue.opponent, 'opponent', coach);
  const flight = phase === 'active' ? shotFlight(cue, coach) : undefined;
  const ready = phase === 'ready';
  const returning = phase === 'recovery';
  const guideDuration = Math.min(durationMs, flight?.duration ?? returnPreviewMs);
  const movementColor = returning ? colors.recovery : colors.accent;
  const moveFrom = returning ? player : base;
  const moveTo = returning ? base : player;

  useEffect(() => {
    if (reduced || ready) return;

    const elapsed = durationMs - (pausedRemainingMs ?? Math.max(0, deadline - performance.now()));
    const fraction = Math.max(0, Math.min(1, elapsed / guideDuration));
    progress.setValue(fraction);
    if (pausedRemainingMs !== undefined || fraction >= 1) return;

    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: (1 - fraction) * guideDuration,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [deadline, durationMs, guideDuration, pausedRemainingMs, progress, ready, reduced]);

  const motion = !reduced && !ready && size.width > 0;
  const pixelX = (point: Point) => point.x * size.width / 100;
  const pixelY = (point: Point) => sceneY(point) * size.height / 100;
  const walkRange = [0, returning ? 1 : launchAt];
  const flightRange = flight?.steps.map((time) => launchAt + (1 - launchAt) * time);
  const flightPath = flight && pointString(flight.points);

  return (
    <View style={styles.courtBlock} aria-hidden>
      <View style={styles.scene} pointerEvents="none" onLayout={({ nativeEvent: { layout } }) => {
        setSize((current) => current.width === layout.width && current.height === layout.height
          ? current : { width: layout.width, height: layout.height });
      }}>
        <CourtScene contrast={contrast} headroom={headroom}>
          {!ready && (
            <>
              <Line x1={base.x} y1={base.y} x2={player.x} y2={player.y} stroke={colors.ink} strokeWidth={2.4} />
              <Line x1={base.x} y1={base.y} x2={player.x} y2={player.y} stroke={movementColor}
                strokeWidth={0.96} strokeDasharray="1.9 1.3" strokeLinecap="round" />
            </>
          )}
          {flightPath && (
            <>
              <Polyline points={flightPath} stroke={colors.live} strokeWidth={2.15} fill="none" strokeLinejoin="round" />
              <Polyline points={flightPath} stroke={colors.target} strokeWidth={1.02} fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <Circle cx={target.x} cy={target.y} r="5.1" stroke={colors.target} strokeWidth={0.4} fill="none" />
            </>
          )}
        </CourtScene>
        <Marker point={base} text="0" color={colors.live} base />
        {!ready && <Marker point={player} text={String(cue.player)} color={movementColor} />}
        {flight && <Marker point={target} text={`T${cue.opponent}`} color={colors.target} />}
        {motion && (
          <Animated.View style={[styles.tracker, { borderColor: movementColor, transform: [
            { translateX: progress.interpolate({ inputRange: walkRange, outputRange: [pixelX(moveFrom) - 14, pixelX(moveTo) - 14], extrapolate: 'clamp' }) },
            { translateY: progress.interpolate({ inputRange: walkRange, outputRange: [pixelY(moveFrom) - 14, pixelY(moveTo) - 14], extrapolate: 'clamp' }) },
          ] }]} />
        )}
        {motion && flight && flightRange && (
          <Animated.View style={[styles.shuttle, {
            opacity: progress.interpolate({ inputRange: [0, launchAt, launchAt + 0.03, 0.94, 1], outputRange: [0, 0, 1, 1, 0] }),
            transform: [
              { translateX: progress.interpolate({ inputRange: flightRange, outputRange: flight.points.map((point) => pixelX(point) - 11), extrapolate: 'clamp' }) },
              { translateY: progress.interpolate({ inputRange: flightRange, outputRange: flight.points.map((point) => pixelY(point) - 11), extrapolate: 'clamp' }) },
            ],
          }]}>
            <Icon name="shuttle" size={15} color={colors.onDark} />
          </Animated.View>
        )}
      </View>
      {!ready && (
        <View style={styles.legend}>
          <Legend color={movementColor} label={returning ? 'Return path' : 'Footwork'} />
          {flight && <Legend color={colors.target} label="Shuttle flight" />}
        </View>
      )}
    </View>
  );
});

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  courtBlock: { gap: 4 },
  scene: { height: 255, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.liveSurface, position: 'relative' },
  marker: { position: 'absolute', width: 32, height: 26, transform: [{ translateX: -16 }, { translateY: -13 }],
    alignItems: 'center', justifyContent: 'center', borderRadius: 9, boxShadow: '0px 3px 0px rgba(5, 31, 36, 0.65)' },
  base: { borderColor: colors.courtLine, borderWidth: 1 },
  tracker: { position: 'absolute', top: 0, left: 0, width: 28, height: 28, borderRadius: 14,
    borderWidth: 2, backgroundColor: 'rgba(255, 255, 255, 0.18)' },
  shuttle: { position: 'absolute', top: 0, left: 0, width: 22, height: 22, borderRadius: 11,
    borderWidth: 1, borderColor: colors.target, backgroundColor: colors.live, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 14, paddingVertical: 3 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 4, borderRadius: 3 },
}));

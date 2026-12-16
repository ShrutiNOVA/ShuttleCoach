import { forwardRef, useEffect, useState, type ComponentRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, type CircleProps } from 'react-native-svg';
import { Copy, Panel } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { clockText, type SessionRecord } from '../model';
import { countShots, percent, recordedTiming } from './insights';

const radius = 42;
const circumference = 2 * Math.PI * radius;
const DonutWipe = forwardRef<ComponentRef<typeof Circle>, Pick<CircleProps, 'strokeDashoffset'>>(
  function DonutWipe({ strokeDashoffset }, ref) {
  const colors = useColors();
    return <Circle ref={ref} cx="50" cy="50" r={radius} fill="none" stroke={colors.paper} strokeWidth="10"
      strokeDasharray={[circumference, circumference]} transform="rotate(-90 50 50)" strokeDashoffset={strokeDashoffset} />;
  },
);
const AnimatedDonutWipe = Animated.createAnimatedComponent(DonutWipe);

function useChartProgress(visible: boolean, reduced: boolean) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced || !visible) return;
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 460, easing: Easing.out(Easing.cubic), isInteraction: false, useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced, visible]);
  return progress;
}

export function TimeBreakdown({ record, visible, reduced }: {
  record: SessionRecord; visible: boolean; reduced: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  const timing = recordedTiming(record);
  const progress = useChartProgress(visible, reduced);
  const categories = timing ? [
    { label: 'Active drills', seconds: timing.active, color: colors.spruce },
    { label: 'Recovery', seconds: timing.recovery, color: colors.accent },
    { label: 'Ready countdown', seconds: timing.ready, color: colors.liveLine },
  ] : [];
  let offset = 0;

  return (
    <Panel style={styles.timePanel}>
      <Copy variant="section" heading>Time breakdown</Copy>
      {timing ? (
        <View style={styles.timeRow}>
          <View style={styles.donut} aria-hidden>
            <Svg width="124" height="124" viewBox="0 0 100 100">
              <Circle cx="50" cy="50" r={radius} fill="none" stroke={colors.selected} strokeWidth="9" />
              {categories.map(({ label, color, seconds }) => {
                if (!seconds || !record.seconds) return null;
                const arc = seconds / record.seconds * circumference;
                const start = offset;
                offset += arc;
                return <Circle key={label} cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="9"
                  strokeDasharray={[arc, circumference]} strokeDashoffset={-start} transform="rotate(-90 50 50)" />;
              })}
              {!reduced && record.seconds > 0 && (
                <AnimatedDonutWipe strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [0, -circumference] })} />
              )}
            </Svg>
            <View style={styles.donutText}>
              <Copy variant="section" style={styles.tabular}>{clockText(record.seconds)}</Copy>
              <Copy variant="small" color={colors.muted}>Total</Copy>
            </View>
          </View>
          <View style={styles.timeLegend}>
            {categories.map(({ label, color, seconds }) => (
              <View key={label} style={styles.legendRow}>
                <View style={[styles.dot, { backgroundColor: color }]} />
                <Copy variant="small" color={colors.muted} style={styles.flex}>{label}</Copy>
                <Copy variant="button" style={styles.tabular}>{clockText(seconds)}</Copy>
              </View>
            ))}
            <Copy variant="small" color={colors.quiet}>Paused time excluded.</Copy>
          </View>
        </View>
      ) : <Copy color={colors.muted}>Phase times weren’t recorded for this session.</Copy>}
    </Panel>
  );
}

export function ShotDistribution({ record, visible, reduced }: {
  record: SessionRecord; visible: boolean; reduced: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  const progress = useChartProgress(visible, reduced);
  const cues = record.issuedCues;
  if (!cues?.length) {
    return (
      <Panel>
        <Copy variant="section" heading>Planned shots</Copy>
        <Copy variant="small" color={colors.muted}>{cues ? 'No shot cues were issued.' : 'This session has no recorded shot cues.'}</Copy>
        <View style={styles.shotChips}>
          {record.plan.shots.map((shot) => <View key={shot} style={styles.chip}><Copy variant="small">{shot}</Copy></View>)}
        </View>
      </Panel>
    );
  }

  return (
    <View style={styles.shots}>
      <Copy variant="section" heading>Shot distribution</Copy>
      <Copy variant="small" color={colors.muted}>Shot instructions the app issued during this session.</Copy>
      <Panel style={styles.bars}>
        {countShots(cues).map(([shot, count], index) => {
          const share = percent(count, cues.length);
          const width = reduced ? `${share}%` as const
            : progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${share}%`] });
          return (
            <View key={shot} style={styles.barItem}>
              <View style={styles.barLabel}>
                <Copy variant="card" style={styles.flex}>{shot}</Copy>
                <Copy variant="small" color={colors.muted} style={styles.tabular}>{count} {count === 1 ? 'cue' : 'cues'} · {share}%</Copy>
              </View>
              <View style={styles.track} aria-hidden>
                <Animated.View style={[styles.fill, { width, backgroundColor: index === 0 ? colors.spruce : colors.court }]} />
              </View>
            </View>
          );
        })}
        {cues.some(({ rep }) => rep > record.timedReps) && (
          <Copy variant="small" color={colors.muted}>Includes the cue from the unfinished repetition.</Copy>
        )}
      </Panel>
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  timePanel: { gap: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  donut: { width: 124, height: 124, position: 'relative', alignSelf: 'center' },
  donutText: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center', alignItems: 'center' },
  timeLegend: { flex: 1, minWidth: 126, gap: 7 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  shots: { gap: 8 },
  bars: { gap: 16 },
  barItem: { gap: 6 },
  barLabel: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.selected },
  fill: { height: '100%', borderRadius: 4 },
  shotChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: colors.selected, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
}));

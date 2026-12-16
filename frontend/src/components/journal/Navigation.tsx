import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationBlur } from './NavigationBlur';
import { Icon, type IconName } from './Icon';
import { Copy, Tap } from './Primitives';
import { useColors, createThemeStyles, layout } from './tokens';

const tabs = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/training-hub', label: 'Training', icon: 'training' },
  { path: '/history', label: 'History', icon: 'clock' },
  { path: '/profile', label: 'Profile', icon: 'profile' },
] as const satisfies readonly { path: string; label: string; icon: IconName }[];

export const tabPath = (path: string) => path === '/footwork-guides' ? '/training-hub' : path;
export const hasBottomNavigation = (path: string) => tabs.some((tab) => tab.path === tabPath(path));

export function Navigation({ path, onHeight }: { path: string; onHeight: (height: number) => void }) {
  const index = tabs.findIndex((tab) => tab.path === tabPath(path));
  if (index < 0) return null;
  return <FloatingTabs index={index} onHeight={onHeight} />;
}

function FloatingTabs({ index, onHeight }: { index: number; onHeight: (height: number) => void }) {
  const colors = useColors();
  const styles = useStyles();
  const reduced = useJourneyMotion();
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(index));
  const cell = Math.max(0, (width - 16) / tabs.length);
  const nativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  useEffect(() => {
    if (reduced) { position.setValue(index); return; }
    const motion = Animated.timing(position, {
      toValue: index, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [index, position, reduced]);
  return (
    <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.bar}
      onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <View style={styles.row} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <NavigationBlur />
        {nativeGlass && <GlassView pointerEvents="none" glassEffectStyle="regular"
          colorScheme={colors.isDark ? 'dark' : 'light'} tintColor={colors.navHighlight}
          style={[StyleSheet.absoluteFill, styles.glass]} />}
        <LinearGradient
          colors={[colors.navHighlight, colors.navSurface]}
          locations={[0, 0.85]}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.glass, nativeGlass && styles.glassTint]}
        />
        {cell > 0 && <Animated.View pointerEvents="none" style={[styles.active, styles.indicator, {
          transform: [{ translateX: Animated.add((cell - 40) / 2, Animated.multiply(position, cell)) }],
        }]} />}
        {tabs.map((tab, tabIndex) => {
          const active = tabIndex === index;
          return (
            <Tap key={tab.path} accessibilityRole="tab" selected={active} accessibilityLabel={tab.label}
              onPress={() => { if (!active) router.navigate(tab.path); }} style={styles.tab}>
              <View style={[styles.glyph, active && !cell && styles.active]}><Icon name={tab.icon} size={19} color={active ? colors.onAccent : colors.liveMuted} /></View>
              <Copy variant="small" color={active ? colors.onDark : colors.liveMuted} style={active ? styles.label : undefined}>{tab.label}</Copy>
            </Tap>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 8 },
  row: {
    maxWidth: layout.max, width: '100%', alignSelf: 'center', flexDirection: 'row',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 36,
    boxShadow: colors.isDark ? '0px 4px 12px rgba(0, 0, 0, 0.32)' : '0px 4px 12px rgba(13, 52, 48, 0.18)',
  },
  glass: {
    borderRadius: 36, borderWidth: 1, borderColor: colors.navDivider, overflow: 'hidden',
  },
  glassTint: { opacity: 0.68 },
  indicator: { position: 'absolute', left: 8, top: 9, width: 40, height: 27, borderRadius: 12 },
  tab: { flex: 1, alignItems: 'center', borderRadius: 27, minHeight: 54, gap: 1, justifyContent: 'flex-start', paddingTop: 4 },
  glyph: { width: 40, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  active: { backgroundColor: colors.accent },
  label: { fontWeight: '700' },
}));

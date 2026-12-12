import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Copy, Tap } from './Primitives';
import { useColors, createThemeStyles, layout } from './tokens';

const tabs = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/training-hub', label: 'Training', icon: 'training' },
  { path: '/history', label: 'History', icon: 'clock' },
  { path: '/profile', label: 'Profile', icon: 'profile' },
] as const satisfies readonly { path: string; label: string; icon: IconName }[];

export function Navigation({ path }: { path: string }) {
  const colors = useColors();
  const styles = useStyles();
  if (!tabs.some((tab) => tab.path === path)) return null;
  return (
    <SafeAreaView edges={['bottom']} style={styles.bar}>
      <View style={styles.row} accessibilityRole="tablist">
        {tabs.map((tab) => {
          const active = tab.path === path;
          return (
            <Tap key={tab.path} accessibilityRole="tab" selected={active} accessibilityLabel={tab.label}
              onPress={() => { if (!active) router.navigate(tab.path); }} style={styles.tab}>
              <View style={[styles.glyph, active && styles.active]}><Icon name={tab.icon} size={19} color={active ? colors.onAccent : colors.liveMuted} /></View>
              <Copy variant="small" color={active ? colors.onDark : colors.liveMuted} style={active ? styles.label : undefined}>{tab.label}</Copy>
            </Tap>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  bar: { backgroundColor: colors.navSurface, borderTopWidth: 1, borderColor: colors.navDivider },
  row: { maxWidth: layout.max, width: '100%', alignSelf: 'center', flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 3 },
  tab: { flex: 1, alignItems: 'center', borderRadius: 10, minHeight: 58, gap: 1 },
  glyph: { width: 40, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  active: { backgroundColor: colors.accent },
  label: { fontWeight: '700' },
}));

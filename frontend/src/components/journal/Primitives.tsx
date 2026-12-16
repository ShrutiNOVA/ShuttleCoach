import { useState, type ReactNode } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, View,
  type PressableProps, type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useColors, createThemeStyles, layout, type } from './tokens';
import { useNavigationInset } from './navigationInset';
import { Icon, type IconName } from './Icon';

export function Copy({ children, variant = 'body', color, style, heading = false }: {
  children: ReactNode;
  variant?: keyof typeof type;
  color?: string;
  style?: StyleProp<TextStyle>;
  heading?: boolean;
}) {
  const colors = useColors();
  return <Text accessibilityRole={heading ? 'header' : undefined} style={[type[variant], { color: color ?? colors.ink }, style]}>{children}</Text>;
}

export function Tap({
  children, style, selected, disabled, ...props
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; selected?: boolean }) {
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const role = props.accessibilityRole ?? 'button';
  const webToggle = Platform.OS === 'web' && role === 'button' && selected !== undefined;
  const webState = webToggle ? { 'aria-pressed': selected } : {};
  return (
    <Pressable {...props} {...webState} disabled={disabled} accessibilityRole={role}
      accessibilityState={{ ...props.accessibilityState, selected: webToggle ? undefined : selected, disabled }}
      onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
      style={({ pressed }) => [
        styles.tap, style, focused && styles.focus, pressed && styles.pressed, disabled && styles.disabled,
      ]}>
      {children}
    </Pressable>
  );
}

export function Button({ label, onPress, icon, secondary = false, dark = false, disabled = false, style }: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; dark?: boolean;
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const styles = useStyles();
  const foreground = secondary ? (dark ? colors.onDark : colors.ink) : colors.onAccent;
  return (
    <Tap onPress={onPress} disabled={disabled} style={[styles.button, secondary && (dark ? styles.darkSecondary : styles.secondary), style]}>
      <Copy variant="button" color={foreground} style={styles.buttonLabel}>{label}</Copy>
      {icon && <Icon name={icon} color={foreground} size={19} />}
    </Tap>
  );
}

export function IconButton({ label, icon, onPress, dark = false, disabled = false }: {
  label: string; icon: IconName; onPress: () => void; dark?: boolean; disabled?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Tap accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[styles.icon, dark && styles.darkSecondary]}>
      <Icon name={icon} color={dark ? colors.onDark : colors.ink} />
    </Tap>
  );
}

export function Page({ children, dark = false, footer, scrollProps }: {
  children: ReactNode;
  dark?: boolean;
  footer?: ReactNode;
  scrollProps?: Pick<ScrollViewProps, 'onLayout' | 'onScroll' | 'scrollEventThrottle'>;
}) {
  const styles = useStyles();
  const navInset = useNavigationInset();
  const colors = useColors();
  return (
    <SafeAreaView edges={footer && !navInset ? ['top', 'bottom'] : ['top']} style={[styles.page, dark && styles.live]}>
      <StatusBar style={dark || colors.isDark ? 'light' : 'dark'} />
      <ScrollView {...scrollProps} style={styles.scroll} contentContainerStyle={[styles.content, !!navInset && !footer && { paddingBottom: navInset + 24 }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, dark && styles.darkFooter, !!navInset && { marginBottom: navInset }]}>{footer}</View>}
    </SafeAreaView>
  );
}

export function Intro({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.intro}>
      {eyebrow && <Copy variant="label" color={colors.muted}>{eyebrow}</Copy>}
      <Copy variant="title" heading>{title}</Copy>
      {subtitle && <Copy color={colors.muted}>{subtitle}</Copy>}
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Chips<T extends string | number>({ options, value, label, format, onChange }: {
  options: readonly T[]; value: T; label: string; format: (value: T) => string; onChange: (value: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.chips} accessibilityLabel={label}>
      {options.map((option) => (
        <Tap key={option} selected={option === value} onPress={() => onChange(option)}
          accessibilityLabel={`${label}: ${format(option)}`}
          style={[styles.chip, option === value && styles.selected]}>
          <Copy variant="button">{format(option)}{option === value ? ' ✓' : ''}</Copy>
        </Tap>
      ))}
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  tap: { borderWidth: 2, borderColor: 'transparent', minHeight: layout.touch, justifyContent: 'center' },
  focus: { borderColor: colors.focus },
  pressed: { opacity: 0.76 },
  disabled: { opacity: 0.5 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 54, backgroundColor: colors.accent, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 9 },
  buttonLabel: { flexShrink: 1, textAlign: 'center' },
  secondary: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  darkSecondary: { backgroundColor: colors.liveSurface, borderColor: colors.liveLine, borderWidth: 1 },
  icon: { width: layout.touch, alignItems: 'center', borderRadius: 14, backgroundColor: colors.paper },
  page: { flex: 1, backgroundColor: colors.canvas },
  live: { backgroundColor: colors.live },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: layout.max, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 18, paddingBottom: 24, gap: 18 },
  footer: { width: '100%', maxWidth: layout.max, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line },
  darkFooter: { borderColor: colors.liveLine },
  intro: { gap: 6 },
  panel: { backgroundColor: colors.paper, borderRadius: layout.radius, padding: 16, borderWidth: 1, borderColor: colors.line, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minWidth: layout.touch, flexGrow: 1, alignItems: 'center', borderRadius: 10, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 8, paddingVertical: 4 },
  selected: { borderColor: colors.focus, backgroundColor: colors.selected },
}));

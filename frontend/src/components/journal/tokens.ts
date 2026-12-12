import { createContext, useContext } from 'react';
import { Platform, type TextStyle } from 'react-native';

const lightColors = {
  canvas: '#EEF9F6',
  onDark: '#EEF9F6',
  onAccent: '#102F32',
  isDark: false,
  paper: '#FFFFFF',
  navSurface: 'rgba(13, 52, 48, 0.97)',
  navHighlight: 'rgba(44, 103, 92, 0.90)',
  navDivider: 'rgba(166, 222, 203, 0.76)',
  ink: '#102F32',
  muted: '#35585A',
  quiet: '#557175',
  line: '#C6E2DC',
  spruce: '#006653',
  brand: '#007C5E',
  live: '#073239',
  liveSurface: '#10474E',
  liveLine: '#3F8589',
  liveMuted: '#B7E3E1',
  accent: '#C8F45C',
  pressed: '#ADE33D',
  selected: '#C5F4E4',
  focus: '#087958',
  target: '#61E6F9',
  recovery: '#FFD16A',
  warning: '#964412',
  error: '#A63135',
  court: '#048976',
  courtFar: '#086F68',
  courtLine: '#A2E9D9',
  streakCard: '#FFF4E8',
  streakSurface: '#FFDBBD',
  streakLine: '#F4C09C',
  streakFlame: '#C33E0F',
  streakCore: '#FFD16A',
  streakInk: '#A6350F',
  heroShade: 'rgba(5, 37, 40, 0.75)',
  heroClear: 'rgba(5, 37, 40, 0.04)',
  scrim: 'rgba(5, 31, 36, 0.74)',
} as const;

type Palette = { [K in keyof typeof lightColors]: K extends 'isDark' ? boolean : string };

const darkColors: Palette = {
  ...lightColors,
  isDark: true,
  canvas: '#0D211F',
  paper: '#172F2C',
  navSurface: 'rgba(26, 65, 60, 0.96)',
  navHighlight: 'rgba(57, 112, 101, 0.90)',
  navDivider: 'rgba(149, 209, 189, 0.66)',
  ink: '#EFFAF5',
  muted: '#B4D2C9',
  quiet: '#9FBDB5',
  line: '#41635D',
  spruce: '#A2E8CB',
  brand: '#66C7A6',
  selected: '#234B40',
  focus: '#C8F45C',
  warning: '#F8BD81',
  error: '#FFAAAF',
  streakCard: '#332920',
  streakSurface: '#51392A',
  streakLine: '#77533D',
  streakFlame: '#FFAA79',
  streakInk: '#FFC59F',
};

export const PaletteContext = createContext<Palette>(lightColors);
export const paletteFor = (dark: boolean) => dark ? darkColors : lightColors;
export const useColors = () => useContext(PaletteContext);

export function createThemeStyles<T>(create: (colors: Palette) => T) {
  const light = create(lightColors);
  const dark = create(darkColors);
  return function useThemeStyles() {
    return useColors().isDark ? dark : light;
  };
}

const sans = Platform.select({ android: 'sans-serif', web: 'system-ui', default: 'System' });
export const type = {
  hero: { fontFamily: sans, fontSize: 46, lineHeight: 47, fontWeight: '800', letterSpacing: -2.6 },
  title: { fontFamily: sans, fontSize: 34, lineHeight: 37, fontWeight: '800', letterSpacing: -1.5 },
  section: { fontFamily: sans, fontSize: 23, lineHeight: 28, fontWeight: '700', letterSpacing: -0.6 },
  card: { fontFamily: sans, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  body: { fontFamily: sans, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  small: { fontFamily: sans, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  label: { fontFamily: sans, fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.8 },
  button: { fontFamily: sans, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  timer: { fontFamily: sans, fontSize: 76, lineHeight: 84, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -4 },
} satisfies Record<string, TextStyle>;

export const layout = { gutter: 20, max: 540, touch: 48, radius: 18, stepMotion: 150 };

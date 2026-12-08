import { Platform, type TextStyle } from 'react-native';

export const colors = {
  canvas: '#F6F4EC',
  paper: '#FFFDF7',
  ink: '#162C23',
  muted: '#4D6055',
  quiet: '#667568',
  line: '#D5DBCD',
  spruce: '#214A37',
  live: '#10291E',
  liveSurface: '#19382B',
  liveLine: '#476555',
  liveMuted: '#BFCFC1',
  accent: '#DDEE8D',
  pressed: '#C7DA73',
  selected: '#E5ECD8',
  focus: '#42672F',
  target: '#F4CE95',
  warning: '#8C541B',
  error: '#A13830',
  court: '#2E5B46',
  courtFar: '#244B3D',
  courtLine: '#A9C3A9',
  streakSurface: '#FBE7D4',
  streakLine: '#F1C4A2',
  streakFlame: '#BD471A',
  streakCore: '#FFD182',
  streakInk: '#9C3414',
} as const;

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

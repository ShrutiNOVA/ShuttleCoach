import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { View } from 'react-native';
import { Navigation } from '@/components/journal/Navigation';
import { PaletteContext, paletteFor } from '@/components/journal/tokens';
import { LearningProvider } from '@/features/learning/LearningContext';
import { PassportProvider } from '@/features/profile/usePassport';
import { JournalProvider, useJournal } from '@/features/practice/JournalContext';

function ThemedApp() {
  const path = usePathname();
  const { preferences } = useJournal();
  const colors = paletteFor(preferences.darkTheme);
  const base = colors.isDark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: colors.canvas, card: colors.paper, text: colors.ink, primary: colors.spruce, border: colors.line },
  };

  return (
    <PaletteContext.Provider value={colors}>
      <ThemeProvider value={theme}>
        <LearningProvider>
          <PassportProvider>
            <View style={{ flex: 1, backgroundColor: colors.canvas }}>
              <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
              <Navigation path={path === '/footwork-guides' ? '/training-hub' : path} />
            </View>
          </PassportProvider>
        </LearningProvider>
      </ThemeProvider>
    </PaletteContext.Provider>
  );
}

export default function RootLayout() {
  return <JournalProvider><ThemedApp /></JournalProvider>;
}

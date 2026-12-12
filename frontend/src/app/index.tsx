import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { Button, Copy, IconButton, Page, Panel, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { PracticeStreak } from '@/components/journal/PracticeStreak';
import { getPracticeActivity } from '@/features/practice/activity';
import { usePracticeDay } from '@/hooks/use-practice-day';
import { SessionCard } from '@/components/journal/SessionCard';
import { useJournal } from '@/features/practice/JournalContext';

const hero = require('@/assets/images/shuttlecoach-court-hero.jpg');

export default function HomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { records, loaded, storageError, preferences } = useJournal();
  const mostRecent = records[0];

  const today = usePracticeDay();
  const { week, streak, sessionsThisWeek: thisWeek } = getPracticeActivity(records, today);

  return (
    <Page>
      <View style={styles.masthead}>
        <View style={styles.brand}>
          <View style={styles.brandMark}><Icon name="shuttle" size={24} color={colors.accent} /></View>
          <Copy variant="section" heading>ShuttleCoach</Copy>
        </View>
        <IconButton label="Open profile" icon="profile" onPress={() => router.navigate('/profile')} />
      </View>
      <View style={styles.hero}>
        <Image accessibilityLabel="Badminton player leaping for an overhead smash on an indoor court" source={hero} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ left: "60%", top: "50%" }} />
        <LinearGradient colors={[colors.heroShade, colors.heroClear]} start={{ x: 0, y: 0 }} end={{ x: 0.86, y: 0.55 }} style={StyleSheet.absoluteFill} />
        <View style={styles.heroCopy}>
          <Copy variant="label" color={colors.accent}>BADMINTON FOOTWORK</Copy>
          <Copy variant="hero" heading color={colors.onDark}>Train your{'\n'}first step.</Copy>
        </View>
        <Button label="Start practice" icon="arrow" onPress={() => router.push('/practice')} />
      </View>
      {loaded && (!storageError || records.length > 0) && (
        <PracticeStreak week={week} streak={streak} reduceMotion={preferences.reduceMotion} />
      )}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Copy variant="section" heading>This week</Copy>
          <Tap onPress={() => router.navigate('/history')} style={styles.textLink}>
            <Copy variant="button" color={colors.spruce}>History</Copy><Icon name="chevron" size={15} color={colors.spruce} />
          </Tap>
        </View>
        {loaded ? (
          <Panel>
            <View style={styles.goalRow}>
              <Copy variant="card">{thisWeek} of {preferences.goal} sessions</Copy>
              <Copy variant="small" color={colors.muted}>Weekly goal</Copy>
            </View>
            <View style={styles.goalTrack} accessibilityRole="progressbar" accessibilityLabel="Weekly practice goal" accessibilityValue={{ min: 0, max: preferences.goal, now: Math.min(thisWeek, preferences.goal) }}>
              {Array.from({ length: preferences.goal }, (_, index) => <View key={index} style={[styles.goalSegment, index < thisWeek && styles.goalDone]} />)}
            </View>
            {storageError && <Copy variant="small" color={colors.error}>Device storage is unavailable.</Copy>}
            {!mostRecent && <Copy variant="small" color={colors.muted}>Your first completed practice will appear here.</Copy>}
          </Panel>
        ) : <Panel><Copy color={colors.muted}>Loading activity…</Copy></Panel>}
        {mostRecent && <SessionCard record={mostRecent} onPress={() => router.push({ pathname: '/history', params: { session: mostRecent.id } })} />}
      </View>
      <Tap style={styles.training} onPress={() => router.navigate('/training-hub')}>
        <View style={styles.trainingIcon}><Icon name="training" size={22} /></View>
        <View style={styles.trainingCopy}><Copy variant="card">Training hub</Copy><Copy variant="small" color={colors.muted}>Split-step timing and recovery to base</Copy></View>
        <Icon name="chevron" size={17} />
      </Tap>
    </Page>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  masthead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', borderRadius: 11, width: 37, height: 37 },
  hero: { minHeight: 323, position: 'relative', overflow: 'hidden', padding: 16, borderRadius: 24, backgroundColor: colors.live, justifyContent: 'space-between', gap: 65 },
  heroCopy: { gap: 8, marginTop: 7, marginLeft: 3 },
  section: { gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  textLink: { flexDirection: 'row', gap: 4, alignItems: 'center', paddingHorizontal: 5, borderRadius: 10 },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  goalTrack: { flexDirection: 'row', gap: 4 },
  goalSegment: { flex: 1, height: 5, backgroundColor: colors.line, borderRadius: 4 },
  goalDone: { backgroundColor: colors.brand },
  training: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 14, backgroundColor: colors.selected, padding: 12 },
  trainingCopy: { flex: 1 },
  trainingIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
}));

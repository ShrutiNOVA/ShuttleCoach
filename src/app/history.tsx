import { router, useLocalSearchParams } from 'expo-router';
import { Button, Copy, IconButton, Intro, Page, Panel } from '@/components/journal/Primitives';
import { SessionCard } from '@/components/journal/SessionCard';
import { colors } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';
import { clockText, levelInfo, movementName, targetName } from '@/features/practice/model';

export default function HistoryScreen() {
  const { session } = useLocalSearchParams<{ session?: string }>();
  const { records, loaded, storageError } = useJournal();
  const active = records.find(({ id }) => id === session);

  if (active) {
    const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' }).format(new Date(active.date));
    return (
      <Page>
        <IconButton label="Back to history" icon="back" onPress={() => router.navigate('/history')} />
        <Intro title={`${levelInfo(active.plan.level).name} shadow practice`} subtitle={date} />
        <Panel>
          <Copy variant="card" heading>{active.status === 'complete' ? 'Completed' : 'Stopped early'}</Copy>
          <Copy>{active.timedReps} of {active.plan.reps} app-timed repetitions · {clockText(active.seconds)}</Copy>
        </Panel>
        <Panel>
          <Copy variant="card" heading>Session plan</Copy>
          <Copy color={colors.muted}>{active.plan.active}s active · {active.plan.rest}s recovery</Copy>
          <Copy>Movement · {active.plan.players.map(movementName).join(', ')}</Copy>
          <Copy>Targets · {active.plan.opponents.map(targetName).join(', ')}</Copy>
          <Copy>Shots · {active.plan.shots.join(', ')}</Copy>
        </Panel>
      </Page>
    );
  }

  return (
    <Page>
      <Intro title="Session history" subtitle="Your timed shadow sessions on this device." />
      {!loaded && <Panel><Copy color={colors.muted}>Loading sessions…</Copy></Panel>}
      {loaded && storageError && <Panel><Copy color={colors.error}>Device storage is unavailable. Saved sessions may not be shown.</Copy></Panel>}
      {loaded && !storageError && session && <Panel><Copy color={colors.muted}>This session is no longer available on this device.</Copy></Panel>}
      {loaded && !storageError && !records.length && (
        <Panel><Copy variant="card" heading>No sessions yet</Copy>
          <Copy color={colors.muted}>Your timed repetitions and session details will appear after practice.</Copy>
          <Button label="Start practice" icon="arrow" onPress={() => router.push('/practice')} />
        </Panel>
      )}
      {records.map((record) => <SessionCard key={record.id} record={record}
        onPress={() => router.push({ pathname: '/history', params: { session: record.id } })} />)}
    </Page>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { Button, Copy, Intro, Page, Panel } from '@/components/journal/Primitives';
import { SessionCard } from '@/components/journal/SessionCard';
import { colors } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';
import { Debrief } from '@/features/practice/debrief/Debrief';

export default function HistoryScreen() {
  const { session } = useLocalSearchParams<{ session?: string }>();
  const { records, loaded, storageError } = useJournal();
  const active = records.find(({ id }) => id === session);

  if (active) {
    return <Debrief key={active.id} record={active} onHome={() => router.navigate('/')}
      backToHistory={() => router.navigate('/history')}
      onTrain={() => router.push({ pathname: '/practice', params: { repeat: active.id } })} />;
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

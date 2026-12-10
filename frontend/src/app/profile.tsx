import { router } from 'expo-router';
import { StyleSheet, Switch, View } from 'react-native';
import { Button, Chips, Copy, Intro, Page, Panel } from '@/components/journal/Primitives';
import { colors } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';

function PreferenceSwitch({ title, detail, value, onChange, disabled }: {
  title: string; detail: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}><Copy variant="card">{title}</Copy><Copy variant="small" color={colors.muted}>{detail}</Copy></View>
      <View style={styles.switchTarget}>
        <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} accessibilityHint={detail}
          trackColor={{ false: colors.line, true: colors.spruce }} thumbColor={value ? colors.accent : colors.paper}
          hitSlop={8} />
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { preferences, loaded, setPreference, storageError } = useJournal();
  return (
    <Page>
      <Intro title="Profile & settings" subtitle="Set your practice preferences for this device." />
      {storageError && <Panel><Copy color={colors.error}>Device storage is unavailable. Changes may be lost after closing the app.</Copy></Panel>}
      {!loaded ? <Panel><Copy color={colors.muted}>Loading preferences…</Copy></Panel> : (
        <>
          <Panel>
            <Copy variant="section" heading>Coaching cues</Copy>
            <PreferenceSwitch title="Cadence tones" detail="Use a tone at phase changes in the web player." value={preferences.cadence} onChange={(v) => setPreference('cadence', v)} />
            <PreferenceSwitch title="Voice guidance" detail="Hear countdown, movement and shot prompts." value={preferences.voice} onChange={(v) => setPreference('voice', v)} />
            <PreferenceSwitch title="Haptic feedback" detail="Feel phase changes on supported mobile devices." value={preferences.haptics} onChange={(v) => setPreference('haptics', v)} />
          </Panel>
          <Panel>
            <Copy variant="section" heading>Practice</Copy>
            <Copy variant="card">Weekly goal</Copy>
            <Chips options={[3, 5, 7]} value={preferences.goal} label="Weekly goal" format={(n) => `${n} / week`} onChange={(v) => setPreference('goal', v)} />
            <Copy variant="card">Court perspective</Copy>
            <Chips options={['player', 'coach']} value={preferences.perspective} label="Court perspective" format={(value) => value === 'player' ? 'Player' : 'Coach'} onChange={(v) => setPreference('perspective', v)} />
          </Panel>
          <Panel>
            <Copy variant="section" heading>Display</Copy>
            <PreferenceSwitch title="High-contrast court lines" detail="Brighten court markings." value={preferences.highContrast} onChange={(v) => setPreference('highContrast', v)} />
            <PreferenceSwitch title="Reduce motion" detail="Skip animated setup transitions." value={preferences.reduceMotion} onChange={(v) => setPreference('reduceMotion', v)} />
          </Panel>
        </>
      )}
      <Button label="Open welcome mini-game" icon="chevron" secondary onPress={() => router.push('/welcome')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 48, alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  copy: { flex: 1, gap: 2 },
  switchTarget: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});

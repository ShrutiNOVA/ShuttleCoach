import { Modal, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from '@/components/journal/Icon';
import { Button, Copy, IconButton, Page, Panel } from '@/components/journal/Primitives';
import { colors } from '@/components/journal/tokens';
import { phaseSeconds, type LiveSession } from './clock';
import { clockText, practiceName, movementName, targetName, type SessionRecord } from './model';
import { useJournal } from './JournalContext';
import { LiveCourt } from './LiveCourt';

const circumference = 2 * Math.PI * 48;

function Readout({ session, color }: { session: LiveSession; color: string }) {
  const seconds = Math.ceil(session.remainingMs / 1000);
  const ratio = Math.max(0, Math.min(1, seconds / Math.max(1, phaseSeconds(session))));
  return (
    <View style={styles.dial} accessible accessibilityLabel={`${seconds} seconds remaining`}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg viewBox="0 0 110 110" width="100%" height="100%">
          <Circle cx="55" cy="55" r="48" stroke={colors.liveLine} strokeWidth="2.2" fill="none" />
          <Circle cx="55" cy="55" r="48" stroke={color} strokeWidth="2.2" fill="none"
            strokeDasharray={[circumference, circumference]} strokeDashoffset={circumference * (1 - ratio)}
            transform="rotate(-90 55 55)" strokeLinecap="round" />
        </Svg>
      </View>
      <Copy variant="timer" color={colors.canvas}>{String(seconds).padStart(2, '0')}</Copy>
      <Copy variant="label" color={colors.liveMuted}>SECONDS</Copy>
    </View>
  );
}

type LiveProps = {
  session: LiveSession;
  muted: boolean;
  onMute: () => void;
  onPause: () => void;
  onStopRequest: () => void;
  onStop: () => void;
  confirmation: boolean;
  reduced: boolean;
  onDismiss: () => void;
};

export function Live({ session, muted, onMute, onPause, onStopRequest, onStop, confirmation, onDismiss, reduced }: LiveProps) {
  const { preferences } = useJournal();
  const ready = session.phase === 'ready';
  const recovery = session.phase === 'recovery';
  const instruction = session.cues[session.rep - 1];
  const phase = session.paused ? 'Paused' : ready ? 'Get ready' : recovery ? 'Recovery' : 'Move';
  const title = ready ? 'Take your stance' : recovery ? 'Return to base' : movementName(instruction.player);
  const accent = recovery ? colors.recovery : colors.accent;

  return (
    <>
      <Page dark footer={
        <View style={styles.controls}>
          {(!ready || session.paused) && <Button label={session.paused ? 'Resume' : 'Pause'} icon={session.paused ? 'play' : 'pause'} onPress={onPause} style={styles.flex} />}
          <Button label={ready ? 'Cancel countdown' : 'Stop'} icon={ready ? undefined : 'stop'} onPress={ready ? onStop : onStopRequest} secondary dark style={styles.flex} />
        </View>
      }>
        <View style={styles.top}>
          <View style={styles.phase}>
            <Copy variant="label" color={colors.liveMuted}>{ready ? 'PREPARATION' : `REPETITION ${session.rep} OF ${session.plan.reps}`}</Copy>
            <View accessibilityLiveRegion="polite"><Copy variant="button" color={accent}>{phase}</Copy></View>
          </View>
          <IconButton dark label={muted ? 'Enable session audio' : 'Mute session audio'} icon={muted ? 'muted' : 'sound'} onPress={onMute} />
        </View>
        <View style={styles.instruction}>
          <Copy variant="title" color={colors.canvas} heading style={styles.center}>{title}</Copy>
          <Copy variant="card" color={accent} style={styles.center}>
            {ready ? 'Start at centre base 0' : recovery ? 'Reset your stance and breathe' : instruction.shot}
          </Copy>
        </View>
        <Readout session={session} color={accent} />
        <LiveCourt key={`${session.id}-${session.rep}-${session.phase}`} cue={instruction}
          phase={ready ? 'ready' : recovery ? 'recovery' : 'active'} deadline={session.deadline} durationMs={phaseSeconds(session) * 1000}
          pausedRemainingMs={session.paused ? session.remainingMs : undefined}
          coach={preferences.perspective === 'coach'} contrast={preferences.highContrast} reduced={reduced} />
        {ready && <Copy color={colors.liveMuted} style={styles.center}>First cue · {movementName(instruction.player)} · {instruction.shot}</Copy>}
        {!ready && !recovery && (
          <Copy color={colors.liveMuted} style={styles.center}>Target T{instruction.opponent} · {targetName(instruction.opponent)}</Copy>
        )}
      </Page>
      <Modal visible={confirmation} animationType="none" transparent onRequestClose={onDismiss}>
        <View style={styles.scrim}>
          <View accessibilityViewIsModal style={styles.dialog}>
            <Copy variant="section" heading>Stop this session?</Copy>
            <Copy color={colors.muted}>Your finished timed repetitions will be recorded.</Copy>
            <Button label="Keep practising" onPress={onDismiss} />
            <Button label="Stop session" onPress={onStop} secondary />
          </View>
        </View>
      </Modal>
    </>
  );
}

export function Summary({ record, onHome, onHistory }: { record: SessionRecord; onHome: () => void; onHistory: () => void }) {
  const complete = record.status === 'complete';
  return (
    <Page footer={<Button label="Back to home" icon="arrow" onPress={onHome} />}>
      <View style={styles.resultHero}>
        <View style={styles.resultIcon}><Icon name={complete ? 'check' : 'stop'} size={30} /></View>
        <Copy variant="title" heading color={colors.canvas}>{complete ? 'Practice complete' : 'Practice stopped'}</Copy>
        <Copy color={colors.liveMuted}>{practiceName(record.plan)}</Copy>
      </View>
      <Panel>
        <View style={styles.resultRow}>
          <View style={styles.flex}><Copy variant="title">{record.timedReps}/{record.plan.reps}</Copy><Copy variant="small" color={colors.muted}>App-timed repetitions</Copy></View>
          <View style={styles.flex}><Copy variant="title">{clockText(record.seconds)}</Copy><Copy variant="small" color={colors.muted}>Session time</Copy></View>
        </View>
      </Panel>
      <Panel>
        <Copy variant="card" heading>Shots in your plan</Copy>
        <Copy color={colors.muted}>{record.plan.shots.join(' · ')}</Copy>
      </Panel>
      <Button label="View session history" secondary icon="chevron" onPress={onHistory} />
    </Page>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  phase: { gap: 3, flex: 1 },
  instruction: { alignItems: 'center', gap: 3 },
  center: { textAlign: 'center' },
  dial: { width: 176, height: 176, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: colors.scrim },
  dialog: { backgroundColor: colors.paper, padding: 20, borderRadius: 18, gap: 10, width: '100%', maxWidth: 420 },
  resultHero: { backgroundColor: colors.live, borderRadius: 24, padding: 22, gap: 10, marginTop: 12 },
  resultIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, marginBottom: 8 },
  resultRow: { flexDirection: 'row', gap: 16 },
});

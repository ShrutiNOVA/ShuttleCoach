import { useCallback, useEffect, useReducer, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { cue, primeAudio, stopSpeech } from '@/features/practice/audio';
import { advance, clockReducer, toRecord } from '@/features/practice/clock';
import { useJournal } from '@/features/practice/JournalContext';
import { Live } from '@/features/practice/Live';
import { initialPlan, makeCues, movementName, targetName, type PracticePlan, type SessionRecord } from '@/features/practice/model';
import { Setup, setupStepCount } from '@/features/practice/Setup';

import { Copy, Page } from '@/components/journal/Primitives';
import { Debrief } from '@/features/practice/debrief/Debrief';

export default function PracticeScreen() {
  const { repeat } = useLocalSearchParams<{ repeat?: string }>();
  const { loaded, records } = useJournal();
  if (repeat && !loaded) return <Page><Copy>Loading practice settings…</Copy></Page>;
  const seed = records.find(({ id }) => id === repeat)?.plan ?? initialPlan;
  return <PracticeFlow key={repeat ?? 'new'} seed={seed} />;
}

function PracticeFlow({ seed }: { seed: PracticePlan }) {
  const navigation = useNavigation();
  const { preferences, saveRecord } = useJournal();
  const [step, setStep] = useState(1);
  const [plan, setPlan] = useState(seed);
  const [session, dispatch] = useReducer(clockReducer, null);
  const [stoppedRecord, setStoppedRecord] = useState<SessionRecord | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [wasPaused, setWasPaused] = useState(false);
  const [audioOverride, setAudioOverride] = useState<boolean | null>(null);
  const [systemReduced, setSystemReduced] = useState(true);
  const muted = audioOverride === null ? !preferences.cadence && !preferences.voice : !audioOverride;
  const voice = !muted && (preferences.voice || (!preferences.cadence && audioOverride === true));
  const cadence = !muted && preferences.cadence;
  const completeRecord = session?.phase === 'complete' ? toRecord(session) : null;
  const phase = session?.phase;
  const paused = session?.paused;
  const rep = session?.rep ?? 0;
  const sessionId = session?.id;
  const liveCue = session?.cues[rep - 1];
  const readySecond = phase === 'ready' && session ? Math.ceil(session.remainingMs / 1000) : 0;

  const pause = useCallback(() => dispatch({ type: 'pause', now: performance.now() }), []);
  const resume = () => dispatch({ type: 'resume', now: performance.now() });

  useEffect(() => {
    let subscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (subscribed) setSystemReduced(value);
    }).catch(() => undefined);
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { subscribed = false; change.remove(); };
  }, []);

  useEffect(() => {
    if (!phase || phase === 'complete' || paused) return;
    const timer = setInterval(() => dispatch({ type: 'tick', now: performance.now() }), 80);
    return () => clearInterval(timer);
  }, [phase, paused]);

  useEffect(() => {
    const change = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        pause();
        stopSpeech();
      }
    });
    return () => change.remove();
  }, [pause]);

  useFocusEffect(useCallback(() => () => {
    pause();
    stopSpeech();
  }, [pause]));

  useEffect(() => {
    if (!phase || paused) {
      stopSpeech();
      return;
    }
    const text = phase === 'ready' ? String(readySecond)
      : phase === 'recovery' ? 'Return to centre'
      : phase === 'complete' ? 'Practice complete'
      : liveCue ? `${movementName(liveCue.player)}. ${liveCue.shot}. Target ${targetName(liveCue.opponent)}.` : '';
    const tone = phase === 'recovery' ? 480 : phase === 'ready' ? 750 : phase === 'complete' ? 1150 : 960;
    cue({ text, tone: cadence ? tone : undefined, voice, haptic: preferences.haptics && phase !== 'ready' });
  }, [phase, paused, cadence, voice, preferences.haptics, liveCue, readySecond]);

  useEffect(() => {
    if (phase === 'active' && sessionId && !paused) dispatch({ type: 'issueCue', id: sessionId, rep });
  }, [phase, sessionId, rep, paused]);

  useEffect(() => {
    if (session?.phase === 'complete') saveRecord(toRecord(session));
  }, [session, saveRecord]);

  const stop = () => {
    if (session && session.phase !== 'ready') {
      const record = toRecord(session.paused ? session : advance(session, performance.now()));
      saveRecord(record);
      setStoppedRecord(record);
    }
    dispatch({ type: 'reset' });
    setConfirmStop(false);
    stopSpeech();
  };

  const requestStop = useCallback(() => {
    setWasPaused(Boolean(paused));
    pause();
    setConfirmStop(true);
  }, [pause, paused]);

  const closeConfirmation = () => {
    setConfirmStop(false);
    if (!wasPaused) resume();
  };

  const back = useCallback(() => {
    if (phase === 'ready') {
      dispatch({ type: 'reset' });
      stopSpeech();
    } else if (phase && phase !== 'complete') {
      requestStop();
    } else if (step > 1 && phase !== 'complete' && !stoppedRecord) {
      setStep((current) => current - 1);
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      router.replace('/');
    }
  }, [phase, step, requestStop, navigation, stoppedRecord]);

  usePreventRemove((phase === 'ready' || phase === 'active' || phase === 'recovery' || (step > 1 && !phase && !stoppedRecord)), () => {
    back();
  });

  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  }, [back]));

  const next = () => {
    if (step < setupStepCount) {
      setStep(step + 1);
      return;
    }
    const cues = makeCues(plan);
    if (!cues.length) return;
    if (cadence) primeAudio();
    const date = new Date().toISOString();
    dispatch({ type: 'start', plan, cues, now: performance.now(), date, id: `${date}-${Math.random().toString(36).slice(2, 8)}` });
  };

  const summary = stoppedRecord ?? completeRecord;
  if (summary) {
    return <Debrief key={summary.id} record={summary} onHome={() => router.replace('/')} onHistory={() => router.replace('/history')}
      onTrain={() => {
        setPlan(summary.plan);
        setStep(1);
        setStoppedRecord(null);
        dispatch({ type: 'reset' });
      }} />;
  }

  const toggleAudio = () => {
    if (muted) primeAudio();
    else stopSpeech();
    setAudioOverride(muted);
  };

  if (session) {
    return <Live session={session} muted={muted} onMute={toggleAudio} onPause={paused ? resume : pause}
      onStopRequest={requestStop} onStop={stop} confirmation={confirmStop} onDismiss={closeConfirmation}
      reduced={systemReduced || preferences.reduceMotion} />;
  }
  return <Setup step={step} plan={plan} onChange={(patch) => setPlan((current) => ({ ...current, ...patch }))}
    onBack={back}
    onNext={next} muted={muted} onMute={toggleAudio} reduced={systemReduced || preferences.reduceMotion} />;
}

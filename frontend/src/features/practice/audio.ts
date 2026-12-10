import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let context: AudioContext | undefined;
let speechRequest = 0;

export function primeAudio() {
  if (Platform.OS !== 'web' || typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
  } catch {
    // Audio may be unavailable. Visual cues continue.
  }
}

export function cue({ text, tone, voice, haptic }: {
  text: string; tone?: number; voice: boolean; haptic: boolean;
}) {
  if (voice) {
    const request = ++speechRequest;
    void Speech.stop().catch(() => undefined).then(() => {
      if (request === speechRequest) Speech.speak(text, { rate: 1.08 });
    }).catch(() => undefined);
  }
  if (haptic) selectionHaptic();
  if (!context || !tone || context.state !== 'running') return;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  const start = context.currentTime;
  oscillator.frequency.value = tone;
  volume.gain.setValueAtTime(0.21, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.16);
}

export function selectionHaptic() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

export function stopSpeech() {
  speechRequest += 1;
  void Speech.stop().catch(() => undefined);
}

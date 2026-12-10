import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PaceFeedback, SessionRecord } from './model';

const key = 'shuttlecoach:journal:v1';

const defaults = {
  cadence: true, voice: true, haptics: true, reduceMotion: false, highContrast: false,
  goal: 5, perspective: 'player' as 'player' | 'coach',
};

type Preferences = typeof defaults;
type Journal = { preferences: Preferences; records: SessionRecord[] };

const empty: Journal = { preferences: defaults, records: [] };

type JournalContextValue = Journal & {
  loaded: boolean;
  storageError: boolean;
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  saveRecord: (record: SessionRecord) => void;
  setPace: (id: string, pace: PaceFeedback | undefined) => void;
};

const JournalContext = createContext<JournalContextValue | null>(null);

export function JournalProvider({ children }: { children: ReactNode }) {
  const [journal, setJournal] = useState(empty);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const canWrite = useRef(true);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(key).then((raw) => {
      if (!mounted || !raw) return;
      const saved = JSON.parse(raw) as Journal;
      if (!saved || typeof saved.preferences !== 'object' || !Array.isArray(saved.records) ||
          saved.records.some((record) => !record?.id || !Number.isFinite(Date.parse(record.date)) || !Array.isArray(record.plan?.shots))) {
        throw new Error('Invalid session journal');
      }
      setJournal((current) => ({
        preferences: current.preferences === defaults ? { ...defaults, ...saved.preferences } : current.preferences,
        records: [...current.records, ...saved.records.filter((record) => !current.records.some(({ id }) => id === record.id))],
      }));
    }).catch(() => {
      canWrite.current = false;
      if (mounted) setStorageError(true);
    }).finally(() => {
      if (mounted) setLoaded(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!loaded || !canWrite.current) return;
    const snapshot = JSON.stringify(journal);
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, snapshot))
      .then(() => setStorageError(false)).catch(() => setStorageError(true));
  }, [journal, loaded]);

  const setPreference = useCallback(<K extends keyof Preferences,>(name: K, value: Preferences[K]) => {
    setJournal((current) => ({ ...current, preferences: { ...current.preferences, [name]: value } }));
  }, []);

  const saveRecord = useCallback((record: SessionRecord) => {
    setJournal((current) => current.records.some(({ id }) => id === record.id)
      ? current : { ...current, records: [record, ...current.records] });
  }, []);

  const setPace = useCallback((id: string, pace: PaceFeedback | undefined) => {
    setJournal((current) => ({
      ...current,
      records: current.records.map((record) => record.id === id ? { ...record, pace } : record),
    }));
  }, []);

  const value = useMemo(() => ({ ...journal, loaded, storageError, setPreference, saveRecord, setPace }),
    [journal, loaded, storageError, setPreference, saveRecord, setPace]);

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal() {
  const value = useContext(JournalContext);
  if (!value) throw new Error('JournalProvider is required');
  return value;
}

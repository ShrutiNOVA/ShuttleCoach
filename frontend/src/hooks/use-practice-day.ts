import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

export function usePracticeDay() {
  const [today, setToday] = useState(() => new Date());

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;

    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      setToday((previous) => previous.toDateString() === now.toDateString() ? previous : now);
      timer = setTimeout(refresh, nextMidnight.getTime() - now.getTime() + 30);
    }

    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription?.remove();
    };
  }, []));

  return today;
}

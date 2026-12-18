import { AppState, Linking, NativeModules, Platform } from 'react-native';
import { useEffect } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';
import { settings } from './database';
import type { Draft } from './model';
import { workoutActivity } from './workoutActivity';
import { onRestAlert, syncRestAlert } from './restAlert';

const activity = Platform.OS === 'ios' ? NativeModules.WorkoutActivity : null;

export function syncActivity(draft: Draft | null) {
  syncRestAlert(draft?.restUntil ?? 0);
  activity?.sync(JSON.stringify(draft && workoutActivity(draft)));
}

export function useWorkoutActivity(db: SQLiteDatabase, resume: () => void) {
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const refresh = () => syncActivity(settings(db).draft);
    refresh();
    const unsubscribe = onRestAlert(until => {
      if (settings(db).draft?.restUntil === until) resume();
    });
    if (!activity) return unsubscribe;
    const handleURL = (url?: string | null) => {
      if (url === 'cz.osobni.slopgym://workout' && settings(db).draft) resume();
    };
    const state = AppState.addEventListener('change', status => {
      // Also refresh on the way out if rest expired while the app was open.
      if (status === 'active' || status === 'inactive') refresh();
    });
    const links = Linking.addEventListener('url', event => handleURL(event.url));
    Linking.getInitialURL().then(handleURL);
    return () => {
      unsubscribe();
      state.remove();
      links.remove();
    };
  }, [db, resume]);
}

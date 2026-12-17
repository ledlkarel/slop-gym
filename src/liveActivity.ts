import { AppState, Linking, NativeModules, Platform } from 'react-native';
import { useEffect } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';
import { settings } from './database';
import type { Draft } from './model';
import { workoutActivity } from './workoutActivity';

const activity = Platform.OS === 'ios' ? NativeModules.WorkoutActivity : null;

export function syncActivity(draft: Draft | null) {
  activity?.sync(JSON.stringify(draft && workoutActivity(draft)));
}

export function useWorkoutActivity(db: SQLiteDatabase, resume: () => void) {
  useEffect(() => {
    if (!activity) return;
    const refresh = () => syncActivity(settings(db).draft);
    const handleURL = (url?: string | null) => {
      if (url === 'cz.osobni.slopgym://workout' && settings(db).draft) resume();
    };
    refresh();
    const state = AppState.addEventListener('change', status => {
      // Also refresh on the way out if rest expired while the app was open.
      if (status === 'active' || status === 'inactive') refresh();
    });
    const links = Linking.addEventListener('url', event => handleURL(event.url));
    Linking.getInitialURL().then(handleURL);
    return () => {
      state.remove();
      links.remove();
    };
  }, [db, resume]);
}

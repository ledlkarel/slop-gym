import { registerRootComponent } from 'expo';
import App from './App';

// Expo handles the root URL before the SQLite header middleware runs.
if (process.env.EXPO_OS === 'web' && __DEV__ && location.pathname === '/' && !crossOriginIsolated) {
  location.replace('/app');
} else {
  registerRootComponent(App);
}

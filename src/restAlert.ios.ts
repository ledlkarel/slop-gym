import * as Notifications from 'expo-notifications';

const identifier = 'slop-gym.rest-ended';
let deadline: number | undefined;
let pending = Promise.resolve();

// Only the visual reminder belongs to iOS notifications. RestChime plays media.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldShowBanner: false,
    shouldShowList: false,
    shouldSetBadge: false,
  }),
});

export function onRestAlert(open: (until: number) => void) {
  function handle(response: Notifications.NotificationResponse | null) {
    const request = response?.notification.request;
    const until = request?.content.data?.restUntil;
    if (request?.identifier === identifier && typeof until === 'number') open(until);
  }
  const listener = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => {
    listener.remove();
    deadline = undefined;
  };
}

export function syncRestAlert(until: number) {
  if (deadline === until) return;
  deadline = until;
  // Serialize replacements so a late permission response can't undo Skip or Finish.
  pending = pending.then(async () => {
    if (deadline !== until) return;
    await Notifications.cancelScheduledNotificationAsync(identifier);
    await Notifications.dismissNotificationAsync(identifier);
    if (until <= Date.now()) return;

    let permission = await Notifications.getPermissionsAsync();
    if (permission.ios?.status === Notifications.IosAuthorizationStatus.NOT_DETERMINED) {
      permission = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true } });
    }
    const seconds = (until - Date.now()) / 1000;
    if (!permission.granted || deadline !== until || seconds <= 0) return;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { body: 'Rest complete', sound: false, data: { restUntil: until } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
    });
  }).catch(error => {
    if (deadline === until) deadline = undefined;
    console.warn('Could not update rest alert', error);
  });
}

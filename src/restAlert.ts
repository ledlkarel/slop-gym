// The web preview has no iOS notification scheduler.
export function syncRestAlert(_until: number) {}
export function onRestAlert(_open: (until: number) => void) {
  return () => {};
}

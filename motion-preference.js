export function createMotionPreference(name) {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection?.saveData);
  const key = 'abad3v:motion:' + name;
  let savedPause = false;

  try {
    savedPause = sessionStorage.getItem(key) === 'paused';
  } catch {
    // The pause control remains available when browser storage is blocked.
  }

  let paused = savedPause || media.matches || saveData;

  return {
    get paused() { return paused; },
    toggle() {
      paused = !paused;
      savedPause = paused;
      try {
        if (savedPause) sessionStorage.setItem(key, 'paused');
        else sessionStorage.removeItem(key);
      } catch {
        // A storage failure only affects subsequent page loads.
      }
    },
    onSystemChange(update) {
      media.addEventListener?.('change', event => {
        paused = savedPause || event.matches || saveData;
        update();
      });
    },
  };
}

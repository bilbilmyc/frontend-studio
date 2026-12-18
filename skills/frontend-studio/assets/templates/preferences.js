/** Optional browser module. The first allowed value is the default. */
export function createPreferences({
  storageKey, root = document.documentElement,
  languages = ['zh-CN'], modes = ['light']
}) {
  if (!storageKey || !languages.length || !modes.length ||
      !languages.every(x => ['zh-CN', 'en'].includes(x)) ||
      !modes.every(x => ['light', 'dark', 'system'].includes(x))) {
    throw new TypeError('Supply an app-specific storageKey and supported languages and modes');
  }
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* optional storage */ }
  const listeners = new Set();
  let state = {
    language: languages.includes(saved?.language) ? saved.language : languages[0],
    mode: modes.includes(saved?.mode) ? saved.mode : modes[0]
  };
  function apply() {
    root.lang = state.language;
    root.dataset.theme = state.mode;
  }
  apply();
  return {
    read: () => ({ ...state }),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    change({ language = state.language, mode = state.mode }) {
      if (!languages.includes(language) || !modes.includes(mode)) throw new RangeError('Unsupported preference');
      state = { language, mode };
      apply();
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* session only */ }
      for (const fn of listeners) fn({ ...state });
    }
  };
}

import { useEffect, useSyncExternalStore } from 'react';
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('nurseon-theme', callback);
  return () => { window.removeEventListener('storage', callback); window.removeEventListener('nurseon-theme', callback); };
}
function snapshot() { return localStorage.getItem('theme') === 'dark'; }
export function useTheme() {
  const darkMode = useSyncExternalStore(subscribe, snapshot, () => false);
  useEffect(() => { document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'; }, [darkMode]);
  const setTheme = (dark: boolean) => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
    window.dispatchEvent(new Event('nurseon-theme'));
  };
  return { darkMode, setTheme, toggleTheme: () => setTheme(!darkMode) };
}

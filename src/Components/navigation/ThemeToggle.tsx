import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { IconButton } from '../ui/Button';

export function ThemeToggle({ segmented = false }: { segmented?: boolean }) {
  const { darkMode, toggleTheme } = useTheme();
  if (segmented) return <div className="theme-switch" role="group" aria-label="Color theme"><button aria-label="Use light mode" aria-pressed={!darkMode} onClick={() => { if (darkMode) toggleTheme(); }}><Sun size={18}/></button><button aria-label="Use dark mode" aria-pressed={darkMode} onClick={() => { if (!darkMode) toggleTheme(); }}><Moon size={18}/></button></div>;
  return (
    <IconButton label={darkMode ? 'Use light mode' : 'Use dark mode'} onClick={toggleTheme}>
      {darkMode ? <Sun /> : <Moon />}
    </IconButton>
  );
}

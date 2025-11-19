import { useTheme } from "../hooks/useTheme";
import { Sun, Moon } from "lucide-react";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      className="p-3 rounded-xl glass-strong hover:scale-110 transition-all duration-300 border border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-blue-400 shadow-lg"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      type="button"
    >
      {theme === "dark" ? (
        <Sun className="w-6 h-6 text-amber-400" />
      ) : (
        <Moon className="w-6 h-6 text-indigo-600" />
      )}
    </button>
  );
}

export default ThemeToggle;

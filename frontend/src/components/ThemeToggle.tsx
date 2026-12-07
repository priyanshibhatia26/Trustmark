import { Sun, Moon, Laptop } from "lucide-react";
import { useTrustMark, type ThemeMode } from "../context/TrustMarkContext";

export function ThemeToggle() {
  const { theme, setTheme } = useTrustMark();

  const options: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
    { mode: "light", label: "Light", icon: Sun },
    { mode: "dark", label: "Dark", icon: Moon },
    { mode: "system", label: "Auto", icon: Laptop },
  ];

  return (
    <div className="theme-toggle-box" role="radiogroup" aria-label="Theme selector">
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = theme === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            className={`theme-toggle-btn ${isActive ? "active" : ""}`}
            onClick={() => setTheme(opt.mode)}
            title={`Switch to ${opt.label} mode`}
            aria-checked={isActive}
            role="radio"
          >
            <Icon size={14} />
            <span className="theme-toggle-text">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

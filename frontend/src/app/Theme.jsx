import React, { useLayoutEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "../components/common/Controls.jsx";
const key = "pd.theme";
function readTheme() {
  try {
    return localStorage.getItem(key) === "midnight" ? "midnight" : "day";
  } catch {
    return "day";
  }
}
export function ThemeButton() {
  const [theme, setTheme] = useState(readTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(key, theme);
    } catch {
      /* visit-only selection */
    }
  }, [theme]);
  const day = theme === "day";
  return (
    <IconButton
      label={day ? "Switch to Midnight" : "Switch to Day"}
      icon={day ? Moon : Sun}
      onClick={() => setTheme(day ? "midnight" : "day")}
    />
  );
}

"use client";

import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";
const preferenceKey = "performance-lab-theme";
const themeEvent = "performance-lab-theme-change";
const getTheme = (): Theme => document.documentElement.dataset.theme === "light" ? "light" : "dark";
const serverTheme = (): Theme => "dark";

function subscribe(listener: () => void) {
  window.addEventListener(themeEvent, listener);
  const syncPreference = (event: StorageEvent) => {
    if (event.key !== preferenceKey && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue === "light" ? "light" : "dark";
    listener();
  };
  window.addEventListener("storage", syncPreference);
  return () => {
    window.removeEventListener(themeEvent, listener);
    window.removeEventListener("storage", syncPreference);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, serverTheme);
  function toggleTheme() {
    const next = getTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(preferenceKey, next); } catch { /* Keep the current tab usable when storage is unavailable. */ }
    window.dispatchEvent(new Event(themeEvent));
  }
  return <button className="theme-toggle" type="button" aria-label={`${theme === "dark" ? "라이트" : "다크"} 모드로 전환`} onClick={toggleTheme}>{theme === "dark" ? "라이트 모드" : "다크 모드"}</button>;
}

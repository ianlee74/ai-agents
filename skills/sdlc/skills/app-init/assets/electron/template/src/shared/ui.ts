/**
 * Everything a user can see by name: pages and Settings sections. The UI takes its labels from
 * here, and test/user-guide.test.ts fails when one of them isn't in docs/USER-GUIDE.md. Add every
 * new page, Settings section or other named place a user can go to this file.
 */
export const PAGES = [
  { id: "home", label: "Home" },
  { id: "settings", label: "Settings" },
  { id: "help", label: "Help" },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

export const SETTINGS_SECTIONS = [
  { id: "appearance", label: "Appearance" },
  { id: "ai", label: "AI providers" },
  { id: "updates", label: "Updates" },
  { id: "about", label: "About" },
] as const;

/** Other labels the guide must use exactly as the UI shows them (buttons, panels). */
export const NAMED_CONTROLS = [
@@if assistant@@
  "Assistant",
@@endif@@
  "Theme",
  "System default",
  "Check for updates",
] as const;

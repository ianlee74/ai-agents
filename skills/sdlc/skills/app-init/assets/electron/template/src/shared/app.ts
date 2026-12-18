/** Facts about the app that both processes need. */
export const APP = {
  name: "@@APP_NAME@@",
  /** owner/name of the GitHub repo. */
  repo: "@@OWNER@@/@@APP_SLUG@@",
  /**
   * Whether installed copies update themselves from GitHub Releases. Off for apps whose repo is
   * private: their releases can't be read without a token, so they are installed by hand.
   */
  autoUpdate: @@AUTO_UPDATE@@,
  /** Whether the Assistant panel (answers questions from the user guide) is built in. */
  assistant: @@ASSISTANT@@,
  /** The theme a new install starts with; users change it in Settings > Appearance. */
  defaultTheme: "@@DEFAULT_THEME@@" as "system" | "light" | "dark",
} as const;

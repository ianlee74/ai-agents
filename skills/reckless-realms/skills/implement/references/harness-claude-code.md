# Claude Code notes for `implement`

- **Base skill:** load it with the Skill tool (`sdlc:implement-issue`) and read its own
  `references/harness-claude-code.md` for renaming the session and asking at the gates.
- **Session name (difference 1):** in the desktop app, load `mcp__ccd_session_mgmt__get_session`
  with ToolSearch and call it with `session_id: "self"`. Its `title` is the session name. Read it
  right before each launch, since the session may have been renamed since. In a plain CLI session
  there is no title; use the branch or worktree's short name.
- **Setting the variable:** with the Bash tool, prefix the command
  (`RR_WINDOW_LABEL='#238: Dev launcher' npm run play -- …`). With PowerShell, set it and launch in
  one command so it doesn't leak into later launches:
  `$env:RR_WINDOW_LABEL='#238: Dev launcher'; npm run play -- …; Remove-Item Env:RR_WINDOW_LABEL`.
  For a long-running background launch, prefer the Bash prefix form, which needs no cleanup.
- **Reading it back:** `powershell -NoProfile -Command "(Get-Process -Id <pid>).MainWindowTitle"`.

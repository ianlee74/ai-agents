# sdlc

Skills for the software development lifecycle. The skills follow the open
[Agent Skills](https://agentskills.io/specification) format, and this folder is also a Claude Code
plugin.

## Skills

### app-init

Starts a new app on a standard foundation ("new app called Ledger", "set up a new Electron app").
It interviews you one topic at a time:

- the name;
- whether the repo is public or private, and whether it's open source (it never assumes either);
- which AI providers to offer, and whether to include an in-app Assistant;
- a quiz about the UI you have in mind.

Then it scaffolds the app, shows you screenshots, and, once you confirm, creates and configures
the GitHub repo.

- **Electron for now:** electron-vite, React and TypeScript, with installers for Windows, macOS
  and Linux. Templates live in [`skills/app-init/assets/`](skills/app-init/assets/), so other
  types (web) can sit beside it later.
- **AI built in:** a provider layer covering Anthropic, OpenAI, Ollama, Claude Code and Codex
  (whichever you pick), with keys encrypted by the OS, a Settings page, and one `chat()` call for
  features to use.
- **Its own look:** the quiz becomes `docs/UI-STANDARDS.md` and design tokens in code.
- **Docs agents work from:** `AGENTS.md` is the only agent rules file (no `CLAUDE.md`). There's
  also a user guide shown in the app, plus architecture, spec, AI, releasing and decision records.
  Tests fail on broken doc links, on a user-guide gap, or if a `CLAUDE.md` appears.
- **Releases:**
  - Public apps release automatically when changes merge to main. The version comes from PR
    titles or `release:*` labels. Windows and Linux copies update themselves; macOS links to the
    download until it's signed.
  - Private apps release by hand.
  - Every app has `npm run release`.
- **GitHub set up:** the SDLC and release labels, Dependabot, and protection on main requiring CI.

Two Node scripts do the mechanical work: `scaffold.mjs` (templates plus your answers make the
app) and `github-setup.mjs` (labels and repo settings; safe to re-run, `--dry-run` to preview).
Requires Node.js 24+, `git`, and `gh` signed in.

### implement-issue

Works a GitHub issue from number to finished change ("implement 123", "work on ticket 123"): finds
and claims it, renames the session to `#123: title`, investigates and proposes a solution, then
stops for approval. Once approved it pulls in the latest default branch, rechecks anything that
affects, builds, and stops again to ask whether you want to test it or PR it (through `ship`).

### ship

The closing routine for a coding session: commit → PR → merge → clean up → archive. Ask for any
subset in a few words ("PR it", "PR & merge", "merged. clean up then archive") and it does exactly
those steps, in order.

- **Never pushes onto a finished PR.** Before committing it checks the branch's PRs; if they're all
  merged or closed, it moves the work (commits and uncommitted changes) to a fresh branch cut from
  the default branch and opens a new PR.
- **Syncs with the base branch** before opening and before merging, so conflicts surface locally,
  and resolves them.
- **Merges with merge commits** once CI passes, or turns on auto-merge / auto-fix instead.
- **Cleans up after the merge**: removes the session's worktrees, deletes the local and remote
  branch, fast-forwards the main checkout, and keeps (and reports) anything with unmerged or
  uncommitted work.

Two PowerShell scripts in [`skills/ship/scripts/`](skills/ship/scripts/) do the git work:
`pr-state.ps1` (the branch's PR state, and moving work off a finished PR) and
`post-merge-cleanup.ps1` (branch and worktree hygiene; `-DryRun` shows the plan).

Requires `git`, the [GitHub CLI](https://cli.github.com/) (`gh`, signed in), and PowerShell 7
(`pwsh`). The archive, PR-binding and host-sync steps use the Claude desktop app's tools; in other
harnesses it falls back to plain `git` / `gh`.

## Install

### Claude Code

From GitHub:

```bash
claude plugin marketplace add ianlee74/ai-agents
claude plugin install sdlc@ianlee74-ai-agents
```

From a local clone, use the clone's path in place of `ianlee74/ai-agents`. Restart Claude Code, then
say "PR it" or run `/sdlc:ship`, or say "start a new app" or run `/sdlc:app-init`.

### Other harnesses

Copy or symlink `skills/app-init/`, `skills/implement-issue/` and `skills/ship/` into the directory your harness loads Agent Skills from (see its
documentation), keeping each skill's `scripts/`, `references/` or `assets/` folder alongside its `SKILL.md`.

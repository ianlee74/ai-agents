---
name: app-init
description: "Start a new application from the standard foundation: interview the user one topic at a time (name, public or private repo, open source or not, AI providers, an in-app Assistant, and a quiz about the UI they have in mind), then scaffold the app (Electron for now) with AI provider settings, the standard docs (AGENTS.md, architecture, UI standards, user guide, spec, AI, releasing, decisions), doc and agent-rule checks, CI, auto-updating GitHub releases for public apps, and a local release script; then create and configure its GitHub repo. Use whenever the user wants to create, start, scaffold, bootstrap or set up a new app, desktop app, Electron app or project ('new app called X', 'app-init', 'set up a new Electron app', 'start a project for…'), even without naming the skill. Not for adding features to an existing app."
---

# App init

Creates a new app on the standard foundation, so every app shares one build, release and docs
setup while keeping its own look. App types: **Electron** (desktop) today. Each type is a folder in
`assets/` plus a reference file; others, such as web, can be added beside them.

What the user gets:

- A working app: TypeScript, React, electron-vite, a Settings page with the AI providers they chose,
  keys encrypted by the OS, Help showing the user guide, and an optional Assistant panel.
- Its own UI standard (`docs/UI-STANDARDS.md` and design tokens in `tokens.css`), from the quiz.
- The standard docs, written for AI agents to work from: `AGENTS.md` (the only agent rules file),
  `README.md`, and `docs/` ARCHITECTURE, UI-STANDARDS, USER-GUIDE, SPEC, AI, RELEASING and
  decisions, plus CHANGELOG, and SECURITY, CONTRIBUTING and LICENSE where they apply.
- Tests that keep it honest: doc links, user-guide coverage, no `CLAUDE.md`, the AI layer and
  release planning. Also a Playwright smoke test that screenshots every page.
- CI on every pull request. Public apps also get automatic releases on merge to main (Windows,
  macOS, Linux) that installed copies update from. Every app gets `npm run release` for releasing
  by hand.
- A GitHub repo with the SDLC and release labels, protection on main, and security settings.

Two rules matter most:

1. **Ask, don't assume.** Never assume an app is public or open source, which providers it uses,
   or what it should look like. Ask one topic at a time and wait for each answer.
2. **Nothing leaves the computer until the user confirms.** Creating the repo, pushing, and the
   first release all go out to GitHub. Show the full summary and get a clear yes before step 5,
   and ask again before the first release.

In Claude Code, read [references/harness-claude-code.md](references/harness-claude-code.md) for
the tools to ask questions and show the user mockups.

## 1. Preflight

Check, and tell the user what's missing before going further:

- `node --version` is the current Node LTS (26 as of this writing) or later; `git` and `gh` are installed, and `gh auth status` is signed in.
  The repo setup needs admin rights on the chosen owner.
- Where the app goes: ask for the parent folder (suggest the one their other repos live in). The
  app's folder must not exist yet, or be empty.
- The type: Electron is the only one so far. If they ask for another (web, mobile), say it isn't
  built yet and offer Electron or stopping.

## 2. Interview

One topic per message. Offer sensible defaults so a quick answer is easy, but don't fill in an
answer the user hasn't given. Record the answers in an answers file as you go: its format is in
[references/answers.md](references/answers.md). Keep the file in a scratch folder, not in the new
app.

1. **Identity:** the app's name, a one-sentence description, the repo name (suggest the name in
   lower-case-dashes), and the owner (their account, or an organization from
   `gh api user/orgs -q '.[].login'`). Also the author or copyright holder, suggesting the `gh`
   account's name.
2. **Repo and license:** public or private? If public, open source? Explain what each choice
   means:
   - **Public and open source:** MIT license, plus CONTRIBUTING and SECURITY files.
   - **Public, not open source:** anyone can see the code, but there's no license, so all rights
     are reserved.
   - **Private:** no license. There's also no release pipeline and no self-updating, because a
     private repo's releases can't be read by installed apps without building in a token. They
     release by hand with `npm run release`.
3. **AI:** which providers: Anthropic API, OpenAI API, Ollama (local), Claude subscription (via
   Claude Code), ChatGPT subscription (via Codex). Then the default provider, any model to use
   instead of the defaults in [references/answers.md](references/answers.md), and whether the app
   gets the **Assistant** panel that answers questions from the user guide.
4. **UI quiz:** follow [references/ui-interview.md](references/ui-interview.md). It covers the
   feel, references, theme, color, type, density, shape, navigation, motion and voice. Show
   swatches or a quick mockup when that helps them choose. The answers become the tokens in the
   answers file and the prose of `docs/UI-STANDARDS.md`.
5. **What it's for:** who uses it, the main jobs it does, and what it deliberately won't do. This
   goes into `docs/SPEC.md`. A few lines is enough.

## 3. Confirm

Show one summary covering everything above, plus what will happen:

- The folder it will be created in.
- The exact `owner/repo` it will create, public or private.
- The license.
- Which workflows it gets.
- That the GitHub setup will add labels and protect main.

Ask for a yes. Change anything they correct and show the summary again. Don't create anything
until they say yes.

## 4. Scaffold and check

1. Run the scaffold script from this skill's folder:

   ```bash
   node <skill>/scripts/scaffold.mjs --answers <answers.json> --out <parent>/<repo> --type electron
   ```

   It fills every placeholder and leaves out files that don't apply, such as the release
   workflows for private apps. It lists the docs with `<!-- app-init: … -->` sections left to
   write.
2. Write those sections from the interview: `docs/UI-STANDARDS.md` (character, type scale, shape,
   layout, components, voice) and `docs/SPEC.md` (purpose). Replace each marker with real text.
   When you finish, no `<!-- app-init:` may remain anywhere (`grep -r "app-init:" docs`).
3. If the quiz settled things the tokens don't capture, such as a different navigation layout or
   the icon set, change `src/renderer/styles/app.css` and `App.tsx` to match. Keep values in
   `tokens.css`. If they described an icon, redraw `build/icon.svg`.
4. Bring every dependency to its latest version. The versions in the template are only the
   ones that were current when the template was last touched; a new app starts on what's
   current today. In the new folder:
   - `npx npm-check-updates@latest -u` raises every entry in `package.json`, majors included
     (pinned ones such as `electron` stay pinned, at the new version).
   - Look up the latest release of each GitHub Action the workflows use
     (`gh api repos/<owner>/<action>/releases/latest --jq .tag_name`, then
     `gh api repos/<owner>/<action>/commits/<tag> --jq .sha`) and update both the pinned SHA and
     the `# vX.Y.Z` comment. Set `node-version` in the workflows to the current Node LTS major,
     keep `@types/node` on that same major (npm-check-updates may raise it past it), and set
     `engines.node` in `package.json` to `>=` that major.
   - Read the release notes of anything that moved a major version, since a major can need code
     changes.
   Then run `npm install`, `npm run icon`, `npm run typecheck`, `npm test` and `npm run e2e`. Fix
   anything that fails by updating the code, not by going back to an older version. Hold a
   package back only when there's no reasonable fix today (say, a new major that another
   dependency doesn't support yet). Pin it at the newest version that works, and tell the user
   which package, why, and the version it's held at. A fix every app would need belongs in the
   template too (step 8), and so do the new versions, so the next app starts closer to current.
5. Look at the screenshots in `e2e/screenshots/` against the quiz answers, and show them to the
   user. Adjust the tokens until they say it's right.
6. `git init -b main`, then commit everything as `chore: app foundation from app-init`. `chore:`
   means this commit never releases on its own.

See [references/electron.md](references/electron.md) for what's in the Electron template, and why.

## 5. Create the GitHub repo

Only after the yes in step 3:

```bash
gh repo create <owner>/<repo> --<public|private> --description "<description>" --source . --remote origin --push
node <skill>/scripts/github-setup.mjs --repo <owner>/<repo>
```

The setup script creates the 17 labels (SDLC stages, holds and locks, `release:*`,
`dependencies`), sets repo options, turns on Dependabot and, for public repos, private
vulnerability reporting. For public repos it turns on GitHub Pages, which publishes the
placeholder site in `site/` to `https://<owner>.github.io/<repo>/`, and sets that as the repo's
homepage. It also protects main so the `ci` check is required; admins can still
push directly. Each step reports ok, skipped or failed. A free plan can't protect a private
repo's branches, so that step is skipped there: say so, it isn't an error. Run it again after
fixing a failure; it's safe to repeat.

Then check that CI ran on the pushed commit and passed: `gh run list --repo <owner>/<repo> --limit 3`.

## 6. First release (public apps only)

New apps never release on their own: the first push only runs CI. Ask whether to publish 0.1.0
now. If yes:

```bash
gh workflow run release-now.yml --repo <owner>/<repo> --ref main
```

This builds all three platforms, about 15 minutes, and Publish creates the `v0.1.0` release. From
then on, every merge to main that warrants a release ships one. If they'd rather wait, tell them
how to do it later (Actions → Release now → Run workflow). For private apps, explain
`npm run release -- --publish` instead.

## 7. Report

Tell the user:

- Where the app is, and the repo URL.
- What was set up, and which GitHub steps were skipped and why.
- Whether a release is running.
- For public apps, the website URL, and that the site is a placeholder to design later (the
  `<!-- site: … -->` comments in `site/index.html` mark what's left).
- What to do next: build the first real feature, from an issue or directly. `AGENTS.md` is what
  any agent will follow.

## 8. Keep the template healthy

The templates live in `assets/<type>/template/`. When a scaffolded app needs a fix that every app
would need, fix the template as well. Then scaffold a test app into a scratch folder and run
step 4's checks before saying the template is fixed. When step 4 moved dependencies to newer
versions, copy those versions into the template's `package.json` and workflows, and re-run
those checks.

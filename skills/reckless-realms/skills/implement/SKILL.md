---
name: implement
description: "Reckless Realms version of sdlc:implement-issue: work a Reckless-Software/reckless-realms or reckless-realms-content GitHub issue from claim to reviewable change (claim it, rename the session to '#N: title', investigate, propose and wait for a yes, sync with main, build, then test or PR it), with the Reckless Realms rules added, such as labelling every game window it launches with the session's name through RR_WINDOW_LABEL. Use it instead of sdlc:implement-issue whenever the ticket is in a Reckless Realms repo or the session works in a reckless-realms checkout and the user says 'work on ticket 123', 'implement 123', 'work on #123', 'pick up content#12', 'fix #123', or gives a Reckless Realms issue URL to work on, and whenever the supervise-implementation skill briefs a worker. Not for merely reading, summarizing, filing, commenting on or closing a ticket, or for working on or reviewing a PR."
---

# Implement a Reckless Realms issue

This is `sdlc:implement-issue` with Reckless Realms rules on top. Load `sdlc:implement-issue` with
the Skill tool and follow it step by step, including both of its gates, with the differences
below. Where a difference and the base skill disagree, the difference wins. If `sdlc:implement-issue`
isn't installed, say so and stop; don't reconstruct it from memory.

Content tickets (`reckless-realms-content`) title the session `content#<N>: <title>` instead of
`#<N>: <title>`.

## Differences

### 1. Label every game window with the session's name

Whenever this session launches the game, in any step and by any route (`npm run play`,
`npm run client`, `node tools/wb-local.mjs`, the `reckless-realms:test` skill, or a tool that
starts a client), set the `RR_WINDOW_LABEL` environment variable on that launch command, so the
user can tell this session's windows from other sessions'. The game puts it in the window title as
`Reckless Realms · <label> · pid <pid>`. It's only a label: a launch that can't set it still goes
ahead, and the report says why it's missing.

**The label is the session's name.** Get the current title from the harness (see
[references/harness-claude-code.md](references/harness-claude-code.md)); without one, use the
branch or worktree's short name. Then:

- Keep it to **30 characters at most**. If the title is longer, keep the `#<N>` (or `content#<N>`)
  prefix and shorten the rest at a word boundary, dropping filler words first (`#238: Dev client
  launcher keeps RR_WINDOW_LABEL` → `#238: Dev launcher label`). Don't add `…`.
- Drop `"`, `\` and backticks, and set the variable on the launch command itself, not the
  session's whole shell.
- Use the same label for the session's whole life, even after a relaunch.

**More than one instance in this session.** Each window gets its own label, so give each launch a
name for what sets it apart, fitted into the same 30 characters:

1. Use a logical distinction when there is one: its role or purpose (`host`/`guest`, `builder`,
   `bot`, `old build`), the character it plays, or the branch or build it runs. For example
   `#238: Dev launcher · guest`.
2. If nothing tells them apart, number them in launch order: `#238: Dev launcher 2`. The first
   instance keeps the plain label.
3. To fit, shorten the session part, never the distinguishing part.

One command that opens several windows (`npm run play -- --clients 2`) gives them all the same
label; the pid in the title tells those apart. Launch separately when each window needs its own
name.

With `reckless-realms:test`, set `RR_WINDOW_LABEL` on its step 4 launch command and use the same
label for its step 7 window-title install, so both name the window the same way.

Report each window's label next to its pid whenever you report a launched game.

# Claude Code notes for `supervise-implementation`

These need the Claude desktop app (Code tab). Most tools are deferred: load them with
`ToolSearch select:<name>` before the first call.

## No timers

Don't create a cron, `/loop` or scheduled task. Timer turns can't start sessions: their starts are
refused and fall back to a click-to-start card, which the user doesn't want. A turn triggered by
another session's message (a `<cross-session-message>`, such as a worker or old supervisor
messaging this one) refuses starts the same way. Starts work on a turn the user began and on a
`<side-sessions-event>` turn that follows one. The chain that keeps work moving:

1. Start each worker with `wake_when_done: true`.
2. When no worker is still working, the app continues the supervisor with a
   `<side-sessions-event>` turn. Handle every note in it (section 3), run the conflict sweep
   (section 5) and start the next workers and resolvers there.
3. Any user turn also continues the chain: sweep for conflicts, check GitHub and refill free slots.
4. On a turn that refuses starts (timer or cross-session message), do everything else (answer,
   merge, sweep) and keep a list of the starts owed. Start them on the next user turn or
   `<side-sessions-event>` turn. If a start is refused anyway, say in one line that it is queued
   for the next such turn, and start it then. Don't leave a click-to-start card.

## Starting a worker

`mcp__ccd_session__start_session` with `initiation: "user_asked"`, `context: "fresh"`,
`use_worktree: true`, `wake_when_done: true`, `title: "#<N>: <title>"` (or
`"content#<N>: <title>"`), a short `name` such as `ticket-<N>`, `prompt` = the brief, and
`background` naming the repo, the ticket URL and that the supervisor merges and posts to Discord.
Keep each returned id against its ticket.

## Starting a resolver

Same call as a worker, with `title: "Resolve conflict: <repo short name>#<P>"`, `name` such as
`resolve-pr-<P>`, the resolver brief (SKILL.md section 5) as `prompt`, and `background` naming the
repo, the PR URL, its branch and that the supervisor merges. For a content PR, pass the content
checkout as `cwd` so its worktree is cut from that repo. Keep each id against its PR so the next
sweep doesn't start a second resolver for it.

Send the start calls for every free slot and every conflicting PR in parallel in one message: the `start_session` result
tells you to end the turn, so a start sent afterwards never happens.

## Talking to workers

- `SendMessage` with `to` set to the worker's `local_…` session id. Make the first line say what
  it is about ("Go ahead: approved, build it").
- Quote the user's own words in every approval. Paraphrased approvals ("pre-approved by the
  supervisor") get blocked by the worker's auto-mode check.
- A worker's note is cut to 400 characters; read more with `mcp__ccd_session_mgmt__get_session`
  or `list_events` when the cut-off part matters.

## Archiving

`mcp__ccd_session_mgmt__archive_session` with the worker's id and a reason such as
`"#<N> closed, PRs merged, Discord posted"`. If a hook adds a `session` field and asks for a
retry, retry once with exactly that input. Archiving removes the session's own worktree; other
worktrees and branches it made (for example in the content repo) are the supervisor's to clean up
(SKILL.md section 7).

If archiving is refused with "still has live work":

- **A turn is running**, often one the supervisor's own message started: don't message it again.
  Archive on its next idle note (the `<side-sessions-event>` after it ends).
- **A playtest or other background process is still open:** the playtest is over once PRs are
  reported, so stop it: `mcp__ccd_session_mgmt__stop_session` on the worker, then archive.
- **Remote Control is on:** turn it off with `mcp__ccd_session_mgmt__set_remote_control`, then
  archive.

Archive the old supervisor (SKILL.md section 1, step 4) the same way once it reports its work done.

## Finding another supervisor

`mcp__ccd_session_mgmt__list_sessions` (unarchived) and look for titles or first prompts naming
`supervise-implementation` or "supervise implementation", other than this session. Message it with
`SendMessage` (`to`: its `local_…` id); its reply arrives as a cross-session turn, which can't
start sessions ("No timers").

## Adopting in-flight workers

`mcp__ccd_session_mgmt__list_sessions` with `include_archived: true` gives each linked worker's
`startedBy` (the id of the session that started it) and each session's archived state. The worker
is orphaned when its starter is archived or not listed at all, or when it has no `startedBy`. An
unarchived starter other than this session means ask the user first (SKILL.md section 1, step 5).

## Status links

`mcp__ccd_session_mgmt__list_sessions` `{"linked": true}` gives each worker's `link`
(`claude://claude.ai/epitaxy/<id>`), branch, PR and state. Use `link` in the status table; a
`#local_…` link renders as the long session title.

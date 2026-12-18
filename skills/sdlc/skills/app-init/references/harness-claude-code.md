# Claude Code

- **Questions (step 2):** ask in plain messages, one topic at a time. `AskUserQuestion` suits
  choices with a few clear options: visibility, providers (multiSelect), theme, density, corner
  shape. It shows only the question, so make each one stand on its own. Use free text for the
  name, description and the "feel" and "references" questions.
- **Showing the look (step 2, UI quiz):** when color or layout is hard to put into words, show
  swatches or a small mockup with the visualization tool (`show_widget`) if it's available, and
  the screenshots from `npm run e2e` in step 4 (send them with `SendUserFile` in the desktop app).
- **Confirmations (steps 3 and 6):** put the summary in the message, then ask. If the harness
  offers a turn wrap-up with buttons, put the yes/no there; otherwise ask in the last line.
- **Long runs:** `npm install` and the first `npm run e2e` download Electron, which takes about a
  minute. Run them in the foreground with a generous timeout. The first release builds in CI, so
  don't wait on it: tell the user where to watch it.
- **Session folder:** scaffold the app outside the session's own repo. It's a new repo; never put
  it inside this one.

# The UI quiz

Every app gets its own look. This quiz draws out what the user has in mind and turns it into
tokens (the answers file's `ui` block) and the prose of `docs/UI-STANDARDS.md`. Ask a few
questions per message, not all at once. Offer concrete options with each question, because
people choose faster than they describe. Show swatches or a quick mockup when that's quicker
than words.

## Questions

1. **Feel.** Three to five words for how it should feel (calm, dense, playful, serious, crafted,
   technical…). What should it never feel like?
2. **References.** One to three apps or sites whose look they like, and what exactly they like
   about each: color, density, type, the navigation. Use them as direction, never copy them.
3. **Theme.** Every app has Light, Dark and System default in Settings, so this only picks what
   a new install starts with: System default (usual), Light or Dark. Both palettes get designed
   either way.
4. **Color.** A brand or accent color, or a mood to derive one from: "deep green", "warm and
   earthy", "neutral with one bright accent". Neutrals: cool grey, warm grey, or tinted with the
   accent?
5. **Type.** System fonts (fast, native), or a particular family? A monospace font for code or
   data? Base size: small (13 px), standard (14 px) or roomy (15–16 px)?
6. **Density.** Compact (lots on screen, like an IDE), comfortable, or spacious?
7. **Shape.** Corners: square (0–2 px), soft (4–8 px) or round (10 px+)? Flat with borders, or
   soft shadows?
8. **Navigation.** A side menu (the template's default), a top bar, tabs, or a single screen?
   Where do primary actions go?
9. **Icons and imagery.** Line icons, filled, or none? Illustrations or not? Any idea for the app
   icon?
10. **Motion.** None, subtle (about 150 ms), or expressive?
11. **Voice.** How the app talks: plain and brief, friendly, formal? Any words to use or avoid?

## Turning answers into tokens

- **Palettes:** derive all seven colors for both light and dark from the accent and the neutral
  choice. Both are always in use: every app lets the user switch.
  - `bg` is the window background, `surface` sits on top of it (cards, the menu), and `border`
    separates them.
  - Check contrast with WCAG AA (4.5:1): `text` and `muted` against `bg` and `surface`, and
    `accentText` against `accent`. Adjust until all pass, and tell the user if their color had
    to shift.
- **Fonts:** name only fonts that are on every OS, or system stacks: the template doesn't bundle
  font files. If the user wants a specific web font, note it in UI-STANDARDS.md as a follow-up:
  the font files go in `src/renderer/assets/fonts/` with `@font-face` rules, and licensing needs
  checking.
- **Density** sets the spacing unit: compact 3 px, comfortable 4 px, spacious 5 px.
- **Shape and motion** go straight into `radius` and `motion`.

## Writing UI-STANDARDS.md

Fill each `<!-- app-init: … -->` section in plain sentences, from the answers:

- **Character:** the feel words, what the references contribute, and what to avoid.
- **Type:** a scale, for example page title 1.75 rem/600, section 1.25 rem/600, body 1 rem/400,
  small 0.85 rem. Also casing rules, such as sentence case for headings and buttons.
- **Space, shape and motion:** shadows or flat, borders, how motion is used.
- **Layout and navigation:** the shell, where actions go, and window sizes.
- **Components:** one short rule each for buttons (primary, secondary, danger), inputs, lists,
  dialogs, empty states, notifications and icons, with the icon set and sizes.
- **Voice and copy:** tone, labels, errors, and words to use or avoid.

Write rules an agent can follow and check against a screenshot ("one primary button per view,
bottom right"), not adjectives alone.

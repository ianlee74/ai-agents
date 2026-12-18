# UI standards

The look and feel of @@APP_NAME@@, and the rules every screen follows. The tokens below live in
`src/renderer/styles/tokens.css`; components use those variables, never raw values. Change a
token there and here together, and say why in a [decision record](decisions/README.md) when it's
a real change of direction.

## Character

<!-- app-init: fill from the UI interview: three to five adjectives, the feeling the app should give, the apps it should feel like (and why), and what it must not feel like. -->

## Color

Every screen works in both palettes. Users pick **System default**, **Light** or **Dark** in
Settings > Appearance; a new install starts with **@@UI_THEME_LABEL@@**.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-bg` | `@@UI_L_BG@@` | `@@UI_D_BG@@` | Window background |
| `--color-surface` | `@@UI_L_SURFACE@@` | `@@UI_D_SURFACE@@` | Panels, cards, navigation |
| `--color-text` | `@@UI_L_TEXT@@` | `@@UI_D_TEXT@@` | Body text |
| `--color-muted` | `@@UI_L_MUTED@@` | `@@UI_D_MUTED@@` | Secondary text, hints |
| `--color-border` | `@@UI_L_BORDER@@` | `@@UI_D_BORDER@@` | Dividers, input borders |
| `--color-accent` | `@@UI_L_ACCENT@@` | `@@UI_D_ACCENT@@` | Primary actions, selection, focus |
| `--color-accent-text` | `@@UI_L_ACCENT_TEXT@@` | `@@UI_D_ACCENT_TEXT@@` | Text on the accent color |

Both columns are in use, and every new color token needs a value in each. Text must reach WCAG AA contrast (4.5:1, or 3:1
for large text) against the surface it sits on. Use `--color-danger` and `--color-success` only for
errors and confirmations, never decoration.

## Type

- Interface font: `@@UI_FONT_SANS@@`
- Code and data font: `@@UI_FONT_MONO@@`
- Base size: `@@UI_FONT_SIZE@@`

<!-- app-init: fill from the UI interview: the type scale (page title, section heading, body, small), weights, and casing rules for headings and buttons. -->

## Space, shape and motion

- Spacing unit: `@@UI_SPACE@@`. Use `--space-1` … `--space-6`; density is **@@UI_DENSITY@@**.
- Corner radius: `@@UI_RADIUS@@` (`--radius`).
- Motion: `@@UI_MOTION@@` transitions (`--motion`), and none when the system asks for reduced motion.

<!-- app-init: fill from the UI interview: shadows or flat, borders, how motion is used. -->

## Layout and navigation

<!-- app-init: fill from the UI interview: the shell (side navigation, top bar, tabs…), window sizes, how pages are laid out, where primary actions go. -->

## Components

<!-- app-init: fill from the UI interview, then grow it: buttons (primary, secondary, danger), inputs, lists, dialogs, empty states, toasts, icons (which set, which sizes). One short rule each. -->

## Voice and copy

<!-- app-init: fill from the UI interview: tone, how to write labels and errors, words to use and avoid. -->

- Labels name the thing or action plainly. Pages, sections and named controls take their labels
  from `src/shared/ui.ts`, so the UI and the user guide always match.
- Errors say what happened and what to do next.

## Every screen

- Handles its empty, loading and error states.
- Works with the keyboard alone, with a visible focus ring (`--focus-ring`).
- Has accessible names for icon-only buttons, and labels for every input.
- Holds up at the minimum window size (720 × 480) and when maximized.
- Gets screenshots (`npm run e2e`) checked against this page before its pull request.

# The answers file

`scripts/scaffold.mjs --answers <file>` reads this JSON. Required fields are marked; everything
else has a default. Text fields can't contain `"`, `\`, `` ` ``, `{`, `}`, `<`, `>`, `$` or `@`,
because they're written into code and config.

```json
{
  "name": "Pocket Notes",
  "slug": "pocket-notes",
  "description": "Quick notes that an AI helps you sort.",
  "owner": "octo-org",
  "author": "Ada Lovelace",
  "copyrightHolder": "Octo Org",
  "appId": "com.octoorg.pocketnotes",
  "visibility": "public",
  "openSource": true,
  "ai": {
    "providers": ["anthropic", "ollama"],
    "defaultProvider": "anthropic",
    "models": { "anthropic": "claude-opus-5-5" },
    "assistant": true
  },
  "ui": {
    "theme": "system",
    "light": { "bg": "#f7f7f8", "surface": "#ffffff", "text": "#1c1c1f", "muted": "#61616b", "border": "#dcdce0", "accent": "#0f766e", "accentText": "#ffffff" },
    "dark": { "bg": "#141417", "surface": "#1d1d22", "text": "#ececf1", "muted": "#a0a0ab", "border": "#2e2e36", "accent": "#2dd4bf", "accentText": "#0d0d10" },
    "fontSans": "Inter, system-ui, sans-serif",
    "fontMono": "\"JetBrains Mono\", ui-monospace, monospace",
    "fontSize": "14px",
    "radius": "8px",
    "density": "comfortable",
    "motion": "150ms"
  }
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `name` | yes | Product name, as users see it |
| `slug` | yes | Repo and npm name: lower case, digits, dashes |
| `description` | yes | One sentence; used in README, the guide, Home and the repo description |
| `owner` | yes | GitHub user or organization |
| `author` | yes | Author in package.json |
| `copyrightHolder` | no | For the MIT license; defaults to `author` |
| `appId` | no | Reverse-DNS id; defaults to `com.<owner>.<slug without dashes>` |
| `visibility` | yes | `public` or `private` |
| `openSource` | no | `true` only for public repos: adds MIT, CONTRIBUTING; default `false` |
| `ai.providers` | yes | Any of `anthropic`, `openai`, `ollama`, `claude-code`, `codex`, in Settings order |
| `ai.defaultProvider` | no | One of `ai.providers`; defaults to the first |
| `ai.models` | no | Model per provider instead of the defaults below |
| `ai.assistant` | no | `true` adds the Assistant panel; default `false` |
| `ui.theme` | no | The theme a new install starts with: `system`, `light` or `dark`; default `system`. Every app offers all three in Settings > Appearance |
| `ui.light`, `ui.dark` | no | Any of the seven colors; missing ones use neutral defaults. Always fill both: every app can switch between them |
| `ui.fontSans`, `ui.fontMono` | no | CSS font stacks. Name only fonts every OS has, or system stacks: the template bundles no font files |
| `ui.fontSize`, `ui.radius`, `ui.motion` | no | CSS values; defaults `14px`, `6px`, `150ms` |
| `ui.density` | no | `compact`, `comfortable` or `spacious`; sets the spacing unit (3, 4 or 5 px) unless `ui.space` is given |

Default models: Anthropic `claude-opus-5-5`, OpenAI `gpt-6.2-sol`, Ollama `llama3.2`, Claude
Code `claude-opus-5-5`, Codex its account default. Check them against the providers' current
model lists when scaffolding and pass `ai.models` if a default is out of date. Then update the
defaults in `scripts/scaffold.mjs` too.

Fill `accentText` so it reaches 4.5:1 contrast on `accent`, and `text` and `muted` so they reach
it on `bg` and `surface` (see [ui-interview.md](ui-interview.md)).

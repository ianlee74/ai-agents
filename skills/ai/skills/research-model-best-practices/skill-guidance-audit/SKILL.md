---
name: skill-guidance-audit
description: Researches the newest official and trusted guidance from OpenAI and Anthropic on writing and tuning AI skills and prompts. Compares it to the Dr Skilz model profiles (github.com/ianlee74/dr-skilz/profiles) and reports what is missing, with ready-to-paste text. Use when the user asks to check, audit or update the Dr Skilz documentation library or profiles against the latest vendor guidance. Do not use to edit or tune a specific skill, or to answer a general prompting question.
---

Goal: find guidance on writing or tuning skills and prompts that OpenAI or Anthropic have published since the Dr Skilz profiles were last updated and that the profiles don't yet cover. Report it so the user can paste it straight in. This is a report only: do not edit the repo or open pull requests.

## Library
- List the files in https://github.com/ianlee74/dr-skilz/tree/main/profiles at run time and read each one. Use raw.githubusercontent.com or the GitHub API if the page won't render.
- Each profile covers one model type. Find the cutoff date for each profile from its latest commit date (api.github.com/repos/ianlee74/dr-skilz/commits?path=profiles/<file>&per_page=1). If that fails, use the latest commit on profiles/ and say so.

## Sources, in priority order
1. URLs the user gives in the request. Always read these, whatever their date.
2. Official sources: Anthropic docs (docs.anthropic.com / docs.claude.com), Anthropic engineering and news posts, OpenAI platform docs (platform.openai.com), OpenAI cookbook, OpenAI blog.
3. Respected third-party write-ups that cite their evidence. Use these only to support or add to official guidance, and label them as third-party.

Only use sources published or revised after the cutoff of the profile they affect. If a source has no date, include it only when it is clearly new, and mark it "undated".

## What counts as a gap
Guidance about a vendor's models that the matching profile is missing, or that contradicts the profile: OpenAI guidance against OpenAI-model profiles, Anthropic guidance against Claude profiles. Guidance that applies to every model goes against each profile it affects. Rewordings of advice the profile already contains are not gaps.

## Honesty
Only report what you actually fetched and read. Never fill in "latest guidance" from memory, and never cite a page you didn't open. If the repo or a source can't be reached, say which one and continue with the rest.

## Report
Start with one line: the profiles checked, their cutoff dates, and the number of sources read. Then give one entry per gap, most important first:

```
### <short title>
Profile: profiles/<file>
Gap: <what is missing or contradicted, one sentence>
Why it matters: <effect on output quality, consistency or cost>
Source: <URL> (<publish date or "undated">, official|third-party)
Paste:
> <text written in the profile's existing style, ready to insert; say where it goes>
```

If there are no gaps, write "No additions needed." after the first line, list the sources checked, and stop.

# Spec

How @@APP_NAME@@ behaves, in enough detail to build or change it without guessing. The user
guide says what users do; this says what the app does in response, including edge cases and
limits. Update it with every change in behavior.

## Purpose

@@APP_DESCRIPTION@@

<!-- app-init: fill from the interview: who it's for, the main jobs it does, and what it deliberately doesn't do. -->

## Features

<!-- One section per feature as it's built: what triggers it, what it does, its states (empty, loading, error), limits, and where its data lives. -->

### AI providers

- Providers are listed in `src/main/ai/index.ts`; Settings shows them in that order.
- A request goes to the chosen provider, or the default provider when none is given, with that
  provider's saved model or its built-in default.
- A provider that's turned off or not set up is refused with a message saying which, and how to
  fix it.
- API keys are stored encrypted ([AI.md](AI.md)); with no secure storage the key isn't saved and
  the message points to the environment variable.

### Updates

- Packaged public builds check GitHub Releases 5 seconds after start and every hour
  ([RELEASING.md](RELEASING.md)).
- Development builds, private apps, and Linux builds that aren't an AppImage never check.

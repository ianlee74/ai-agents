# @@APP_NAME@@ user guide

@@APP_DESCRIPTION@@

This guide is shown in the app under **Help**@@ASSISTANT_GUIDE_NOTE@@. It describes what the app
does today, using the exact names you see on screen.

## Getting around

The menu on the left has three pages:

- **Home**: where you start.
- **Settings**: appearance, AI providers, updates and version information.
- **Help**: this guide.
@@if assistant@@

## Asking the Assistant

Press **Assistant** at the bottom of the menu to open a panel where you can ask how to do things
in @@APP_NAME@@. It answers from this guide, using your default AI provider (see
[AI providers](#ai-providers)). Press **Close** to hide it.
@@endif@@

## Settings

### Appearance

Pick a **Theme**: **System default** follows your computer's light or dark setting, or choose
**Light** or **Dark** to keep @@APP_NAME@@ that way. The change takes effect at once and is
remembered.

### AI providers

@@APP_NAME@@ can use these AI providers. Turn each on or off with its checkbox, and pick the one
the app uses with **Default provider**.

@@if provider_anthropic@@
- **Anthropic API**: sign in once with `ant auth login` in a terminal, or paste an API key from
  console.anthropic.com and press **Save key**. Setting `ANTHROPIC_API_KEY` in your environment
  works too.
@@endif@@
@@if provider_openai@@
- **OpenAI API**: paste an API key from platform.openai.com and press **Save key**, or set
  `OPENAI_API_KEY` in your environment.
@@endif@@
@@if provider_ollama@@
- **Ollama (on this computer)**: runs models on your own computer. Install Ollama, pull a model,
  and if it isn't at the default address (`http://localhost:11434`), type the address and press
  **Save address**.
@@endif@@
@@if provider_claudeCode@@
- **Claude subscription (Claude Code)**: uses your Claude plan through Claude Code. Install Claude
  Code and sign in to it; no key is needed.
@@endif@@
@@if provider_codex@@
- **ChatGPT subscription (Codex)**: uses your ChatGPT plan through Codex. Install Codex and sign
  in to it; no key is needed.
@@endif@@

Keys are encrypted with your operating system's key store and never leave this computer except
to the provider they belong to. **Remove key** deletes a saved key. On Linux, saving a key needs a
key store such as GNOME Keyring or KWallet; without one, set the environment variable instead.

Each provider has a **Model** box: leave it as it is to use the default, or type another model
name and press **Save model**.

### Updates

@@if public@@
On Windows and Linux (AppImage), @@APP_NAME@@ downloads new versions in the background and
installs them when you quit; press **Restart and update** to install one straight away. On macOS
it tells you when a new version is out: press **Download update** to get it. Press
**Check for updates** to check now.
@@endif@@
@@if private@@
This app doesn't update itself: install new versions by hand. **Check for updates** is turned off.
@@endif@@

### About

Shows the version you're running and your operating system. Include both when you report a
problem.

# Slackify for Google Chat (Firefox)

A Firefox extension that makes Google Chat look and feel like Slack: the classic aubergine sidebar and
top bar, Slack's Lato font, flat left-aligned messages with no grey bubbles, a bordered compose box,
Slack-style section headers and unread rows, and more. It is a Firefox (Manifest V3) port of
[sujeet100/gchat-slackify](https://github.com/sujeet100/gchat-slackify), extended and fixed for today's
Google Chat.

It is cosmetic only. It has no network access, collects no data, and its only permission is `storage`
(to remember your theme and toggles), plus access to `chat.google.com` so it can run there.

Requires **Firefox 140 or newer**.

## What it changes

| Area | What you get |
| --- | --- |
| Theme | Classic Slack aubergine by default (`#3F0E40` sidebar, `#350D36` top bar, `#1164A3` selected row), plus the other Slack themes and a custom theme. Light/dark follows Chat's own appearance. |
| Sidebar | Themed rail, 15px labels, Slack-sized section headers (Direct messages, Spaces, …), white bold unread rows with muted read rows, a compact white compose button instead of the wide "New chat" pill, `#` before space names, square avatars. |
| Top bar | Themed bar and a translucent Slack-style search field that turns solid while you type. |
| Messages | Flat messages (no bubbles), left-aligned full-width column and compose box, your own messages on the left, bold sender names, compact density, Slack-style date dividers, unread line, reactions, thread replies, code blocks and @mention chips. System notices such as "History is on" are left-aligned too. |
| Layout | Seamless panels (Chat's floating rounded cards and grey gaps are removed) and the Calendar / Keep / Tasks / Contacts strip on the right is hidden. |
| Extras | Optional `Ctrl/Cmd+K` focus-search shortcut, optional hiding or dimming of meeting conversations on Home. |

Every item is a toggle in the toolbar popup, so you can switch off whatever you don't want.

## Install
**Install it through Mozilla Extention**
https://addons.mozilla.org/en-US/firefox/addon/slackify-for-google-chat/

OR

**Try it (temporary, removed when Firefox restarts):**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and pick `manifest.json` from this folder.
3. Open <https://chat.google.com> and click the toolbar icon to choose a theme.

After you edit any file, click **Reload** next to the extension on that page and refresh Chat.

**Keep it permanently.** Release Firefox only loads signed add-ons. Either:

- zip the folder contents (so `manifest.json` is at the top level) and upload it at
  <https://addons.mozilla.org/developers/> as **"On your own"** (unlisted). Signing is free and
  automatic, and you get back a signed `.xpi` to install via `about:addons` → gear icon →
  **Install Add-on From File…**; or
- use Firefox Developer Edition, Nightly or ESR, set `xpinstall.signatures.required` to `false` in
  `about:config`, and install the zip the same way.

## Troubleshooting

- **Nothing changes on Chat.** Firefox may not have granted the extension access to the site. Open
  `about:addons` → *Slackify for Google Chat* → **Permissions** and allow access to `chat.google.com`.
- **Only the top bar is purple; the sidebar is white and messages still have grey bubbles.** The
  script that tags Chat's unlabelled elements is not running. Open DevTools (`F12`) on Chat and run:

  ```js
  [document.documentElement.getAttribute('data-sf-tagger'), document.documentElement.getAttribute('data-sf-tagger-err')]
  ```

  A healthy result looks like `["ran:12", null]`. `null` for the first value means the script did not
  load. A message in the second value is the first error it hit; please include it in a bug report.
- **A part of Chat looks unstyled after a Google update.** Google changes Chat's markup often. All
  selectors live in `src/config.js` and all rules in `src/styles.js`; the tagger (`src/tagger.js`)
  stamps `data-slackify` attributes on elements that have no stable hook.

## How it works

| File | Role |
| --- | --- |
| `manifest.json` | Manifest V3 manifest with the Firefox settings (`browser_specific_settings.gecko`, `host_permissions`). One content-script group at `document_start`. |
| `src/config.js` | Selectors (with fallbacks), tag names, the feature list and default preferences. |
| `src/themes.js` | Theme palettes and the CSS variables derived from them. |
| `src/styles.js` | Generates the stylesheet. Every rule is gated by an `html[data-sf-feat-<id>]` attribute so toggles work instantly. |
| `src/apply.js` | Injects the stylesheet and the bundled Lato font, applies saved preferences, follows Chat's light/dark mode. |
| `src/tagger.js` | Idle-time `MutationObserver` that tags the sidebar, composer, message column, section headers and similar elements. |
| `src/controls.js`, `src/shortcuts.js` | The in-page "Hide meetings" switch and the optional `Ctrl/Cmd+K` shortcut. |
| `popup/` | Toolbar popup for themes and toggles. |

## Changes from upstream

Firefox compatibility:

- `manifest.json` gains `browser_specific_settings.gecko` (extension id, minimum version,
  `data_collection_permissions: none`) and `host_permissions` for the Chat hosts, which Firefox MV3
  needs before content scripts run. All scripts load in a single `document_start` group.
- `requestIdleCallback` is now bound to `window`. Called detached, Firefox content scripts throw
  "Illegal invocation" (Chrome tolerates it), which stopped the tagger before it tagged anything.

Looking more like Slack (checked against the live Chat page, December 2026):

- Classic Slack aubergine (`aubergine-classic`) is the default theme; the original pale-lilac
  Aubergine remains in the theme list.
- New toggles: `flatpanes` (seamless panels), `hidesidepanel` (hide the right-hand strip),
  `slacksearch` (Slack-style search bar), `slackrail` (sidebar labels, headers, unread and compose
  button) and `leftnotices` (left-aligned system notices).
- Sidebar row *height* is deliberately unchanged: Chat pins each section's height inline using 24px
  rows, so taller rows clip the last rows of every section.
- The sidebar's pale hover "state layer" (a `::before` pseudo-element) is cleared so it no longer
  shows as a light slab over the rail.

Fixes for today's Chat:

- The "Direct messages" and "Spaces" sections now use `role="group"` instead of `role="list"`; the
  selectors accept both.
- Chat added a white "Ask Gemini" button inside the search field, which the status-chip detector
  mistook for the "Active" pill. It now skips the search field, and the search pill is detected by
  having text rather than by its English label.
- The centred message-column cap is detected whether Chat writes it as `896px` or `min(876px, …)`.

## Development

Needs Node 20 or newer; there are no runtime dependencies.

```sh
npm install        # only dev tooling (eslint, typescript, web-ext)
npm test           # unit tests: themes, CSS rules, manifest, tagger guards
npm run check      # syntax check of every script
npm run validate   # extension contract: permissions, host scope, no network sinks
npm run lint:ext   # web-ext lint (what Mozilla's signing checks)
```

`tools/health-check.js` can be pasted into the DevTools console on Chat to name any selector that has
stopped matching. `tools/SMOKE-TEST.md` is a manual checklist. Rules for the generated CSS (every rule
gated by a feature attribute, no `:has()`, no hashed class names, under 40,000 bytes) are enforced by
the tests.

## Privacy

No network requests, no analytics, no remote code. Your theme and toggle choices are stored with
`chrome.storage` in your own browser profile.

## Credits and licence

Based on [gchat-slackify](https://github.com/sujeet100/gchat-slackify) by the "Slackify for Google
Chat contributors", used under the MIT License (Copyright (c) 2026 Slackify for Google Chat
contributors). Permission is granted, free of charge, to use, copy, modify, merge, publish, distribute,
sublicense and sell copies of that code, provided this copyright notice and the MIT permission notice
are included in all copies or substantial portions of it. The software is provided "as is", without
warranty of any kind.

The bundled Lato font files in `fonts/` are Lato by Łukasz Dziedzic, distributed under the SIL Open
Font License 1.1 (<https://openfontlicense.org>).

The upstream notice is also kept in `NOTICE.md`. This repository is licensed under Apache-2.0; see `LICENSE`.

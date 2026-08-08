# Qingshi Liuming Qi（青史留名器）

[简体中文](README.md) · [Privacy](PRIVACY.md) · [Changelog](CHANGELOG.md)

> A playfully named, local-only Chrome / Edge extension that clears the current browser profile's history after a configurable period without activity on selected websites, then optionally leaves a set of public-course, TED, and AI-learning URLs.

The Chinese name plays on “leaving one's name in history” and “clearing browser history.” It is not a death detector; it is a user-configurable browser privacy timer.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![Chrome](https://img.shields.io/badge/Chrome-supported-34A853?logo=googlechrome&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-supported-0078D7?logo=microsoftedge&logoColor=white)
![Privacy](https://img.shields.io/badge/data-local--only-7C3AED)
![License](https://img.shields.io/badge/license-MIT-black)

![Extension popup](assets/popup-preview.png)

## Important warning

This extension can irreversibly delete browsing history. Read the behavior and limitations below, and test it in a separate browser profile before relying on it.

It is not an actual death detector and cannot determine whether a user is alive. It is simply a timer based on the last detected activity on configured websites.

## Features

- Configure one or more monitored domains.
- Configure an inactivity duration in minutes, hours, or days.
- Reset the timer when a monitored page is opened, activated, or remains the foreground tab in the focused browser window.
- Delete all browsing history in the current browser profile when the timer expires.
- Optionally add 1–18 learning-related URLs after deletion.
- Built-in sources include university courses, TED talks, AI/ML courses, and research reading.
- Disarm after an automatic clear to avoid repeated deletion; rearm after the next monitored visit.
- Pause, manually reset, clear immediately, inspect the countdown, and view the previous execution state.
- No server, account, analytics, or telemetry. Configuration remains in local extension storage.

## How it works

```mermaid
flowchart LR
    A[Visit a monitored domain] --> B[Reset timer and arm]
    B --> C{Past the configured deadline?}
    C -- No --> D[Check again every minute]
    D --> C
    C -- Yes --> E[Delete all browsing history]
    E --> F{Learning-history fill enabled?}
    F -- Yes --> G[Add random learning URLs]
    F -- No --> H[Disarm]
    G --> H
    H --> A
```

The default configuration monitors `pornhub.com`, triggers after 24 hours without activity, and adds 10 learning URLs after clearing.

## Installation

### Load from source

1. Download and extract this repository, or run:

   ```bash
   git clone https://github.com/alimoy/qingshi-liuming-qi.git
   ```

2. Open `chrome://extensions` in Chrome or `edge://extensions` in Microsoft Edge.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the project root containing `manifest.json`.
6. Pin the extension and open its popup to review the settings.

The browser will warn that the extension can read tab information and read or change browsing history. Those permissions are required to recognize monitored domains, delete history, and add learning URLs.

### Upgrade

Replace the previous files with the new release, then select **Reload** on the browser's extensions page. Local settings are preserved when possible. The browser may ask for approval again if permissions have changed.

## Configure the trigger

### Monitored domains

Enter one domain per line without wildcards:

```text
example.com
private.example.org
```

`example.com` matches the root domain and all of its subdomains. Full URLs can also be pasted; the extension extracts the hostname when settings are saved. Up to 50 domains are retained.

### Inactivity duration

Choose minutes, hours, or days. The minimum is one minute, and values are capped at 365 days. Saving settings restarts the timer from the current time so reducing the duration does not cause an immediate accidental deletion.

### Learning-history fill

The fill can be disabled or configured for 1–18 entries. The built-in pool includes:

| Category | Example sources |
| --- | --- |
| University courses | MIT OpenCourseWare, Open Yale Courses |
| Talks | TED and TED-Ed |
| AI learning | Google Machine Learning Crash Course, Hugging Face Learn, fast.ai, DeepLearning.AI |
| Practice courses | Kaggle Learn, edX, Coursera, Khan Academy |
| Research reading | arXiv and Distill |

The extension uses `chrome.history.addUrl` to insert URLs. It does not open or load the sites in background tabs, so it does not play videos, download content, or send page-view requests to those sites.

Chrome only lets this API add a URL at the current time with a link transition. The extension cannot backdate entries or provide a fabricated page title. As a result, filled entries appear near the clearing time and may show the URL instead of a title.

## Permission rationale

| Permission | Purpose |
| --- | --- |
| `alarms` | Check the deadline once per minute |
| `history` | Delete history with `deleteAll` and add learning URLs with `addUrl` |
| `storage` | Store settings, last activity time, and execution state locally |
| `tabs` | Read tab URLs to determine whether a monitored domain is active |

The extension has no external API configuration and does not upload browsing history, monitored domains, or settings. See the bilingual [Privacy Policy](PRIVACY.md).

## What gets cleared

Cleared:

- All browsing history in the current Chrome/Edge profile.

Not cleared:

- Bookmarks;
- saved passwords;
- cookies or local website data;
- downloaded files;
- records in another browser, profile, computer, or phone;
- searches, watch history, or activity stored by a website account itself.

Incognito mode is not controlled by default. Even when the extension is manually allowed in incognito, browser behavior around history APIs may differ and should be tested separately.

## Runtime details

- Uses a Manifest V3 service worker; no persistent background page is required.
- Uses `chrome.alarms` for one-minute checks.
- Background work does not run while the browser is closed. An overdue check runs on the next startup.
- The timer is refreshed while a monitored site is the active tab of the focused browser window.
- An automatic clear runs once and disarms the switch. A later monitored visit rearms it.
- Disabling the master switch prevents automatic clearing. Re-enabling starts a new timer.
- Uninstalling or disabling the extension stops the automation.

## Local development

No build step or third-party runtime dependency is required. Load the source directory directly.

```text
.
├── manifest.json      # Manifest V3 configuration and permissions
├── background.js      # Timer, matching, clearing, and history fill
├── popup.html         # Popup structure
├── popup.css          # Popup styles
├── popup.js           # Settings and state UI
├── assets/            # Documentation images
├── tests/             # Chrome API mock state-machine tests
├── README.md          # Chinese documentation
├── README_EN.md       # English documentation
└── PRIVACY.md         # Bilingual privacy policy
```

Basic checks:

```bash
npm run check
npm test
```

The current implementation also has a Chrome API mock test for the state machine, covering the default 24-hour trigger, custom durations, disarming/rearming, fill counts, and disabled fills.

## FAQ

### What happens after the browser has been closed past the deadline?

The extension cannot run while the browser is closed. It checks immediately on the next browser startup and executes if overdue.

### Can it clear while a monitored tab is still open?

If the monitored site is the active tab in the focused browser window, the one-minute check refreshes the timer.

### Can it detect visits on another device?

No. All state belongs to the current browser profile.

### Can it create entries from previous days or set realistic titles?

No. Chrome's extension history API accepts a URL and creates the entry at the current time.

### Can deleted history be restored?

The extension cannot restore it. Whether another copy exists depends on browser sync, system backups, or the website account involved.

## Security and responsibility

This is an experimental tool that permanently deletes local data. Before using it, make sure that:

- you understand the trigger;
- you do not rely on browser history to recover important work;
- you have tested the extension in a separate browser profile; and
- you accept the risk of data loss caused by automatic clearing.

For security reports, avoid posting sensitive details in a public issue. See [SECURITY.md](SECURITY.md).

## License

[MIT License](LICENSE)

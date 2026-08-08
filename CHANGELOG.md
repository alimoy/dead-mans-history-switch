# Changelog

All notable changes to this project are documented here.

## 1.2.0 - 2026-08-09

### Changed

- Renamed the extension to “青史留名器” (Qingshi Liuming Qi).
- Updated the package name, popup branding, documentation, and repository links.

## 1.1.0 - 2026-08-08

### Added

- User-configurable monitored domains.
- User-configurable trigger duration in minutes, hours, or days.
- Optional learning-history fill with a configurable count.
- Built-in public-course, TED, AI-learning, and research URLs.
- Chinese and English documentation, privacy policy, and security guidance.

### Changed

- Replaced the fixed target-site content script with tab URL monitoring so arbitrary domains can be configured.
- Saving settings now restarts the timer to reduce accidental immediate deletion.
- Automatic clearing disarms until another monitored visit is detected.

## 1.0.0 - 2026-08-08

- Initial Manifest V3 extension.
- Fixed 24-hour trigger for `pornhub.com`.
- Automatic browsing-history deletion, manual reset, pause, and status popup.

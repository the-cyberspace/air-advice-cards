# Changelog

All notable changes to this project are documented in this file. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## Unreleased

## 0.3.0 (2026-12-24)

### Added

- `window-advice-card`: optional `note`, a sensor whose text is shown as an extra line under the heading (for
  example a local hint about crops in bloom or roadworks). Empty, unknown or off shows nothing.

## 0.2.0 (2026-12-24)

### Added

- `window-advice-card`: `window` of a room also takes a list of entities (a room with several windows). Open when
  any of them is open; the airing time follows the window that has been open longest. Entries that are not entity
  IDs are refused with a clear error.

## 0.1.0 (2026-12-23)

### Added

- `window-advice-card`: "Can the window open?" per room (yes, briefly, no, not needed; while a window is open:
  airing, done or close) with the reason, from CO2, humidity and temperature inside and the outdoor temperature,
  absolute humidity, air quality index, pollen, wood burning advice, rain and wind. All thresholds can be set.
- `wood-burning-card`: wood burning advice for today and tomorrow from the Stookwijzer integration (blocks of
  6 hours through the action `stookwijzer.get_forecast`), with the air quality index, wind and an optional alert.
- Visual editor for both cards, English and Dutch.

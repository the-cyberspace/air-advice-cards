# Changelog

All notable changes to this project are documented in this file. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## Unreleased

## 0.4.3 (unreleased)

### Fixed

- `window-advice-card`: the `icon` attribute of the `note` entity is now escaped before it goes into the card's HTML,
  so an attribute with quotes or markup can no longer inject HTML into the dashboard.

### Changed

- README: installation through the Home Assistant Marketplace comes first; the manual steps follow.

## 0.4.2 (2026-12-30)

### Changed

- `wood-burning-card`: when the yellow blocks run past midnight, the day line says "from 22:00 to 04:00 the next
  morning" instead of "from 22:00 to 04:00".

## 0.4.1 (2026-12-30)

### Fixed

- `window-advice-card`: with an open window in the cold, past the airing time, the advice said "until the CO2 is below
  700 ppm" and a few minutes later "close, the room cools down". It now says "at most N more min in this cold, then
  close", so the two moments no longer contradict each other.

## 0.4.0 (2026-12-27)

### Added

- `window-advice-card`: the best moment to air in the coming 12 hours, from the hourly forecast of the weather entity
  (the same `weather/subscribe_forecast` subscription the built-in weather forecast card uses): dry, little wind and as
  mild as possible, between 07:00 and 23:00. "Now is a good moment to air" when the current hour is as good, "No dry,
  calm moment" when there is none. Only shown when a room needs air or the outside says no right now; `best_time: false`
  turns it off.

## 0.3.2 (2026-12-24)

### Changed

- `window-advice-card`: the verdict label colours no longer read private design tokens. A theme can set them with the
  card's own variables `--air-advice-good-color`, `--air-advice-warning-color` and `--air-advice-bad-color`; without
  them the card uses the standard `--success-color`, `--warning-color` and `--error-color` mixed with the primary text
  colour (still at least 4.5:1).

## 0.3.1 (2026-12-24)

### Fixed

- `window-advice-card`: the verdict labels (for example "Yes · 10 min") now have a contrast of at least 4.5:1 in
  light and dark themes (WCAG AA). The text colour uses the design tokens `--rf-goed`, `--rf-let-op` and `--rf-fout`
  when a theme sets them, otherwise the status colour mixed with the primary text colour. Border and background tint
  are unchanged.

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

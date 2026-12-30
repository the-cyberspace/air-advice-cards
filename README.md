# Air advice cards

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/icon-dark.svg">
  <img src="assets/icon-light.svg" alt="Air advice cards icon" width="96">
</picture>

[![Marketplace: custom repository](https://img.shields.io/badge/Marketplace-custom%20repository-41BDF5)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=the-cyberspace&repository=air-advice-cards&category=plugin)
[![Latest release](https://img.shields.io/github/v/release/the-cyberspace/air-advice-cards?label=release)](https://github.com/the-cyberspace/air-advice-cards/releases/latest)
[![Minimum Home Assistant version (from hacs.json)](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fthe-cyberspace%2Fair-advice-cards%2Fmain%2Fhacs.json&query=%24.homeassistant&label=Home%20Assistant&prefix=%E2%89%A5%20&color=41BDF5&logo=homeassistant&logoColor=white)](https://github.com/the-cyberspace/air-advice-cards/blob/main/hacs.json)
[![Validate workflow status](https://img.shields.io/github/actions/workflow/status/the-cyberspace/air-advice-cards/validate.yml?branch=main&label=validate)](https://github.com/the-cyberspace/air-advice-cards/actions/workflows/validate.yml)
[![Licence](https://img.shields.io/github/license/the-cyberspace/air-advice-cards?label=licence)](https://github.com/the-cyberspace/air-advice-cards/blob/main/LICENSE)

[![GitHub stars](https://img.shields.io/github/stars/the-cyberspace/air-advice-cards?style=flat&label=stars)](https://github.com/the-cyberspace/air-advice-cards/stargazers)
[![Downloads of all releases](https://img.shields.io/github/downloads/the-cyberspace/air-advice-cards/total?label=downloads)](https://github.com/the-cyberspace/air-advice-cards/releases)
[![Last commit](https://img.shields.io/github/last-commit/the-cyberspace/air-advice-cards?label=last%20commit)](https://github.com/the-cyberspace/air-advice-cards/commits/main)
[![Open issues](https://img.shields.io/github/issues/the-cyberspace/air-advice-cards?label=open%20issues)](https://github.com/the-cyberspace/air-advice-cards/issues)

**See it in action.** Screenshot from a clean Home Assistant test instance with made-up demo data: the window advice
card with four rooms and the wood burning card with today, tomorrow and the blocks of 6 hours.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.png">
  <img alt="Left: the card 'Can the window open?' with four rooms, briefly for 5 minutes in the living room because of high CO2 and orange wood burning advice, done in the bedroom with an open window, not needed in the study and briefly in the humid bathroom. Right: the wood burning card with orange now, a possible window today from 10:00 to 22:00, do not burn tomorrow and four coloured blocks of 6 hours." src="docs/images/overview-light.png">
</picture>

Two Home Assistant dashboard cards that turn the sensors you already have into plain advice:

- **Window advice card** (`custom:window-advice-card`): *can the window open?* Per room: **yes**, **briefly**,
  **no** or **not needed**, and while a window is open: **keep airing**, **done** or **close it**, always with the
  reason. It weighs CO₂, humidity and temperature inside against the outdoor temperature and absolute humidity,
  the air quality index, pollen, wood burning advice, rain and wind. Every threshold can be changed.
- **Wood burning card** (`custom:wood-burning-card`): wood burning advice for **today and tomorrow** in blocks of
  6 hours, from the [Stookwijzer](https://www.home-assistant.io/integrations/stookwijzer/) integration, with the
  air quality index, wind and an optional alert.

Both cards have a visual editor and are available in English and Dutch (they follow your profile language).

## Installation

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=the-cyberspace&repository=air-advice-cards&category=plugin)

### Home Assistant Marketplace

1. Open **Settings → Marketplace**, search for **Air advice cards** and install it.
   Until it is listed in the Marketplace catalog, add it from its link: select **Add from link** (top right), paste
   `https://github.com/the-cyberspace/air-advice-cards` and select **Add**. The type is detected automatically.
   The Marketplace adds the dashboard resource for you.
2. Reload the browser.

### Manual

1. Download `air-advice-cards.js` from the [latest release](https://github.com/the-cyberspace/air-advice-cards/releases/latest).
2. Copy it to `<config>/www/air-advice-cards.js`.
3. Add a dashboard resource (Settings → Dashboards → ⋮ → Resources), type **JavaScript module**. Change the
   version after `?v=` with every update, so browsers load the new file:

```yaml
url: /local/air-advice-cards.js?v=0.4.3
type: module
```

## Window advice card

```yaml
type: custom:window-advice-card
weather: weather.home              # outdoor temperature, humidity, wind and rain from the weather entity
burning: sensor.stookwijzer_advice # optional: wood burning advice (code_yellow / code_orange / code_red)
air_quality: sensor.stookwijzer_air_quality_index  # optional
pollen: sensor.pollen_level        # optional: a level, a number or a binary sensor
note: sensor.local_air_hint        # optional: a text sensor shown as an extra line (empty = hidden)
rooms:
  - name: Living room
    co2: sensor.living_room_co2
    humidity: sensor.living_room_humidity
    temperature: sensor.living_room_temperature
  - name: Bedroom
    co2: sensor.bedroom_co2
    humidity: sensor.bedroom_humidity
    temperature: sensor.bedroom_temperature
    window: binary_sensor.bedroom_window   # optional: switches to "keep airing / done / close it"
```

A room with more than one window: give `window` a list. The room counts as open when any of them is open, and
the airing time follows the window that has been open longest. The visual editor shows one window; a list is set
in YAML.

```yaml
  - name: Living room
    co2: sensor.living_room_co2
    window:
      - binary_sensor.living_room_front_window
      - binary_sensor.living_room_back_window
      - binary_sensor.living_room_tilt_window
```

**Best moment to air.** When a room needs air, the card also looks at the hourly forecast of the weather entity and
tells the best moment in the coming 12 hours: dry, little wind and as mild as possible, so you lose the least heat
(for example *Best moment to air: 14:00 · dry, 9 °C*). Hours between 23:00 and 07:00 are skipped. Air quality, pollen
and wood burning are not in a weather forecast: when one of them says no right now, the card points to a later hour.
Turn it off with `best_time: false`. A weather entity without an hourly forecast shows no line.

Separate outdoor sensors can replace the weather entity: `outdoor_temperature`, `outdoor_humidity`, `rain`
(a rain rate sensor in mm/h or a binary sensor) and `wind` (km/h or Beaufort).

| Threshold | Default | Meaning |
| --- | --- | --- |
| `co2_air` | 1000 | CO₂ (ppm) from which airing is advised |
| `co2_good` | 700 | CO₂ (ppm) at which an open window has done its job |
| `humidity_air` | 65 | indoor humidity (%) from which airing helps, if the outdoor air is drier |
| `aq_soft` / `aq_hard` | 7 / 9 | air quality index for "briefly" / "no" |
| `pollen_threshold` | 50 | pollen value (numeric sensors) from which pollen counts |
| `rain_soft` / `rain_hard` | 0.5 / 4 | rain (mm/h) for "briefly" / "no" |
| `wind_soft` / `wind_hard` | 40 / 60 | wind (km/h) for "briefly" / "no" |
| `cold` | 10 | outdoor temperature (°C) below which airing is kept short and an open window gets a "close it" reminder |
| `best_time` | `true` | show the best moment to air from the hourly forecast of the weather entity |

## Wood burning card

```yaml
type: custom:wood-burning-card
advice: sensor.stookwijzer_advice
air_quality: sensor.stookwijzer_air_quality_index  # optional
wind: sensor.stookwijzer_wind_speed                # optional
alert: binary_sensor.wood_burning_alert            # optional
show_forecast: true
```

The forecast comes from the action `stookwijzer.get_forecast` of the Stookwijzer integration. You can also point
`forecast_entity` at a sensor with a `forecast` attribute (a list of `datetime`, `advice` and `final`).

## Theming

The cards follow your Home Assistant theme. The colours of the window advice verdicts come from the standard
`--success-color`, `--warning-color` and `--error-color`. To set them for these cards only, add any of these to your
theme:

```yaml
air-advice-good-color: "#2e7d32"
air-advice-warning-color: "#8a5a00"
air-advice-bad-color: "#b3261e"
```

## How the data is updated

Both cards redraw when one of their entities changes, and once a minute for the open time of a window. The window
advice card subscribes to the hourly forecast of the weather entity, just like the built-in weather forecast card; Home
Assistant pushes a new forecast when the weather integration has one. The wood burning card asks the action
`stookwijzer.get_forecast` at most once every 30 minutes, shared by all cards on the page.

## Privacy and data use

The cards only read entities in your own Home Assistant, the hourly forecast of your weather entity and the forecast
of the Stookwijzer integration through Home Assistant's own WebSocket API. They do not contact any other service and
store nothing.

## Known limitations

- The advice is a rule of thumb from your own sensors, not a measurement of the air outside your window.
- The best moment to air only looks at the weather (rain, wind and temperature) per hour. Air quality, pollen and wood
  burning advice are taken from now.
- The visual editor shows one window per room; more windows per room are set in YAML.

## Removal

Remove the cards from your dashboards, then remove the resource (Settings → Dashboards → ⋮ → Resources) and the file
`air-advice-cards.js`.

## Languages

The cards follow your profile language and are available in English and Dutch. Set `language: en` or `language: nl`
on a card to choose one yourself.

### Nederlands

Twee dashboardkaarten die je bestaande sensoren omzetten in gewoon advies: **mag het raam open?** per kamer (ja, kort,
nee of niet nodig, en bij een open raam: blijven luchten, genoeg of dicht doen), met het beste luchtmoment van de
komende uren uit de uurverwachting, en het **stookadvies** voor vandaag en morgen in blokken van 6 uur uit de
Stookwijzer-integratie. De kaarten lezen alleen je eigen Home Assistant.

## Contributing

New ideas and extensions are always welcome: open an issue or a pull request.

## Licence

[MIT](LICENSE)

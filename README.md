# Air advice cards

[![Validate workflow status](https://img.shields.io/github/actions/workflow/status/the-cyberspace/air-advice-cards/validate.yml?branch=main&label=validate)](https://github.com/the-cyberspace/air-advice-cards/actions/workflows/validate.yml)
[![Licence](https://img.shields.io/github/license/the-cyberspace/air-advice-cards?label=licence)](https://github.com/the-cyberspace/air-advice-cards/blob/main/LICENSE)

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

### Manual

1. Download `air-advice-cards.js` from the latest release (or `dist/air-advice-cards.js`).
2. Copy it to `<config>/www/air-advice-cards.js`.
3. Add a dashboard resource (Settings → Dashboards → ⋮ → Resources), type **JavaScript module**. Change the
   version after `?v=` with every update, so browsers load the new file:

```yaml
url: /local/air-advice-cards.js?v=0.1.0
type: module
```

## Window advice card

```yaml
type: custom:window-advice-card
weather: weather.home              # outdoor temperature, humidity, wind and rain from the weather entity
burning: sensor.stookwijzer_advice # optional: wood burning advice (code_yellow / code_orange / code_red)
air_quality: sensor.stookwijzer_air_quality_index  # optional
pollen: sensor.pollen_level        # optional: a level, a number or a binary sensor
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

## Privacy

The cards only read entities in your own Home Assistant. They do not contact any other service.

## Licence

[MIT](LICENSE)

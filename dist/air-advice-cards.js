/*
 * Air advice cards for Home Assistant
 * https://github.com/the-cyberspace/air-advice-cards
 *
 * Two dashboard cards that share one set of helpers:
 * - window-advice-card: "Can the window open?" Per room: yes, briefly, no or not needed, with the reason. It weighs
 *   CO2 and humidity inside against the outdoor air: temperature, absolute humidity, air quality index, pollen,
 *   the wood burning advice (Stookwijzer), rain and wind. All thresholds can be changed.
 * - wood-burning-card: wood burning advice for today and tomorrow from the Stookwijzer integration of Home Assistant
 *   (blocks of 6 hours), with the air quality index, the wind and an optional burning alert.
 * The cards only read Home Assistant states and call the Home Assistant action stookwijzer.get_forecast, which
 * returns the data Home Assistant already has; they make no requests to other servers.
 *
 * MIT License, (c) 2026 the-cyberspace
 */
(() => {
  const AAC_VERSION = "0.4.3";
  const WINDOW_TAG = "window-advice-card";
  const WOOD_TAG = "wood-burning-card";
  const DOC_URL = "https://github.com/the-cyberspace/air-advice-cards";
  const VALUE_DOMAINS = ["sensor", "number", "input_number"];
  const OPEN_DOMAINS = ["binary_sensor", "cover", "input_boolean"];
  const LEVEL_DOMAINS = ["sensor", "binary_sensor", "input_select", "select"];
  const DAY = 86400000;
  const BLOCK = 6 * 3600e3;

  const I18N = {
    en: {
      window_card_name: "Window advice card",
      window_card_description: "Can the window open? Per room yes, briefly, no or not needed, with the reason: CO2, humidity, outdoor air, pollen, wood smoke, rain and wind.",
      wood_card_name: "Wood burning card",
      wood_card_description: "Wood burning advice for today and tomorrow from the Stookwijzer integration, with air quality and wind.",
      window_title: "Can the window open?",
      wood_title: "Wood burning advice",
      not_configured_window: "Add a room with a CO2 or humidity sensor.",
      not_configured_wood: "Choose the advice sensor of the Stookwijzer integration.",
      not_found: "Entity not found: {entity}",
      no_reading: "No reading",
      v_yes: "Yes",
      v_short: "Briefly",
      v_no: "No",
      v_not_needed: "Not needed",
      v_open_ok: "Airing",
      v_close: "Close",
      v_enough: "Done",
      minutes_short: "{n} min",
      r_co2: "CO₂ {value}",
      r_humid: "humid ({value}), outside is drier",
      r_humid_no_gain: "humid ({value}), but outside is not drier",
      r_fresh: "air inside is fine",
      r_cold_short: "{n} minutes is enough in this cold",
      r_warm: "the outdoor air is fine",
      r_airing_left: "about {n} min to go",
      r_close_soon: "at most {n} more min in this cold, then close",
      r_airing_until: "until the CO2 is below {value}",
      r_enough: "aired enough, the window can close",
      r_cooling: "open for {n} min while it is {temp} outside, the room cools down",
      r_wetter: "outside is more humid than inside",
      r_wait: "wait: {reasons}",
      r_soft: "keep it short: {reasons}",
      r_outside: "outside: {reasons}",
      b_burning_red: "wood burning advice red",
      b_burning_orange: "wood burning advice orange",
      b_aq_hard: "poor outdoor air (index {value})",
      b_aq_soft: "moderate outdoor air (index {value})",
      b_pollen: "a lot of pollen",
      b_rain_hard: "heavy rain",
      b_rain_soft: "rain",
      b_wind_hard: "storm",
      b_wind_soft: "strong wind",
      outside: "Outside",
      outside_humidity: "{value} humidity",
      outside_ok: "no objections outside",
      code_yellow: "Yellow",
      code_orange: "Orange",
      code_red: "Red",
      code_unknown: "Unknown",
      now: "Now",
      today: "Today",
      tomorrow: "Tomorrow",
      d_yellow: "Burning is possible",
      d_yellow_from: "Burning is possible from {from} to {to}",
      d_yellow_from_night: "Burning is possible from {from} to {to} the next morning",
      d_orange: "Better not to burn",
      d_red: "Do not burn",
      d_unknown: "No forecast yet",
      d_preliminary: "preliminary",
      d_known_until: "known until {time}",
      w_low_wind: "Little wind ({value}): the smoke hangs around",
      w_aq: "The air quality is already {value}",
      alert_on: "Burning alert",
      aq: "Air quality index",
      wind: "Wind",
      forecast_error: "The forecast is not available: {error}",
      no_entry: "no Stookwijzer configuration found; set config_entry_id",
      source_stookwijzer: "Stookwijzer, via Home Assistant",
      err_config: "Invalid configuration",
      err_entity: "Invalid entity ID: {key}",
      err_number: "{key} must be a number",
      err_list: "{key} must be a list",
      e_name: "Title",
      e_icon: "Icon",
      e_language: "Language",
      e_rooms: "Rooms",
      e_room_name: "Name",
      e_room_co2: "CO2 sensor",
      e_room_humidity: "Humidity sensor",
      e_room_temperature: "Temperature sensor",
      e_room_window: "Window or door contact (several windows: a list in YAML)",
      e_section_rooms: "Rooms",
      e_section_outside: "Outside",
      e_section_thresholds: "Thresholds",
      e_section_display: "Display",
      e_weather: "Weather entity",
      e_outdoor_temperature: "Outdoor temperature",
      e_outdoor_humidity: "Outdoor humidity",
      e_rain: "Rain rate (mm/h) or rain sensor",
      e_wind: "Wind speed",
      e_air_quality: "Air quality index",
      e_pollen: "Pollen",
      e_burning: "Wood burning advice (Stookwijzer)",
      e_note: "Extra line (sensor)",
      e_co2_air: "Air from CO2 (ppm)",
      e_co2_good: "CO2 aired enough (ppm)",
      e_humidity_air: "Air from humidity (%)",
      e_aq_soft: "Air quality: keep it short from",
      e_aq_hard: "Air quality: wait from",
      e_pollen_threshold: "Pollen: a lot from (number)",
      e_rain_soft: "Rain: keep it short from (mm/h)",
      e_rain_hard: "Rain: wait from (mm/h)",
      e_wind_soft: "Wind: keep it short from (km/h)",
      e_wind_hard: "Wind: wait from (km/h)",
      e_cold: "Cold below (°C)",
      e_show_outside: "Show the outdoor line",
      best_now: "Now is a good moment to air",
      best_at: "Best moment to air: {time} · {details}",
      best_at_tomorrow: "Best moment to air: tomorrow {time} · {details}",
      best_none: "No dry, calm moment to air in the next {n} hours",
      best_dry: "dry",
      e_best_time: "Show the best moment to air (hourly forecast of the weather entity)",
      e_advice: "Advice sensor (Stookwijzer)",
      e_config_entry_id: "Stookwijzer configuration ID",
      e_alert: "Burning alert (optional)",
      e_forecast_entity: "Entity with a forecast attribute (optional)",
      e_wind_low: "Little wind at or below (Beaufort)",
      e_show_forecast: "Show the blocks of 6 hours",
      h_weather: "Used for temperature, humidity, wind and rain when no separate sensor is set.",
      h_pollen: "A number (grains/m³ or index) or a text such as high or very high.",
      h_burning: "The advice sensor of the Stookwijzer integration, or a binary sensor for a burning alert.",
      h_note: "A sensor whose text is shown as an extra line under the heading, for example a local hint about crops or roadworks. Empty, unknown or off shows nothing.",
      h_config_entry_id: "Only needed when the card cannot find it itself.",
      h_forecast_entity: "Instead of the Stookwijzer action: a sensor with a list of {datetime, advice} items.",
    },
    nl: {
      window_card_name: "Raamadvieskaart",
      window_card_description: "Mag het raam open? Per ruimte ja, kort, nee of niet nodig, met de reden: CO2, vocht, buitenlucht, pollen, houtrook, regen en wind.",
      wood_card_name: "Stookadvieskaart",
      wood_card_description: "Stookadvies voor vandaag en morgen uit de Stookwijzer-integratie, met luchtkwaliteit en wind.",
      window_title: "Mag het raam open?",
      wood_title: "Stookadvies",
      not_configured_window: "Voeg een ruimte toe met een CO2- of vochtsensor.",
      not_configured_wood: "Kies de adviessensor van de Stookwijzer-integratie.",
      not_found: "Entiteit niet gevonden: {entity}",
      no_reading: "Geen meting",
      v_yes: "Ja",
      v_short: "Kort",
      v_no: "Nee",
      v_not_needed: "Niet nodig",
      v_open_ok: "Luchten",
      v_close: "Dicht",
      v_enough: "Klaar",
      minutes_short: "{n} min",
      r_co2: "CO₂ {value}",
      r_humid: "vochtig ({value}), buiten is droger",
      r_humid_no_gain: "vochtig ({value}), maar buiten is niet droger",
      r_fresh: "de lucht binnen is goed",
      r_cold_short: "{n} minuten is genoeg bij deze kou",
      r_warm: "de buitenlucht is goed",
      r_airing_left: "nog ongeveer {n} min",
      r_close_soon: "nog hooguit {n} min bij deze kou, dan dicht",
      r_airing_until: "tot de CO2 onder {value} is",
      r_enough: "genoeg gelucht, het raam mag dicht",
      r_cooling: "al {n} min open bij {temp} buiten, de kamer koelt af",
      r_wetter: "buiten is vochtiger dan binnen",
      r_wait: "wachten: {reasons}",
      r_soft: "houd het kort: {reasons}",
      r_outside: "buiten: {reasons}",
      b_burning_red: "stookwijzer rood",
      b_burning_orange: "stookwijzer oranje",
      b_aq_hard: "slechte buitenlucht (index {value})",
      b_aq_soft: "matige buitenlucht (index {value})",
      b_pollen: "veel pollen",
      b_rain_hard: "hevige regen",
      b_rain_soft: "regen",
      b_wind_hard: "storm",
      b_wind_soft: "harde wind",
      outside: "Buiten",
      outside_humidity: "{value} vocht",
      outside_ok: "buiten geen bezwaren",
      code_yellow: "Geel",
      code_orange: "Oranje",
      code_red: "Rood",
      code_unknown: "Onbekend",
      now: "Nu",
      today: "Vandaag",
      tomorrow: "Morgen",
      d_yellow: "Stoken kan",
      d_yellow_from: "Stoken kan van {from} tot {to}",
      d_yellow_from_night: "Stoken kan van {from} tot {to} de volgende ochtend",
      d_orange: "Liever niet stoken",
      d_red: "Niet stoken",
      d_unknown: "Nog geen verwachting",
      d_preliminary: "voorlopig",
      d_known_until: "bekend tot {time}",
      w_low_wind: "Weinig wind ({value}): de rook blijft hangen",
      w_aq: "De luchtkwaliteit is al {value}",
      alert_on: "Stookalert",
      aq: "Luchtkwaliteitsindex",
      wind: "Wind",
      forecast_error: "De verwachting is niet beschikbaar: {error}",
      no_entry: "geen Stookwijzer-configuratie gevonden; vul config_entry_id in",
      source_stookwijzer: "Stookwijzer, via Home Assistant",
      err_config: "Ongeldige configuratie",
      err_entity: "Ongeldige entiteit-ID: {key}",
      err_number: "{key} moet een getal zijn",
      err_list: "{key} moet een lijst zijn",
      e_name: "Titel",
      e_icon: "Pictogram",
      e_language: "Taal",
      e_rooms: "Ruimtes",
      e_room_name: "Naam",
      e_room_co2: "CO2-sensor",
      e_room_humidity: "Vochtsensor",
      e_room_temperature: "Temperatuursensor",
      e_room_window: "Raam- of deurcontact (meerdere ramen: een lijst in YAML)",
      e_section_rooms: "Ruimtes",
      e_section_outside: "Buiten",
      e_section_thresholds: "Drempels",
      e_section_display: "Weergave",
      e_weather: "Weer-entiteit",
      e_outdoor_temperature: "Buitentemperatuur",
      e_outdoor_humidity: "Luchtvochtigheid buiten",
      e_rain: "Regenintensiteit (mm/u) of regensensor",
      e_wind: "Windsnelheid",
      e_air_quality: "Luchtkwaliteitsindex",
      e_pollen: "Pollen",
      e_burning: "Stookadvies (Stookwijzer)",
      e_note: "Extra regel (sensor)",
      e_co2_air: "Luchten vanaf CO2 (ppm)",
      e_co2_good: "CO2 genoeg gelucht (ppm)",
      e_humidity_air: "Luchten vanaf vocht (%)",
      e_aq_soft: "Luchtkwaliteit: kort vanaf",
      e_aq_hard: "Luchtkwaliteit: wachten vanaf",
      e_pollen_threshold: "Pollen: veel vanaf (getal)",
      e_rain_soft: "Regen: kort vanaf (mm/u)",
      e_rain_hard: "Regen: wachten vanaf (mm/u)",
      e_wind_soft: "Wind: kort vanaf (km/u)",
      e_wind_hard: "Wind: wachten vanaf (km/u)",
      e_cold: "Koud onder (°C)",
      e_show_outside: "Regel met buitenlucht tonen",
      best_now: "Nu is een goed moment om te luchten",
      best_at: "Beste luchtmoment: {time} · {details}",
      best_at_tomorrow: "Beste luchtmoment: morgen {time} · {details}",
      best_none: "De komende {n} uur geen droog, rustig moment om te luchten",
      best_dry: "droog",
      e_best_time: "Beste luchtmoment tonen (uurverwachting van de weerentiteit)",
      e_advice: "Adviessensor (Stookwijzer)",
      e_config_entry_id: "Stookwijzer-configuratie-ID",
      e_alert: "Stookalert (optioneel)",
      e_forecast_entity: "Entiteit met een verwachtingsattribuut (optioneel)",
      e_wind_low: "Weinig wind bij of onder (Beaufort)",
      e_show_forecast: "Blokken van 6 uur tonen",
      h_weather: "Voor temperatuur, vocht, wind en regen als er geen aparte sensor is ingesteld.",
      h_pollen: "Een getal (korrels/m³ of index) of een tekst zoals hoog of zeer hoog.",
      h_burning: "De adviessensor van de Stookwijzer-integratie, of een binaire sensor voor een stookalert.",
      h_note: "Een sensor waarvan de tekst als extra regel onder de kop staat, bijvoorbeeld een lokale tip over gewassen of wegwerkzaamheden. Leeg, onbekend of uit toont niets.",
      h_config_entry_id: "Alleen nodig als de kaart hem zelf niet vindt.",
      h_forecast_entity: "In plaats van de Stookwijzer-actie: een sensor met een lijst van {datetime, advice}-items.",
    },
  };

  // ---------------------------------------------------------------------------------------------
  // Shared helpers (both cards)

  const pageLang = () => (typeof document !== "undefined" && document.documentElement && document.documentElement.lang) || (typeof navigator !== "undefined" && navigator.language) || "en";
  const langOf = (hass, cfg) => {
    const l = String((cfg && cfg.language) || (hass && hass.locale && hass.locale.language) || (hass && hass.language) || "en").toLowerCase();
    const short = l.slice(0, 2);
    return I18N[short] ? short : "en";
  };
  const tr = (lang, key, vars) => {
    let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isNum = (v) => v !== null && v !== undefined && typeof v !== "boolean" && String(v).trim() !== "" && Number.isFinite(Number(v));
  const domainOf = (id) => String(id || "").split(".")[0];
  const BAD = ["unknown", "unavailable", "", "none"];
  // optional extra line: the text state of a sensor; nothing when empty, unknown or off
  const noteText = (st) => {
    const v = st && typeof st.state === "string" ? st.state.trim() : "";
    return v && !BAD.includes(v.toLowerCase()) && v.toLowerCase() !== "off" ? v : "";
  };
  const numLocale = (hass, cfg) => {
    const nf = hass && hass.locale && hass.locale.number_format;
    if (nf === "comma_decimal") return "en-US";
    if (nf === "decimal_comma") return "de-DE";
    if (nf === "space_comma") return "fr-FR";
    if (nf === "none") return "en-US";
    return (cfg && cfg.language) || (hass && hass.locale && hass.locale.language) || (hass && hass.language) || "en";
  };
  const tzOf = (hass) => (hass && hass.locale && hass.locale.time_zone === "local") ? undefined : (hass && hass.config && hass.config.time_zone) || undefined;
  const hour12 = (hass) => {
    const f = hass && hass.locale && hass.locale.time_format;
    return f === "12" ? true : f === "24" ? false : undefined;
  };
  const partsIn = (ms, tz) => {
    const p = {};
    for (const x of new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms))) p[x.type] = x.value;
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
  };
  const dayOf = (ms, tz) => { const p = partsIn(ms, tz); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / DAY); };

  // the numeric state of an entity, or null (unknown, unavailable, text)
  const num = (hass, id) => {
    const st = id && hass && hass.states[id];
    return st && isNum(st.state) ? Number(st.state) : null;
  };

  // absolute humidity in g/m³ from temperature (°C) and relative humidity (%), Magnus formula
  const absHumidity = (t, rh) => {
    if (!isNum(t) || !isNum(rh)) return null;
    const es = 6.112 * Math.exp((17.62 * t) / (243.12 + t));
    return (216.7 * ((rh / 100) * es)) / (273.15 + t);
  };
  const toCelsius = (v, unit) => (v == null ? null : /F/.test(String(unit || "")) ? ((v - 32) * 5) / 9 : v);

  // wind speed in km/h from any Home Assistant wind unit, including Beaufort
  const BFT_KMH = [0, 3, 9, 16, 24, 34, 44, 56, 68, 81, 95, 110, 120];
  const toKmh = (v, unit) => {
    if (v == null || !isNum(v)) return null;
    const u = String(unit || "km/h").toLowerCase().replace(/\s/g, "");
    if (u === "m/s") return v * 3.6;
    if (u === "mph") return v * 1.609344;
    if (u === "kn" || u === "kt" || u === "knots") return v * 1.852;
    if (u === "ft/s") return v * 1.09728;
    if (u.startsWith("beaufort") || u === "bft") return BFT_KMH[Math.max(0, Math.min(12, Math.round(v)))];
    return v;
  };
  const toBft = (kmh) => {
    if (kmh == null) return null;
    const lim = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
    const i = lim.findIndex((x) => kmh < x);
    return i < 0 ? 12 : i;
  };

  // Stookwijzer code from the core advice sensor (code_yellow), a forecast item (yellow, geel), or a binary alert
  const burningCode = (v) => {
    const s = String(v == null ? "" : v).toLowerCase().replace(/^code[_ ]/, "");
    if (["yellow", "geel", "gelb", "jaune", "green", "groen", "grün"].includes(s)) return "yellow";
    if (["orange", "oranje"].includes(s)) return "orange";
    if (["red", "rood", "rot", "rouge", "on"].includes(s)) return "red";
    if (s === "off") return "yellow";
    return null;
  };
  const CODE_RANK = { yellow: 0, orange: 1, red: 2 };

  // pollen "a lot": a number at or above the threshold, or a text level such as high / hoog / very high
  const pollenHigh = (state, threshold) => {
    if (isNum(state)) return isNum(threshold) && Number(state) >= Number(threshold);
    const s = String(state || "").toLowerCase();
    return /(very ?high|zeer ?hoog|sehr ?hoch|très ?élevé|^high$|^hoog$|^hoch$|^élevé$|extreme|extreem)/.test(s);
  };

  // rain class from a weather condition
  const WEATHER_RAIN = { rainy: "soft", "snowy-rainy": "soft", snowy: "soft", pouring: "hard", hail: "hard", "lightning-rainy": "hard", lightning: "hard" };

  // ---------------------------------------------------------------------------------------------
  // Window advice: pure logic, so it can be tested without a browser

  const WINDOW_DEFAULTS = {
    co2_air: 1000, co2_good: 700, humidity_air: 65, aq_soft: 7, aq_hard: 9, pollen_threshold: 50,
    rain_soft: 0.5, rain_hard: 4, wind_soft: 40, wind_hard: 60, cold: 10,
  };

  // outside: { temp, absHum, aq, pollen (bool), burning (code), rain ("soft"/"hard"/null), windKmh }
  const outsideBlockers = (o, th) => {
    const hard = [], soft = [];
    if (o.burning === "red") hard.push(["b_burning_red"]);
    else if (o.burning === "orange") soft.push(["b_burning_orange"]);
    if (o.aq != null && o.aq >= th.aq_hard) hard.push(["b_aq_hard", { value: Math.round(o.aq) }]);
    else if (o.aq != null && o.aq >= th.aq_soft) soft.push(["b_aq_soft", { value: Math.round(o.aq) }]);
    if (o.pollen) soft.push(["b_pollen"]);
    if (o.rain === "hard") hard.push(["b_rain_hard"]);
    else if (o.rain === "soft") soft.push(["b_rain_soft"]);
    if (o.windKmh != null && o.windKmh >= th.wind_hard) hard.push(["b_wind_hard"]);
    else if (o.windKmh != null && o.windKmh >= th.wind_soft) soft.push(["b_wind_soft"]);
    return { hard, soft };
  };

  // how long to air: the colder outside compared to inside, the shorter
  const airingMinutes = (tIn, tOut, softCount) => {
    const d = isNum(tIn) && isNum(tOut) ? tIn - tOut : 10;
    const m = d >= 15 ? 5 : d >= 10 ? 10 : d >= 5 ? 15 : 30;
    return softCount ? Math.min(m, 5) : m;
  };

  // room: { co2, humidity, temp, open (bool|null), openMinutes }
  // returns { verdict: yes|short|no|not_needed|open_ok|close|enough|unknown, minutes, reasons: [[key, vars], ...] }
  const windowVerdict = (room, o, thIn) => {
    const th = { ...WINDOW_DEFAULTS, ...thIn };
    const { hard, soft } = outsideBlockers(o, th);
    if (room.co2 == null && room.humidity == null) return { verdict: "unknown", minutes: null, reasons: [], hard, soft };
    const ahIn = absHumidity(room.temp, room.humidity);
    const drier = ahIn != null && o.absHum != null && o.absHum <= ahIn - 1;
    const wetter = ahIn != null && o.absHum != null && o.absHum > ahIn + 0.5;
    const humid = room.humidity != null && room.humidity >= th.humidity_air;
    const co2High = room.co2 != null && room.co2 >= th.co2_air;
    const need = [];
    if (co2High) need.push(["r_co2", { co2: room.co2 }]);
    if (humid && drier) need.push(["r_humid", { humidity: room.humidity }]);
    const minutes = airingMinutes(room.temp, o.temp, soft.length);
    const cold = o.temp != null && o.temp < th.cold;
    const cooling = room.temp != null && o.temp != null && room.temp >= 25 && o.temp <= room.temp - 2;

    if (room.open) {
      const om = room.openMinutes == null ? 0 : room.openMinutes;
      if (hard.length) return { verdict: "close", minutes: null, reasons: [["r_wait", { list: hard }]], hard, soft };
      if (humid && wetter && !co2High) return { verdict: "close", minutes: null, reasons: [["r_wetter"]], hard, soft };
      if ((room.co2 == null || room.co2 < th.co2_good) && !(humid && drier) && !cooling && om >= 3) {
        return { verdict: "enough", minutes: null, reasons: [["r_enough"]], hard, soft };
      }
      if (cold && om >= minutes + 5 && !cooling) return { verdict: "close", minutes: null, reasons: [["r_cooling", { n: om, temp: o.temp }]], hard, soft };
      const left = minutes - om;
      if (left > 0) return { verdict: "open_ok", minutes: left, reasons: [["r_airing_left", { n: left }]], hard, soft };
      // cold: the window closes at minutes + 5 anyway, so name that end instead of a CO2 target it cannot reach in time
      if (cold && !cooling) {
        const rest = Math.max(minutes + 5 - om, 1);
        return { verdict: "open_ok", minutes: rest, reasons: [["r_close_soon", { n: rest }]], hard, soft };
      }
      return { verdict: "open_ok", minutes: null, reasons: [["r_airing_until", { co2: th.co2_good }]], hard, soft };
    }
    if (hard.length) return { verdict: "no", minutes: null, reasons: [["r_wait", { list: hard }], ...need], hard, soft };
    if (need.length && soft.length) return { verdict: "short", minutes, reasons: [...need, ["r_soft", { list: soft }]], hard, soft };
    if (need.length) return { verdict: cold ? "short" : "yes", minutes, reasons: cold ? [...need, ["r_cold_short", { n: minutes }]] : need, hard, soft };
    if (humid && !drier) return { verdict: "not_needed", minutes: null, reasons: [["r_humid_no_gain", { humidity: room.humidity }]], hard, soft };
    if (soft.length) return { verdict: "not_needed", minutes: null, reasons: [["r_fresh"], ["r_outside", { list: soft }]], hard, soft };
    if (cooling || !cold) return { verdict: "yes", minutes: cooling ? null : minutes, reasons: [cooling ? ["r_warm"] : ["r_fresh"]], hard, soft };
    return { verdict: "not_needed", minutes: null, reasons: [["r_fresh"]], hard, soft };
  };

  // The best hour to air in the coming hours from an hourly weather forecast ([{datetime, temperature, wind_speed,
  // precipitation, condition}]): no rain or wind objection and the mildest temperature (least heat lost), only between
  // fromHour and toHour local time. Only the weather counts per hour; air quality, pollen and wood burning have their own
  // forecasts. When one of those says no right now (opts.nowBlocked), the current hour is skipped.
  // Returns { t, temp, windKmh, now } (now = the current hour is as good), { none: true } or null (no forecast).
  const bestAiringHour = (forecast, thIn, now, tz, opts = {}) => {
    if (!Array.isArray(forecast) || !forecast.length) return null;
    const th = { ...WINDOW_DEFAULTS, ...thIn };
    const hours = opts.hours || 12, fromHour = opts.fromHour == null ? 7 : opts.fromHour, toHour = opts.toHour == null ? 23 : opts.toHour;
    const cands = [];
    for (const f of forecast) {
      const t = Date.parse(f && f.datetime);
      if (!Number.isFinite(t) || t + 3600e3 <= now || t > now + hours * 3600e3) continue;
      if (opts.nowBlocked && t <= now) continue;
      const h = partsIn(t, tz).h;
      if (h < fromHour || h >= toHour) continue;
      const temp = isNum(f.temperature) ? toCelsius(Number(f.temperature), opts.tempUnit) : null;
      const windKmh = isNum(f.wind_speed) ? toKmh(Number(f.wind_speed), opts.windUnit) : null;
      const rain = isNum(f.precipitation)
        ? (Number(f.precipitation) >= th.rain_hard ? "hard" : Number(f.precipitation) >= th.rain_soft ? "soft" : null)
        : WEATHER_RAIN[f.condition] || null;
      const { hard, soft } = outsideBlockers({ temp, windKmh, rain }, th);
      if (!hard.length && !soft.length) cands.push({ t, temp, windKmh });
    }
    if (!cands.length) return { none: true, hours };
    const best = cands.reduce((a, b) => ((b.temp != null ? b.temp : -99) > (a.temp != null ? a.temp : -99) + 0.5 ? b : a));
    const cur = cands[0].t <= now ? cands[0] : null;
    const nowOk = cur && (cur === best || (cur.temp != null && best.temp != null && cur.temp >= best.temp - 1));
    return nowOk ? { ...cur, now: true } : { ...best, now: false };
  };

  // ---------------------------------------------------------------------------------------------
  // Wood burning: pure logic

  // forecast items from stookwijzer.get_forecast ({datetime, advice, final}) or an attribute list
  // ({datetime|t|time, advice|advies, final|definitief}) → [{ t, code, final }], sorted, only blocks not yet over
  const normaliseForecast = (list, now) => {
    if (!Array.isArray(list)) return [];
    return list.map((f) => {
      if (!f || typeof f !== "object") return null;
      const t = Date.parse(f.datetime || f.t || f.time || "");
      if (!Number.isFinite(t)) return null;
      const final = f.final !== undefined ? f.final : f.definitief;
      return { t, code: burningCode(f.advice !== undefined ? f.advice : f.advies), final: final === true || final === "True" || final === "true" };
    }).filter((f) => f && f.t + BLOCK > now).sort((a, b) => a.t - b.t);
  };

  // summary for one day (day number in the Home Assistant time zone): worst code, the first run of yellow blocks,
  // and whether every block is final
  const daySummary = (blocks, day, tz, now) => {
    const own = blocks.filter((b) => dayOf(b.t, tz) === day || dayOf(b.t + BLOCK - 1, tz) === day);
    const known = own.filter((b) => b.code);
    if (!known.length) return { code: null, blocks: own, okFrom: null, okTo: null, final: false, knownUntil: null };
    const code = known.reduce((w, b) => (CODE_RANK[b.code] > CODE_RANK[w] ? b.code : w), "yellow");
    let okFrom = null, okTo = null;
    for (const b of known) {
      if (b.code === "yellow") {
        if (okFrom === null) okFrom = Math.max(b.t, now);
        if (okTo === null || b.t <= okTo) okTo = b.t + BLOCK;
      } else if (okFrom !== null) break;
    }
    const end = known[known.length - 1].t + BLOCK;
    // the forecast stops before the end of this day: say until when it is known
    const knownUntil = dayOf(end, tz) === day ? end : null;
    // the yellow run ends after midnight (e.g. 22:00 to 04:00): say so, "from 22:00 to 04:00" reads as backwards
    const okNextDay = okTo !== null && dayOf(okTo - 1, tz) > day;
    return { code, blocks: own, okFrom, okTo, okNextDay, final: known.every((b) => b.final), knownUntil };
  };

  // one state line (STYLE.md section 6): kind "", "warning" or "error"; no icon = loading spinner
  const msg = (kind, icon, text) => `<div class="tc-msg${kind ? " " + kind : ""}" role="${kind ? "alert" : "status"}">${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : `<ha-spinner size="small"></ha-spinner>`}<span>${esc(text)}</span></div>`;

  const langOptions = [{ value: "en", label: "English" }, { value: "nl", label: "Nederlands" }];
  const formLabels = (t) => ({
    computeLabel: (s) => (I18N.en["e_" + s.name] ? t("e_" + s.name) : undefined),
    computeHelper: (s) => (I18N.en["h_" + s.name] ? t("h_" + s.name) : undefined),
  });
  const boxNum = (min, max, step) => ({ number: { min, max, step, mode: "box" } });
  // a room's window: one entity ID or a list (a living room with several windows); empty entries are ignored
  const windowIds = (w) => (Array.isArray(w) ? w : [w]).filter((x) => typeof x === "string" && x);
  // open = any of the windows is open; openMinutes = the window that has been open longest; null when no state is known
  const windowState = (states, w, now) => {
    const known = windowIds(w).map((id) => states[id]).filter(Boolean);
    if (!known.length) return { open: null, openMinutes: null };
    const open = known.filter((st) => ["on", "open", "opening"].includes(st.state));
    if (!open.length) return { open: false, openMinutes: null };
    const mins = open.map((st) => Date.parse(st.last_changed)).filter(Number.isFinite).map((t) => Math.max(0, Math.floor((now - t) / 60000)));
    return { open: true, openMinutes: mins.length ? Math.max(...mins) : null };
  };

  // shared base for both cards: config checks, hass updates, formatting
  class AirAdviceBase extends HTMLElement {
    _check(config, entityKeys, numberKeys, listKeys) {
      const lang = langOf(this._hass || { language: pageLang() }, config && typeof config === "object" ? config : null);
      const err = (k, v) => new Error(tr(lang, k, v));
      if (!config || typeof config !== "object" || Array.isArray(config)) throw err("err_config");
      for (const k of entityKeys) {
        if (config[k] !== undefined && config[k] !== null && config[k] !== "" && (typeof config[k] !== "string" || !config[k].includes("."))) throw err("err_entity", { key: k });
      }
      for (const k of numberKeys) {
        if (config[k] !== undefined && config[k] !== null && config[k] !== "" && !isNum(config[k])) throw err("err_number", { key: k });
      }
      for (const k of listKeys) {
        if (config[k] !== undefined && config[k] !== null && !Array.isArray(config[k])) throw err("err_list", { key: k });
      }
    }
    set hass(hass) {
      const old = this._hass;
      this._hass = hass;
      if (!this._config) return;
      const changed = !old || old.locale !== hass.locale || old.themes !== hass.themes ||
        this._entities().some((id) => old.states[id] !== hass.states[id]);
      if (changed) this._update();
    }
    get hass() { return this._hass; }
    connectedCallback() {
      // once a minute: open durations and the time of day
      if (!this._timer) this._timer = setInterval(() => { if (this._hass && this._config) this._tick(); }, 60000);
      if (this._hass && this._config) this._update();
    }
    disconnectedCallback() {
      if (this._timer) { clearInterval(this._timer); this._timer = null; }
    }
    _tick() { this._render(); }
    _update() { this._render(); }
    getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
    _t(k, v) { return tr(this._lang || "en", k, v); }
    _num(v, digits = 0) {
      return new Intl.NumberFormat(numLocale(this._hass, this._config), { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(v);
    }
    _unit(id, v, digits = 0) {
      const st = this._hass.states[id];
      const u = st && st.attributes.unit_of_measurement;
      const text = this._num(v, digits);
      return u ? (u === "%" ? `${text}${u}` : `${text} ${u}`) : text;
    }
    _time(ms) {
      return new Intl.DateTimeFormat(numLocale(this._hass, this._config), { hour: "2-digit", minute: "2-digit", timeZone: tzOf(this._hass), hour12: hour12(this._hass) }).format(new Date(ms));
    }
    _head(icon, title, sub, aside) {
      return `<div class="tc-head"><span class="tc-icon"><ha-icon icon="${esc(icon)}"></ha-icon></span>
        <div class="tc-titles"><div class="tc-title">${esc(title)}</div>${sub ? `<div class="tc-sub">${sub}</div>` : ""}</div>${aside ? `<div class="tc-aside">${aside}</div>` : ""}</div>`;
    }
    _paint(css, body) {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${css}</style><ha-card>${body}</ha-card>`;
      const root = this.shadowRoot;
      root.querySelectorAll("[data-more]").forEach((el) => el.addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.more }, bubbles: true, composed: true }));
      }));
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Card 1: window advice

  class WindowAdviceCard extends AirAdviceBase {
    static getStubConfig(hass) {
      const states = (hass && hass.states) || {};
      const ids = Object.keys(states);
      const attr = (id) => states[id].attributes || {};
      const name = (id) => attr(id).friendly_name || id;
      const co2 = ids.filter((id) => domainOf(id) === "sensor" && (attr(id).device_class === "carbon_dioxide")).slice(0, 3);
      const cfg = { rooms: co2.map((id) => ({ name: String(name(id)).replace(/\s*(CO2|CO₂|carbon dioxide|kooldioxide).*$/i, "") || name(id), co2: id })) };
      const weather = ids.find((id) => domainOf(id) === "weather");
      if (weather) cfg.weather = weather;
      const burning = ids.find((id) => /^sensor\.stookwijzer.*advi/.test(id));
      if (burning) cfg.burning = burning;
      return cfg;
    }

    static getConfigForm() {
      const lang = langOf({ language: pageLang() });
      const t = (k) => tr(lang, k);
      const ent = (domain) => ({ entity: { filter: { domain } } });
      return {
        schema: [
          { name: "name", selector: { text: {} } },
          {
            type: "expandable", name: "", title: t("e_section_rooms"), flatten: true, expanded: true, icon: "mdi:door-open",
            schema: [{
              name: "rooms",
              selector: {
                object: {
                  multiple: true,
                  label_field: "name",
                  description_field: "co2",
                  fields: {
                    name: { label: t("e_room_name"), required: true, selector: { text: {} } },
                    co2: { label: t("e_room_co2"), selector: ent(VALUE_DOMAINS) },
                    humidity: { label: t("e_room_humidity"), selector: ent(VALUE_DOMAINS) },
                    temperature: { label: t("e_room_temperature"), selector: ent(VALUE_DOMAINS) },
                    window: { label: t("e_room_window"), selector: ent(OPEN_DOMAINS) },
                  },
                },
              },
            }],
          },
          {
            type: "expandable", name: "", title: t("e_section_outside"), flatten: true, icon: "mdi:weather-partly-cloudy",
            schema: [
              { name: "weather", selector: ent(["weather"]) },
              { type: "grid", name: "", schema: [
                { name: "outdoor_temperature", selector: ent(VALUE_DOMAINS) },
                { name: "outdoor_humidity", selector: ent(VALUE_DOMAINS) },
                { name: "rain", selector: ent(["sensor", "binary_sensor"]) },
                { name: "wind", selector: ent(VALUE_DOMAINS) },
              ] },
              { name: "air_quality", selector: ent(VALUE_DOMAINS) },
              { name: "pollen", selector: ent(LEVEL_DOMAINS) },
              { name: "burning", selector: ent(["sensor", "binary_sensor"]) },
              { name: "note", selector: ent(["sensor", "input_text"]) },
            ],
          },
          {
            type: "expandable", name: "", title: t("e_section_thresholds"), flatten: true, icon: "mdi:tune-variant",
            schema: [
              { type: "grid", name: "", schema: [
                { name: "co2_air", selector: boxNum(400, 5000, 50) },
                { name: "co2_good", selector: boxNum(400, 5000, 50) },
                { name: "humidity_air", selector: boxNum(30, 100, 1) },
                { name: "cold", selector: boxNum(-30, 30, 1) },
                { name: "aq_soft", selector: boxNum(0, 500, "any") },
                { name: "aq_hard", selector: boxNum(0, 500, "any") },
                { name: "pollen_threshold", selector: boxNum(0, 10000, "any") },
                { name: "rain_soft", selector: boxNum(0, 100, "any") },
                { name: "rain_hard", selector: boxNum(0, 100, "any") },
                { name: "wind_soft", selector: boxNum(0, 200, 1) },
                { name: "wind_hard", selector: boxNum(0, 200, 1) },
              ] },
            ],
          },
          {
            type: "expandable", name: "", title: t("e_section_display"), flatten: true, icon: "mdi:eye-outline",
            schema: [
              { type: "grid", name: "", schema: [
                { name: "icon", selector: { icon: {} } },
                { name: "language", selector: { select: { mode: "dropdown", options: langOptions } } },
              ] },
              { name: "show_outside", selector: { boolean: {} } },
              { name: "best_time", selector: { boolean: {} } },
            ],
          },
        ],
        ...formLabels(t),
      };
    }

    setConfig(config) {
      this._check(config, ["weather", "outdoor_temperature", "outdoor_humidity", "rain", "wind", "air_quality", "pollen", "burning", "note"],
        Object.keys(WINDOW_DEFAULTS), ["rooms"]);
      for (const r of config.rooms || []) {
        if (!r || typeof r !== "object") throw new Error(tr(langOf(this._hass, config), "err_list", { key: "rooms" }));
        const w = r.window;
        if (w !== undefined && w !== null && w !== "" && (Array.isArray(w) ? w : [w]).some((x) => typeof x !== "string" || !x.includes("."))) {
          throw new Error(tr(langOf(this._hass, config), "err_entity", { key: "window" }));
        }
      }
      this._config = { show_outside: true, best_time: true, ...config };
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      if (this._hass) this._update();
    }

    getCardSize() { return 2 + (this._config && this._config.rooms ? this._config.rooms.length : 1); }

    _entities() {
      const c = this._config;
      return [c.weather, c.outdoor_temperature, c.outdoor_humidity, c.rain, c.wind, c.air_quality, c.pollen, c.burning, c.note,
        ...(c.rooms || []).flatMap((r) => (r ? [r.co2, r.humidity, r.temperature, ...windowIds(r.window)] : []))].filter((x) => typeof x === "string" && x);
    }

    // hourly forecast of the weather entity, the same subscription the built-in weather forecast card uses
    _update() {
      this._subscribeForecast();
      this._render();
    }
    _subscribeForecast() {
      const c = this._config, h = this._hass;
      const want = c && c.best_time !== false && c.weather && h && h.states[c.weather] && h.connection ? c.weather : null;
      if (want === this._fcEntity) return;
      this._unsubscribeForecast();
      this._fcEntity = want;
      this._fc = null;
      if (!want) return;
      const supported = Number(h.states[want].attributes.supported_features) || 0;
      if (!(supported & 2)) return; // no hourly forecast
      try {
        this._fcUnsub = h.connection.subscribeMessage((ev) => {
          this._fc = (ev && ev.forecast) || [];
          this._render();
        }, { type: "weather/subscribe_forecast", forecast_type: "hourly", entity_id: want });
      } catch (e) { this._fcUnsub = null; }
    }
    _unsubscribeForecast() {
      const u = this._fcUnsub;
      this._fcUnsub = null;
      if (u) Promise.resolve(u).then((f) => { if (typeof f === "function") f(); }).catch(() => {});
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this._unsubscribeForecast();
      this._fcEntity = null;
    }

    _thresholds() {
      const c = this._config, th = {};
      for (const k of Object.keys(WINDOW_DEFAULTS)) th[k] = isNum(c[k]) ? Number(c[k]) : WINDOW_DEFAULTS[k];
      return th;
    }

    // the outdoor situation from the configured entities, with the weather entity as fallback
    _outside(th) {
      const c = this._config, h = this._hass;
      const w = c.weather && h.states[c.weather];
      const wa = (w && w.attributes) || {};
      const unit = (id) => id && h.states[id] && h.states[id].attributes.unit_of_measurement;
      let temp = toCelsius(num(h, c.outdoor_temperature), unit(c.outdoor_temperature));
      if (temp == null && isNum(wa.temperature)) temp = toCelsius(Number(wa.temperature), wa.temperature_unit);
      let hum = num(h, c.outdoor_humidity);
      if (hum == null && isNum(wa.humidity)) hum = Number(wa.humidity);
      let windKmh = toKmh(num(h, c.wind), unit(c.wind));
      if (windKmh == null && isNum(wa.wind_speed)) windKmh = toKmh(Number(wa.wind_speed), wa.wind_speed_unit);
      let rain = null;
      const rs = c.rain && h.states[c.rain];
      if (rs && domainOf(c.rain) === "binary_sensor") rain = rs.state === "on" ? "soft" : null;
      else if (rs && isNum(rs.state)) rain = Number(rs.state) >= th.rain_hard ? "hard" : Number(rs.state) >= th.rain_soft ? "soft" : null;
      else if (w) rain = WEATHER_RAIN[w.state] || null;
      const ps = c.pollen && h.states[c.pollen];
      const bs = c.burning && h.states[c.burning];
      return {
        temp, humidity: hum, absHum: absHumidity(temp, hum), windKmh, rain,
        aq: num(h, c.air_quality),
        pollen: ps ? pollenHigh(ps.state, th.pollen_threshold) : false,
        burning: bs && !BAD.includes(bs.state) ? burningCode(bs.state) : null,
      };
    }

    _reason(r) {
      const [key, v] = r;
      if (!v) return this._t(key);
      if (v.list) return this._t(key, { reasons: v.list.map((b) => this._t(b[0], b[1])).join(", ") });
      if (v.co2 != null) return this._t(key, { value: `${this._num(v.co2)} ppm` });
      if (v.humidity != null) return this._t(key, { value: `${this._num(v.humidity)}%` });
      if (v.temp != null) return this._t(key, { n: v.n, temp: `${this._num(v.temp)} °C` });
      return this._t(key, v);
    }

    _render() {
      const c = this._config, h = this._hass;
      if (!c || !h) return;
      const lang = this._lang = langOf(h, c);
      const t = (k, v) => tr(lang, k, v);
      const title = c.name === undefined || c.name === null ? t("window_title") : String(c.name);
      const icon = c.icon || "mdi:window-open-variant";
      const rooms = (c.rooms || []).filter((r) => r && (r.co2 || r.humidity));
      const missing = this._entities().filter((id) => !h.states[id]);
      const th = this._thresholds();
      const o = this._outside(th);
      const now = Date.now();
      let sub = "";
      if (c.show_outside !== false) {
        const bits = [];
        if (o.temp != null) bits.push(`${this._num(o.temp, 1)} °C`);
        if (o.humidity != null) bits.push(t("outside_humidity", { value: `${this._num(o.humidity)}%` }));
        const { hard, soft } = outsideBlockers(o, th);
        const bl = [...hard, ...soft].map((b) => this._t(b[0], b[1]));
        bits.push(bl.length ? bl.join(", ") : t("outside_ok"));
        sub = `${esc(t("outside"))}: ${esc(bits.join(" · "))}`;
      }
      const parts = [this._head(icon, title, sub, "")];
      const ns = c.note && h.states[c.note];
      const note = noteText(ns);
      if (note) parts.push(msg("", (ns.attributes && ns.attributes.icon) || "mdi:information-outline", note));
      if (!rooms.length) parts.push(msg("", "mdi:information-outline", t("not_configured_window")));
      for (const id of missing) parts.push(msg("warning", "mdi:alert-outline", t("not_found", { entity: id })));
      let needAir = false;
      const rows = rooms.map((r) => {
        const { open, openMinutes } = windowState(h.states, r.window, now);
        const room = {
          co2: num(h, r.co2), humidity: num(h, r.humidity),
          temp: toCelsius(num(h, r.temperature), r.temperature && h.states[r.temperature] && h.states[r.temperature].attributes.unit_of_measurement),
          open, openMinutes,
        };
        const v = windowVerdict(room, o, th);
        if (["yes", "short", "no"].includes(v.verdict) || v.reasons.some((x) => x[0] === "r_co2" || x[0] === "r_humid")) needAir = true;
        const label = v.verdict === "unknown" ? t("no_reading") : t("v_" + v.verdict);
        const chip = v.minutes && ["short", "yes"].includes(v.verdict) ? `${label} · ${t("minutes_short", { n: v.minutes })}` : label;
        const vals = [];
        if (room.co2 != null) vals.push(`CO₂ ${this._num(room.co2)} ppm`);
        if (room.humidity != null) vals.push(`${this._num(room.humidity)}%`);
        if (room.temp != null) vals.push(`${this._num(room.temp, 1)} °C`);
        const more = r.co2 || r.humidity;
        return `<div class="room">
          <button class="room-main" data-more="${esc(more)}">
            <span class="room-name">${open ? `<ha-icon icon="mdi:window-open-variant"></ha-icon>` : ""}${esc(r.name || more)}</span>
            <span class="room-vals">${esc(vals.join(" · "))}</span>
            <span class="room-why">${esc(v.reasons.map((x) => this._reason(x)).join("; "))}</span>
          </button>
          <span class="verdict v-${v.verdict}">${esc(chip)}</span>
        </div>`;
      });
      // the best moment to air in the coming hours (only when a room needs air or the outside says no now)
      if (needAir && c.best_time !== false && this._fc) {
        const wa = (c.weather && h.states[c.weather] && h.states[c.weather].attributes) || {};
        const other = outsideBlockers({ aq: o.aq, pollen: o.pollen, burning: o.burning }, th);
        const best = bestAiringHour(this._fc, th, now, tzOf(h), { tempUnit: wa.temperature_unit, windUnit: wa.wind_speed_unit, nowBlocked: other.hard.length > 0 });
        if (best && best.none) parts.push(msg("", "mdi:clock-alert-outline", t("best_none", { n: best.hours })));
        else if (best && best.now) parts.push(msg("", "mdi:clock-check-outline", t("best_now")));
        else if (best) {
          const details = [t("best_dry")];
          if (best.temp != null) details.push(`${this._num(best.temp, 0)} °C`);
          const tomorrow = dayOf(best.t, tzOf(h)) > dayOf(now, tzOf(h));
          parts.push(msg("", "mdi:clock-outline", t(tomorrow ? "best_at_tomorrow" : "best_at", { time: this._time(best.t), details: details.join(", ") })));
        }
      }
      if (rows.length) parts.push(`<div class="rooms">${rows.join("")}</div>`);
      this._paint(BASE_CSS + WINDOW_CSS, parts.join(""));
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Card 2: wood burning advice

  // one fetch per Stookwijzer configuration, shared by all cards on the page; the action only returns what
  // Home Assistant already has, so this causes no extra request to the Stookwijzer service
  const FORECAST_CACHE = new Map();
  const FORECAST_MAX_AGE = 30 * 60000;

  class WoodBurningCard extends AirAdviceBase {
    static getStubConfig(hass) {
      const ids = Object.keys((hass && hass.states) || {});
      const pick = (re) => ids.find((id) => re.test(id));
      const cfg = {};
      const advice = pick(/^sensor\.stookwijzer.*advi/);
      if (advice) cfg.advice = advice;
      const aq = pick(/^sensor\.stookwijzer.*(air_quality|luchtkwaliteit)/);
      if (aq) cfg.air_quality = aq;
      const wind = pick(/^sensor\.stookwijzer.*wind/);
      if (wind) cfg.wind = wind;
      return cfg;
    }

    static getConfigForm() {
      const lang = langOf({ language: pageLang() });
      const t = (k) => tr(lang, k);
      const ent = (domain) => ({ entity: { filter: { domain } } });
      return {
        schema: [
          { name: "name", selector: { text: {} } },
          { name: "advice", required: true, selector: { entity: { filter: { domain: "sensor" } } } },
          { type: "grid", name: "", schema: [
            { name: "air_quality", selector: ent(VALUE_DOMAINS) },
            { name: "wind", selector: ent(VALUE_DOMAINS) },
          ] },
          { name: "alert", selector: ent(["binary_sensor", "input_boolean"]) },
          {
            type: "expandable", name: "", title: t("e_section_thresholds"), flatten: true, icon: "mdi:tune-variant",
            schema: [
              { type: "grid", name: "", schema: [
                { name: "wind_low", selector: boxNum(0, 12, 1) },
                { name: "aq_soft", selector: boxNum(0, 500, "any") },
              ] },
            ],
          },
          {
            type: "expandable", name: "", title: t("e_section_display"), flatten: true, icon: "mdi:eye-outline",
            schema: [
              { type: "grid", name: "", schema: [
                { name: "icon", selector: { icon: {} } },
                { name: "language", selector: { select: { mode: "dropdown", options: langOptions } } },
              ] },
              { name: "show_forecast", selector: { boolean: {} } },
              { name: "config_entry_id", selector: { text: {} } },
              { name: "forecast_entity", selector: ent(["sensor"]) },
            ],
          },
        ],
        ...formLabels(t),
      };
    }

    setConfig(config) {
      this._check(config, ["advice", "air_quality", "wind", "alert", "forecast_entity"], ["wind_low", "aq_soft"], []);
      this._config = { show_forecast: true, wind_low: 1, aq_soft: 7, ...config };
      this._forecast = null;
      this._fcError = null;
      this._entry = null;
      this._noEntry = false;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      if (this._hass) this._update();
    }

    getCardSize() { return this._config && this._config.show_forecast === false ? 3 : 5; }

    _entities() {
      const c = this._config;
      return [c.advice, c.air_quality, c.wind, c.alert, c.forecast_entity].filter((x) => typeof x === "string" && x);
    }

    _update() {
      this._loadForecast();
      this._render();
    }
    _tick() {
      this._loadForecast();
      this._render();
    }

    async _findEntry() {
      const c = this._config, h = this._hass;
      if (c.config_entry_id) return String(c.config_entry_id);
      if (this._entry) return this._entry;
      try {
        const r = await h.callWS({ type: "config/entity_registry/get", entity_id: c.advice });
        if (r && r.config_entry_id) return (this._entry = r.config_entry_id);
      } catch (e) { /* not allowed for every user: try the list of entries */ }
      try {
        const l = await h.callWS({ type: "config_entries/get", domain: "stookwijzer" });
        if (Array.isArray(l) && l.length === 1) return (this._entry = l[0].entry_id);
      } catch (e) { /* fall through */ }
      return null;
    }

    // forecast from the Stookwijzer action, at most once per 30 minutes or when the advice sensor updates
    async _loadForecast() {
      const c = this._config, h = this._hass;
      if (!c || !h || c.forecast_entity || c.show_forecast === false || !c.advice || !h.states[c.advice] || this._loading || this._noEntry) return;
      const stamp = h.states[c.advice].last_updated;
      this._loading = true;
      try {
        const entry = await this._findEntry();
        if (!entry) throw new Error(this._t("no_entry"));
        let hit = FORECAST_CACHE.get(entry);
        if (!hit || hit.stamp !== stamp || (!hit.pending && Date.now() - hit.at >= FORECAST_MAX_AGE)) {
          const entryHit = { stamp, at: Date.now(), list: null, pending: null };
          entryHit.pending = h.callWS({ type: "call_service", domain: "stookwijzer", service: "get_forecast", service_data: { config_entry_id: entry }, return_response: true })
            .then((r) => {
              entryHit.list = (r && r.response && r.response.forecast) || [];
              entryHit.pending = null;
              entryHit.at = Date.now();
              return entryHit.list;
            }, (e) => {
              if (FORECAST_CACHE.get(entry) === entryHit) FORECAST_CACHE.delete(entry);
              throw e;
            });
          FORECAST_CACHE.set(entry, entryHit);
          hit = entryHit;
        }
        const list = hit.pending ? await hit.pending : hit.list;
        if (this._forecast === list && !this._fcError) return;
        this._forecast = list;
        this._fcError = null;
      } catch (e) {
        if (!this._entry && !c.config_entry_id) this._noEntry = true;
        this._fcError = (e && (e.message || e.code)) || String(e);
      } finally {
        this._loading = false;
      }
      this._render();
    }

    _forecastList() {
      const c = this._config, h = this._hass;
      if (c.forecast_entity) {
        const st = h.states[c.forecast_entity];
        const a = (st && st.attributes) || {};
        return a.forecast || a.verwachting || [];
      }
      return this._forecast || [];
    }

    _dayLine(label, s) {
      const t = (k, v) => this._t(k, v);
      let text = t("d_unknown");
      if (s.code === "yellow") text = t("d_yellow");
      else if (s.code && s.okFrom !== null) text = t(s.okNextDay ? "d_yellow_from_night" : "d_yellow_from", { from: this._time(s.okFrom), to: this._time(s.okTo) });
      else if (s.code) text = t("d_" + s.code);
      const notes = [];
      if (s.code && !s.final) notes.push(t("d_preliminary"));
      if (s.code && s.knownUntil) notes.push(t("d_known_until", { time: this._time(s.knownUntil) }));
      const prelim = notes.length ? ` <span class="prelim">(${esc(notes.join(", "))})</span>` : "";
      return `<div class="day"><span class="sw c-${s.code || "none"}"></span><span class="day-label">${esc(label)}</span><span class="day-text">${esc(text)}${prelim}</span></div>`;
    }

    _render() {
      const c = this._config, h = this._hass;
      if (!c || !h) return;
      const lang = this._lang = langOf(h, c);
      const t = (k, v) => tr(lang, k, v);
      const title = c.name === undefined || c.name === null ? t("wood_title") : String(c.name);
      const icon = c.icon || "mdi:fireplace";
      const tz = tzOf(h), now = Date.now();
      const parts = [];
      const missing = this._entities().filter((id) => !h.states[id]);
      const adv = c.advice && h.states[c.advice];
      const codeNow = adv && !BAD.includes(adv.state) ? burningCode(adv.state) : null;
      const aq = num(h, c.air_quality);
      const windRaw = num(h, c.wind);
      const windUnit = c.wind && h.states[c.wind] && h.states[c.wind].attributes.unit_of_measurement;
      const bft = windRaw == null ? null : /beaufort|bft/i.test(String(windUnit || "")) ? Math.round(windRaw) : toBft(toKmh(windRaw, windUnit));
      const nowText = codeNow ? t("d_" + codeNow) : t("code_unknown");
      const aside = codeNow ? `<span class="badge c-${codeNow}">${esc(t("code_" + codeNow))}</span>` : "";
      const facts = [];
      if (aq != null) facts.push(`${esc(t("aq"))} ${esc(this._num(aq))}`);
      if (bft != null) facts.push(`${esc(t("wind"))} ${esc(this._num(bft))} Bft`);
      parts.push(this._head(icon, title, `${esc(t("now"))}: ${esc(nowText)}${facts.length ? " · " + facts.join(" · ") : ""}`, aside));
      if (!c.advice) parts.push(msg("", "mdi:information-outline", t("not_configured_wood")));
      for (const id of missing) parts.push(msg("warning", "mdi:alert-outline", t("not_found", { entity: id })));
      const al = c.alert && h.states[c.alert];
      if (al && al.state === "on") parts.push(`<div class="alert" data-more="${esc(c.alert)}"><ha-icon icon="mdi:fireplace-off"></ha-icon><span>${esc(t("alert_on"))}${al.attributes.tekst || al.attributes.message ? ": " + esc(al.attributes.tekst || al.attributes.message) : ""}</span></div>`);
      const warn = [];
      if (bft != null && bft <= Number(c.wind_low)) warn.push(t("w_low_wind", { value: `${this._num(bft)} Bft` }));
      if (aq != null && aq >= Number(c.aq_soft)) warn.push(t("w_aq", { value: this._num(aq) }));
      if (c.advice && adv) {
        const blocks = normaliseForecast(this._forecastList(), now);
        if (codeNow) {
          // the sensor is leading for the block that is running now (the forecast can lag a few minutes)
          const cur = blocks.find((b) => b.t <= now && b.t + BLOCK > now);
          if (cur) cur.code = codeNow; else blocks.unshift({ t: now - (now % 3600e3), code: codeNow, final: true, nowOnly: true });
        }
        const today = dayOf(now, tz);
        parts.push(`<div class="days">${this._dayLine(t("today"), daySummary(blocks, today, tz, now))}${this._dayLine(t("tomorrow"), daySummary(blocks, today + 1, tz, now))}</div>`);
        if (c.show_forecast !== false) {
          const shown = blocks.filter((b) => !b.nowOnly);
          if (shown.length) {
            parts.push(`<div class="blocks">${shown.map((b) => {
              const isNow = b.t <= now && b.t + BLOCK > now;
              const d = dayOf(b.t, tz) - today;
              const when = isNow ? t("now") : `${d === 0 ? "" : d === 1 ? t("tomorrow") + " " : ""}${this._time(b.t)}`;
              return `<div class="block${isNow ? " now" : ""}${b.final ? "" : " prelim"}"><span class="bar c-${b.code || "none"}"></span><span class="block-time">${esc(when)}</span><span class="block-code">${esc(t("code_" + (b.code || "unknown")))}</span></div>`;
            }).join("")}</div>`);
          } else if (this._fcError) {
            parts.push(msg("warning", "mdi:alert-outline", t("forecast_error", { error: this._fcError })));
          } else if (!c.forecast_entity && this._forecast === null) {
            parts.push(msg("", "", "…"));
          }
        }
      }
      for (const w of warn) parts.push(msg("warning", "mdi:weather-windy", w));
      if (adv) parts.push(`<div class="tc-foot"><button data-more="${esc(c.advice)}">${esc(t("source_stookwijzer"))}</button></div>`);
      this._paint(BASE_CSS + WOOD_CSS, parts.join(""));
    }
  }

  const BASE_CSS = `
    /* tc-style 1: shared card style, see STYLE.md (keep identical in every card) */
    ha-card { box-sizing: border-box; height: 100%; overflow: hidden; padding: var(--ha-space-4, 16px); display: flex; flex-direction: column; gap: var(--ha-space-3, 12px); }
    .tc-head { display: flex; align-items: center; gap: var(--ha-space-3, 12px); min-width: 0; flex-wrap: wrap; }
    .tc-icon { flex: none; width: 36px; height: 36px; border-radius: var(--ha-border-radius-pill, 9999px); display: inline-flex; align-items: center; justify-content: center; color: var(--tc-accent); background: color-mix(in srgb, var(--tc-accent) 20%, transparent); --mdc-icon-size: 24px; }
    .tc-titles { flex: 1 1 160px; min-width: 0; display: flex; flex-direction: column; }
    .tc-title { font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); line-height: var(--ha-line-height-condensed, 1.2); color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tc-sub { font-size: var(--ha-font-size-s, 12px); line-height: var(--ha-line-height-condensed, 1.2); color: var(--secondary-text-color); margin-top: 2px; overflow-wrap: anywhere; }
    .tc-aside { display: flex; align-items: center; gap: var(--ha-space-2, 8px); flex-wrap: wrap; margin-left: auto; }
    .tc-msg { display: flex; align-items: center; gap: var(--ha-space-2, 8px); padding: var(--ha-space-2, 8px) 0; font-size: var(--ha-font-size-m, 14px); line-height: var(--ha-line-height-normal, 1.6); color: var(--secondary-text-color); }
    .tc-msg > ha-icon { flex: none; --mdc-icon-size: 24px; color: var(--secondary-text-color); }
    .tc-msg.warning > ha-icon { color: var(--warning-color, #ffa600); }
    .tc-msg.error > ha-icon { color: var(--error-color, #db4437); }
    .tc-msg > ha-spinner { flex: none; --ha-spinner-indicator-color: var(--tc-accent); }
    .tc-btns { display: flex; flex-wrap: wrap; gap: 6px; }
    .tc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 32px; min-width: 32px; box-sizing: border-box; padding: 0 12px; border-radius: var(--ha-border-radius-pill, 9999px); border: 1px solid var(--divider-color); background: none; color: var(--primary-text-color); font: inherit; font-size: var(--ha-font-size-s, 12px); cursor: pointer; }
    .tc-btn[aria-pressed="true"], .tc-btn[aria-selected="true"] { background: color-mix(in srgb, var(--tc-accent) 20%, transparent); border-color: color-mix(in srgb, var(--tc-accent) 60%, transparent); }
    .tc-btn > ha-icon { --mdc-icon-size: 18px; pointer-events: none; }
    :is(button, a, input, [tabindex]):focus-visible { outline: 2px solid var(--tc-accent); outline-offset: 2px; }
    .tc-chart { position: relative; }
    .tc-chart svg { display: block; width: 100%; height: auto; overflow: visible; }
    .tc-chart svg text { font-family: inherit; font-size: 11px; fill: var(--secondary-text-color); }
    .tc-grid { stroke: var(--divider-color); stroke-width: 1; }
    .tc-mark { stroke: var(--secondary-text-color); stroke-width: 1; stroke-dasharray: 4 3; }
    .tc-line { fill: none; stroke: var(--tc-accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
    .tc-line.forecast { stroke-dasharray: 6 4; }
    .tc-cursor { stroke: var(--secondary-text-color); stroke-width: 1; }
    .tc-tip { font-size: var(--ha-font-size-s, 12px); padding: 4px 8px; border-radius: var(--ha-border-radius-md, 8px); background: var(--card-background-color, #fff); color: var(--primary-text-color); border: 1px solid var(--divider-color); white-space: nowrap; pointer-events: none; }
    .tc-legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); }
    .tc-legend i { display: inline-block; width: 16px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: middle; background: var(--tc-accent); }
    .tc-legend i.line { height: 0; border-radius: 0; background: none; border-top: 2px solid var(--tc-accent); }
    .tc-legend i.dash { border-top-style: dashed; }
    .tc-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px var(--ha-space-2, 8px); font-size: var(--ha-font-size-xs, 10px); line-height: 1.4; color: var(--secondary-text-color); }
    .tc-foot a, .tc-foot button { color: inherit; font: inherit; text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 50%, transparent); background: none; border: 0; padding: 0; cursor: pointer; }
    /* tc-style 1 end */
    :host { display: block; }
  `;

  const WINDOW_CSS = `
    :host { --tc-accent: var(--window-advice-accent-color, light-dark(#3F6E5A, #9CC7B2)); }
    .rooms { display: flex; flex-direction: column; gap: var(--ha-space-2, 8px); }
    .room { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: var(--ha-space-3, 12px); padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-lg, 12px); background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
    .room-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; text-align: left; cursor: pointer; }
    .room-name { display: flex; align-items: center; gap: 4px; font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500); color: var(--primary-text-color); }
    .room-name ha-icon { --mdc-icon-size: 16px; color: var(--tc-accent); }
    .room-vals { font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
    .room-why { font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); overflow-wrap: anywhere; }
    .room-why:empty { display: none; }
    .verdict { justify-self: end; white-space: nowrap; font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); padding: 4px 10px;
      border-radius: var(--ha-border-radius-pill, 9999px); border: 1px solid var(--divider-color); color: var(--primary-text-color); }
    .v-yes, .v-open_ok { color: var(--air-advice-good-color, color-mix(in srgb, var(--success-color, #43a047) 50%, var(--primary-text-color))); border-color: color-mix(in srgb, var(--success-color, #43a047) 60%, transparent); background: color-mix(in srgb, var(--success-color, #43a047) 12%, transparent); }
    .v-short { color: var(--air-advice-warning-color, color-mix(in srgb, var(--warning-color, #ffa600) 45%, var(--primary-text-color))); border-color: color-mix(in srgb, var(--warning-color, #ffa600) 60%, transparent); background: color-mix(in srgb, var(--warning-color, #ffa600) 12%, transparent); }
    .v-no, .v-close { color: var(--air-advice-bad-color, color-mix(in srgb, var(--error-color, #db4437) 60%, var(--primary-text-color))); border-color: color-mix(in srgb, var(--error-color, #db4437) 60%, transparent); background: color-mix(in srgb, var(--error-color, #db4437) 12%, transparent); }
    .v-not_needed, .v-enough, .v-unknown { color: var(--secondary-text-color); }
  `;

  const WOOD_CSS = `
    :host { --tc-accent: var(--wood-burning-accent-color, light-dark(#8A5A3C, #D2A587)); }
    /* data colours: the three Stookwijzer codes */
    .c-yellow { background: var(--yellow-color, #ffeb3b); }
    .c-orange { background: var(--orange-color, #ff9800); }
    .c-red { background: var(--red-color, #f44336); }
    .c-none { background: var(--divider-color); }
    /* end data colours */
    .badge { font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); padding: 4px 10px; border-radius: var(--ha-border-radius-pill, 9999px); color: var(--primary-text-color); }
    .badge.c-yellow, .badge.c-orange { color: rgb(0 0 0 / 0.87); }
    .badge.c-red { color: rgb(255 255 255 / 0.95); }
    .alert { display: flex; align-items: center; gap: var(--ha-space-2, 8px); padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px); border-radius: var(--ha-border-radius-lg, 12px); cursor: pointer;
      background: color-mix(in srgb, var(--error-color, #db4437) 14%, transparent); color: var(--primary-text-color); font-size: var(--ha-font-size-m, 14px); }
    .alert ha-icon { flex: none; color: var(--error-color, #db4437); }
    .days { display: flex; flex-direction: column; gap: var(--ha-space-2, 8px); }
    .day { display: grid; grid-template-columns: 12px auto 1fr; align-items: center; gap: var(--ha-space-3, 12px); font-size: var(--ha-font-size-m, 14px); }
    .sw { width: 12px; height: 12px; border-radius: 50%; }
    .day-label { color: var(--secondary-text-color); min-width: 64px; }
    .day-text { color: var(--primary-text-color); font-weight: var(--ha-font-weight-medium, 500); }
    .prelim { font-weight: normal; color: var(--secondary-text-color); font-size: var(--ha-font-size-s, 12px); }
    .blocks { display: grid; grid-template-columns: repeat(auto-fit, minmax(64px, 1fr)); gap: var(--ha-space-2, 8px); }
    .block { display: flex; flex-direction: column; gap: 4px; font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); }
    .block .bar { height: 8px; border-radius: 4px; }
    .block.prelim .bar { opacity: 0.55; }
    .block.now .block-time { color: var(--primary-text-color); font-weight: var(--ha-font-weight-medium, 500); }
    .block-code { color: var(--primary-text-color); }
  `;

  const register = (tag, cls, nameKey, descKey) => {
    if (!customElements.get(tag)) customElements.define(tag, cls);
    window.customCards = window.customCards || [];
    if (!window.customCards.some((c) => c.type === tag)) {
      const pickerLang = langOf({ language: pageLang() });
      window.customCards.push({ type: tag, name: tr(pickerLang, nameKey), description: tr(pickerLang, descKey), preview: true, documentationURL: DOC_URL });
    }
  };
  register(WINDOW_TAG, WindowAdviceCard, "window_card_name", "window_card_description");
  register(WOOD_TAG, WoodBurningCard, "wood_card_name", "wood_card_description");

  // for the tests: pure helpers, not used by Home Assistant
  if (typeof globalThis !== "undefined" && globalThis.__AAC_TEST__) {
    globalThis.__AAC_TEST__.helpers = { bestAiringHour, noteText, windowIds, windowState, absHumidity, toKmh, toBft, burningCode, pollenHigh, outsideBlockers, windowVerdict, airingMinutes, normaliseForecast, daySummary, dayOf, I18N, FORECAST_CACHE };
  }
  console.info(`%c AIR-ADVICE-CARDS %c ${AAC_VERSION} `, "color:#fff;background:#3F6E5A;font-weight:600", "color:#3F6E5A;background:#fff");
})();

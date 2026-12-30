// Behaviour tests for both cards, without a browser: the file is loaded in a VM with a minimal fake DOM
// and the cards render into a fake shadow root. Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../src/air-advice-cards.js", import.meta.url), "utf8");

function load(lang = "en") {
  const defined = {};
  class FakeElement {
    attachShadow() {
      this.shadowRoot = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
      return this.shadowRoot;
    }
    dispatchEvent() { return true; }
  }
  const ctx = {
    HTMLElement: FakeElement,
    customElements: { get: (n) => defined[n], define: (n, c) => { defined[n] = c; } },
    document: { documentElement: { lang } },
    navigator: { language: lang },
    console: { info() {} },
    Intl, Date, Math, Number, String, Array, Object, JSON, Error, RegExp, Map, Promise, CustomEvent: class {},
    setTimeout, clearTimeout, setInterval, clearInterval,
    __AAC_TEST__: {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { Window: defined["window-advice-card"], Wood: defined["wood-burning-card"], ctx, helpers: ctx.__AAC_TEST__.helpers };
}

const TZ = "Europe/Amsterdam";
// fixed "now": Wednesday 23 December 2026, 09:00 in Amsterdam
const NOW = Date.parse("2026-12-23T08:00:00Z");

function hass(states, language = "en", ws) {
  const map = {};
  for (const [id, state, attributes, minutesAgo] of states) {
    const t = new Date(NOW - (minutesAgo || 35) * 60000).toISOString();
    map[id] = { entity_id: id, state, attributes: attributes || {}, last_changed: t, last_updated: t };
  }
  const calls = [];
  return {
    states: map, entities: {}, language,
    locale: { language, number_format: "language", time_format: "24", time_zone: "server" },
    config: { time_zone: TZ },
    calls,
    callService: async (d, s, data) => { calls.push([d, s, data]); },
    callWS: async (m) => { calls.push(m); return ws ? ws(m) : {}; },
  };
}

async function render(Card, config, states, language = "en", ws) {
  const card = new Card();
  const h = hass(states, language, ws);
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    card.setConfig(config);
    card.hass = h;
    // let the forecast promise chain settle
    for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r));
  } finally {
    Date.now = realNow;
  }
  return { card, html: card.shadowRoot.innerHTML, h };
}

const OUT = { temp: 6.6, absHum: 6.9, aq: 2, pollen: false, burning: "yellow", rain: null, windKmh: 9 };
const verdict = (helpers, room, out = {}, th = {}) => helpers.windowVerdict({ temp: 20, humidity: 50, co2: 600, open: false, openMinutes: null, ...room }, { ...OUT, ...out }, th);

test("absolute humidity, wind units and Beaufort", () => {
  const { helpers } = load();
  assert.ok(Math.abs(helpers.absHumidity(20, 50) - 8.6) < 0.1);
  assert.equal(helpers.absHumidity(null, 50), null);
  assert.equal(helpers.toKmh(10, "m/s"), 36);
  assert.equal(helpers.toKmh(2, "Beaufort"), 9);
  assert.equal(helpers.toKmh(9.36, "km/h"), 9.36);
  assert.equal(helpers.toBft(9.36), 2);
  assert.equal(helpers.toBft(0.5), 0);
});

test("Stookwijzer codes and pollen levels", () => {
  const { helpers } = load();
  assert.equal(helpers.burningCode("code_red"), "red");
  assert.equal(helpers.burningCode("code_orange"), "orange");
  assert.equal(helpers.burningCode("code_yellow"), "yellow");
  assert.equal(helpers.burningCode("geel"), "yellow");
  assert.equal(helpers.burningCode("on"), "red");
  assert.equal(helpers.burningCode("unknown"), null);
  assert.equal(helpers.pollenHigh("Hoog", 50), true);
  assert.equal(helpers.pollenHigh("Zeer hoog", 50), true);
  assert.equal(helpers.pollenHigh("Geen", 50), false);
  assert.equal(helpers.pollenHigh("low", 50), false);
  assert.equal(helpers.pollenHigh("80", 50), true);
  assert.equal(helpers.pollenHigh("20", 50), false);
});

test("window advice: closed window", () => {
  const { helpers } = load();
  // high CO2 but wood burning advice red: wait
  let v = verdict(helpers, { co2: 1530 }, { burning: "red" });
  assert.equal(v.verdict, "no");
  assert.equal(v.reasons[0][0], "r_wait");
  assert.equal(v.reasons[1][0], "r_co2");
  // high CO2, cold outside: briefly, 5 minutes at 13.4 °C difference → 10 min
  v = verdict(helpers, { co2: 1200 });
  assert.equal(v.verdict, "short");
  assert.equal(v.minutes, 10);
  // high CO2, mild outside: yes
  v = verdict(helpers, { co2: 1200 }, { temp: 16 });
  assert.equal(v.verdict, "yes");
  // high CO2 with pollen: briefly, at most 5 minutes
  v = verdict(helpers, { co2: 1200 }, { temp: 16, pollen: true });
  assert.equal(v.verdict, "short");
  assert.equal(v.minutes, 5);
  // humid inside and drier outside: air
  v = verdict(helpers, { humidity: 70 }, { temp: 16 });
  assert.equal(v.verdict, "yes");
  assert.equal(v.reasons[0][0], "r_humid");
  // humid inside, but outside holds more moisture: not needed
  v = verdict(helpers, { humidity: 70 }, { temp: 16, absHum: 14 });
  assert.equal(v.verdict, "not_needed");
  assert.equal(v.reasons[0][0], "r_humid_no_gain");
  // all fine and cold: not needed; all fine and mild: yes
  assert.equal(verdict(helpers, {}).verdict, "not_needed");
  assert.equal(verdict(helpers, {}, { temp: 15 }).verdict, "yes");
  const calm = verdict(helpers, {}, { temp: 15, burning: "orange" });
  assert.equal(calm.verdict, "not_needed");
  assert.equal(calm.reasons[1][0], "r_outside");
  // orange is a soft reason; poor air quality, storm and heavy rain are hard reasons
  assert.equal(verdict(helpers, { co2: 1200 }, { temp: 16, burning: "orange" }).verdict, "short");
  assert.equal(verdict(helpers, { co2: 1200 }, { aq: 9 }).verdict, "no");
  assert.equal(verdict(helpers, { co2: 1200 }, { windKmh: 70 }).verdict, "no");
  assert.equal(verdict(helpers, { co2: 1200 }, { rain: "hard" }).verdict, "no");
  // thresholds can be changed
  assert.equal(verdict(helpers, { co2: 900 }, { temp: 16 }, { co2_air: 800 }).verdict, "yes");
  assert.equal(verdict(helpers, { co2: 1200 }, { aq: 9 }, { aq_hard: 10 }).verdict, "short");
  // no reading at all
  assert.equal(helpers.windowVerdict({ co2: null, humidity: null }, OUT, {}).verdict, "unknown");
});

test("window advice: open window", () => {
  const { helpers } = load();
  assert.equal(verdict(helpers, { co2: 610, open: true, openMinutes: 351 }, { burning: "red" }).verdict, "close");
  assert.equal(verdict(helpers, { co2: 600, open: true, openMinutes: 6 }).verdict, "enough");
  const cooling = verdict(helpers, { co2: 900, open: true, openMinutes: 40 });
  assert.equal(cooling.verdict, "close");
  assert.equal(cooling.reasons[0][0], "r_cooling");
  const busy = verdict(helpers, { co2: 1100, open: true, openMinutes: 2 });
  assert.equal(busy.verdict, "open_ok");
  assert.equal(busy.minutes, 8);
  // cold outside, past the airing time: name the closing time, not a CO2 target (C599, 30 Dec 2026)
  const soon = verdict(helpers, { co2: 820, temp: 16, open: true, openMinutes: 17 }, { temp: 9 });
  assert.equal(soon.verdict, "open_ok");
  assert.equal(soon.reasons[0][0], "r_close_soon");
  assert.ok(soon.minutes >= 1);
  const mild = verdict(helpers, { co2: 820, temp: 20, open: true, openMinutes: 40 }, { temp: 15 });
  assert.equal(mild.reasons[0][0], "r_airing_until");
  // humid room, but outside is more humid: close
  assert.equal(verdict(helpers, { humidity: 70, open: true, openMinutes: 2 }, { temp: 16, absHum: 14 }).verdict, "close");
});

test("window card in English: rooms, verdicts, outdoor line", async () => {
  const { Window } = load();
  const { html } = await render(Window, {
    weather: "weather.home", burning: "sensor.stookwijzer_advice", air_quality: "sensor.aqi", pollen: "sensor.pollen",
    rooms: [
      { name: "Bedroom", co2: "sensor.bed_co2", humidity: "sensor.bed_h", temperature: "sensor.bed_t", window: "binary_sensor.bed_window" },
      { name: "Study", co2: "sensor.study_co2" },
    ],
  }, [
    ["weather.home", "cloudy", { temperature: 6.6, humidity: 94, wind_speed: 9.4, wind_speed_unit: "km/h", temperature_unit: "°C" }],
    ["sensor.stookwijzer_advice", "code_red"],
    ["sensor.aqi", "1"],
    ["sensor.pollen", "low"],
    ["sensor.bed_co2", "1530", { unit_of_measurement: "ppm" }],
    ["sensor.bed_h", "52", { unit_of_measurement: "%" }],
    ["sensor.bed_t", "19.5", { unit_of_measurement: "°C" }],
    ["binary_sensor.bed_window", "off"],
    ["sensor.study_co2", "unavailable"],
  ]);
  assert.match(html, /Can the window open\?/);
  assert.match(html, /Outside: 6\.6 °C · 94% humidity · wood burning advice red/);
  assert.match(html, /Bedroom/);
  assert.match(html, /CO₂ 1,530 ppm · 52% · 19\.5 °C/);
  assert.match(html, /class="verdict v-no">No</);
  assert.match(html, /wait: wood burning advice red; CO₂ 1,530 ppm/);
  assert.match(html, /class="verdict v-unknown">No reading</);
});

test("window card in Dutch, open window and missing entity", async () => {
  const { Window } = load("nl");
  const { html } = await render(Window, {
    outdoor_temperature: "sensor.out_t", outdoor_humidity: "sensor.out_h", rain: "sensor.rain",
    rooms: [{ name: "Slaapkamer", co2: "sensor.c", window: "binary_sensor.w" }, { name: "Zolder", co2: "sensor.gone" }],
  }, [
    ["sensor.out_t", "16", { unit_of_measurement: "°C" }],
    ["sensor.out_h", "60", { unit_of_measurement: "%" }],
    ["sensor.rain", "1.2", { unit_of_measurement: "mm/h" }],
    ["sensor.c", "1100", { unit_of_measurement: "ppm" }],
    ["binary_sensor.w", "on", {}, 4],
  ], "nl");
  assert.match(html, /Mag het raam open\?/);
  assert.match(html, /Buiten: 16 °C · 60% vocht · regen/);
  assert.match(html, /v-open_ok">Luchten</);
  assert.match(html, /nog ongeveer 1 min/);
  assert.match(html, /Entiteit niet gevonden: sensor\.gone/);
});

test("several windows per room: any open counts, the longest open one sets the time (I693)", async () => {
  const { helpers, Window } = load("nl");
  const st = (state, minutesAgo) => ({ state, last_changed: new Date(NOW - minutesAgo * 60000).toISOString() });
  assert.deepEqual([...helpers.windowIds(["binary_sensor.a", "", null, "binary_sensor.b"])], ["binary_sensor.a", "binary_sensor.b"]);
  assert.deepEqual([...helpers.windowIds("binary_sensor.a")], ["binary_sensor.a"]);
  const s = { "binary_sensor.front": st("off", 60), "binary_sensor.back": st("on", 4), "binary_sensor.tilt": st("on", 12) };
  assert.deepEqual({ ...helpers.windowState(s, ["binary_sensor.front", "binary_sensor.back", "binary_sensor.tilt"], NOW) }, { open: true, openMinutes: 12 });
  assert.deepEqual({ ...helpers.windowState(s, ["binary_sensor.front"], NOW) }, { open: false, openMinutes: null });
  assert.deepEqual({ ...helpers.windowState(s, ["binary_sensor.gone"], NOW) }, { open: null, openMinutes: null });
  assert.deepEqual({ ...helpers.windowState(s, "binary_sensor.back", NOW) }, { open: true, openMinutes: 4 });
  // only the back window is open: the living room still says the window is open (enough aired at CO2 600)
  const { html } = await render(Window, {
    outdoor_temperature: "sensor.out_t",
    rooms: [{ name: "Woonkamer", co2: "sensor.c", window: ["binary_sensor.front", "binary_sensor.back", "binary_sensor.gone"] }],
  }, [
    ["sensor.out_t", "12", { unit_of_measurement: "°C" }],
    ["sensor.c", "600", { unit_of_measurement: "ppm" }],
    ["binary_sensor.front", "off", {}, 60],
    ["binary_sensor.back", "on", {}, 6],
  ], "nl");
  assert.match(html, /v-enough">Klaar</);
  assert.match(html, /Entiteit niet gevonden: binary_sensor\.gone/);
  // a bad entry in the list is refused
  const card = new Window();
  assert.throws(() => card.setConfig({ rooms: [{ name: "X", window: ["binary_sensor.ok", 5] }] }), /window/);
});

test("extra line from a note sensor (I794): text shown, empty/unknown/off hidden, HTML escaped", async () => {
  const { helpers, Window } = load("nl");
  assert.equal(helpers.noteText({ state: " Grasland in bloei " }), "Grasland in bloei");
  for (const v of ["", "unknown", "unavailable", "off", "None"]) assert.equal(helpers.noteText({ state: v }), "");
  assert.equal(helpers.noteText(undefined), "");
  const cfg = { note: "sensor.tip", rooms: [{ name: "Woonkamer", co2: "sensor.c" }] };
  const base = [["sensor.c", "600", { unit_of_measurement: "ppm" }]];
  const a = await render(Window, cfg, [...base, ["sensor.tip", "Grasland in bloei <rond> het huis", { icon: "mdi:sprout" }]], "nl");
  assert.match(a.html, /mdi:sprout/);
  assert.match(a.html, /Grasland in bloei &lt;rond&gt; het huis/);
  const b = await render(Window, cfg, [...base, ["sensor.tip", "unknown", { icon: "mdi:sprout" }]], "nl");
  assert.doesNotMatch(b.html, /mdi:sprout/);
  assert.throws(() => new Window().setConfig({ note: "geen-entiteit" }), /note/);
  // the icon attribute is escaped too (hacs/default#17640 review)
  const c = await render(Window, cfg, [...base, ["sensor.tip", "Tip", { icon: 'mdi:x"><img src=x onerror=alert(1)>' }]], "nl");
  assert.doesNotMatch(c.html, /<img/);
  assert.match(c.html, /icon="mdi:x&quot;&gt;&lt;img/);
});

const FORECAST = [
  { datetime: "2026-12-23T04:00:00+01:00", advice: "code_red", final: true },
  { datetime: "2026-12-23T10:00:00+01:00", advice: "code_yellow", final: true },
  { datetime: "2026-12-23T16:00:00+01:00", advice: "code_yellow", final: false },
  { datetime: "2026-12-23T22:00:00+01:00", advice: "code_orange", final: false },
];

test("forecast blocks and day summaries", () => {
  const { helpers } = load();
  const blocks = helpers.normaliseForecast(FORECAST, NOW);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].code, "red");
  assert.equal(blocks[0].final, true);
  // past blocks are dropped
  assert.equal(helpers.normaliseForecast(FORECAST, NOW + 13 * 3600e3).length, 1);
  // attribute style items with Dutch keys
  const nl = helpers.normaliseForecast([{ t: "2026-12-23T10:00:00+01:00", advies: "geel", definitief: true }], NOW);
  assert.equal(nl[0].code, "yellow");
  const today = helpers.dayOf(NOW, TZ);
  const s = helpers.daySummary(blocks, today, TZ, NOW);
  // the block running now (red) counts for today
  assert.equal(s.code, "red");
  assert.equal(s.okFrom, Date.parse("2026-12-23T10:00:00+01:00"));
  assert.equal(s.okTo, Date.parse("2026-12-23T22:00:00+01:00"));
  assert.equal(s.final, false);
  // the 22:00 block runs into tomorrow night: tomorrow is orange, known until 04:00
  const tomorrow = helpers.daySummary(blocks, today + 1, TZ, NOW);
  assert.equal(tomorrow.code, "orange");
  assert.equal(tomorrow.knownUntil, Date.parse("2026-12-24T04:00:00+01:00"));
  assert.equal(helpers.daySummary(blocks, today + 2, TZ, NOW).code, null);
  assert.equal(s.okNextDay, false);
  // a yellow run from 22:00 to 04:00 ends the next morning (C599, 30 Dec 2026)
  const night = helpers.normaliseForecast([
    { datetime: "2026-12-23T16:00:00+01:00", advice: "code_red", final: true },
    { datetime: "2026-12-23T22:00:00+01:00", advice: "code_yellow", final: true },
  ], NOW);
  const n = helpers.daySummary(night, today, TZ, NOW);
  assert.equal(n.okTo, Date.parse("2026-12-24T04:00:00+01:00"));
  assert.equal(n.okNextDay, true);
});

test("wood burning card: forecast through the Stookwijzer action, today and tomorrow", async () => {
  const { Wood } = load();
  const ws = (m) => {
    if (m.type === "config/entity_registry/get") return { config_entry_id: "abc123" };
    if (m.type === "call_service") return { response: { forecast: FORECAST } };
    return {};
  };
  const { html, h } = await render(Wood, { advice: "sensor.stookwijzer_advice", air_quality: "sensor.stookwijzer_air_quality_index", wind: "sensor.stookwijzer_wind_speed", alert: "binary_sensor.stookalert" }, [
    ["sensor.stookwijzer_advice", "code_red"],
    ["sensor.stookwijzer_air_quality_index", "1"],
    ["sensor.stookwijzer_wind_speed", "1.0", { unit_of_measurement: "Beaufort" }],
    ["binary_sensor.stookalert", "on", { message: "Do not burn wood now." }],
  ], "en", ws);
  const call = h.calls.find((c) => c.type === "call_service");
  assert.deepEqual(JSON.parse(JSON.stringify(call)), { type: "call_service", domain: "stookwijzer", service: "get_forecast", service_data: { config_entry_id: "abc123" }, return_response: true });
  assert.match(html, /Wood burning advice/);
  assert.match(html, /Now: Do not burn · Air quality index 1 · Wind 1 Bft/);
  assert.match(html, /badge c-red">Red</);
  assert.match(html, /Burning alert: Do not burn wood now\./);
  assert.match(html, /Today<\/span><span class="day-text">Burning is possible from 10:00 to 22:00/);
  assert.match(html, /Tomorrow<\/span><span class="day-text">Better not to burn <span class="prelim">\(preliminary, known until 04:00\)/);
  assert.match(html, /Little wind \(1 Bft\): the smoke hangs around/);
  assert.equal((html.match(/class="block( now)?( prelim)?"/g) || []).length, 4);
});

test("wood burning card: one action call shared by two cards, Dutch, forecast from an attribute", async () => {
  const { Wood } = load("nl");
  let n = 0;
  const ws = (m) => {
    if (m.type === "config/entity_registry/get") throw new Error("unauthorized");
    if (m.type === "config_entries/get") return [{ entry_id: "e1" }];
    if (m.type === "call_service") { n++; return { response: { forecast: FORECAST } }; }
    return {};
  };
  const states = [["sensor.stookwijzer_advice", "code_yellow"]];
  const a = await render(Wood, { advice: "sensor.stookwijzer_advice" }, states, "nl", ws);
  // the second card uses the same file (same cache) as the first one
  const b = new Wood();
  const h2 = hass(states, "nl", ws);
  h2.states["sensor.stookwijzer_advice"].last_updated = a.h.states["sensor.stookwijzer_advice"].last_updated;
  const realNow = Date.now; Date.now = () => NOW;
  try { b.setConfig({ advice: "sensor.stookwijzer_advice" }); b.hass = h2; for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r)); } finally { Date.now = realNow; }
  assert.equal(n, 1);
  assert.match(a.html, /Stookadvies/);
  assert.match(a.html, /Vandaag<\/span><span class="day-text">Stoken kan/);
  const c = await render(Wood, { advice: "sensor.stookwijzer_advice", forecast_entity: "sensor.outlook" }, [
    ["sensor.stookwijzer_advice", "code_orange"],
    ["sensor.outlook", "x", { verwachting: [{ t: "2026-12-23T04:00:00+01:00", advies: "oranje", definitief: true }, { t: "2026-12-23T10:00:00+01:00", advies: "rood", definitief: false }] }],
  ], "nl", () => { throw new Error("should not be called"); });
  assert.match(c.html, /Vandaag<\/span><span class="day-text">Niet stoken <span class="prelim">\(voorlopig, bekend tot 16:00\)/);
  assert.equal(c.h.calls.length, 0);
});

test("wood burning card: no configuration found gives a clear message", async () => {
  const { Wood } = load();
  const ws = (m) => { if (m.type === "config_entries/get") return []; throw new Error("unauthorized"); };
  const { html } = await render(Wood, { advice: "sensor.stookwijzer_advice" }, [["sensor.stookwijzer_advice", "code_yellow"]], "en", ws);
  assert.match(html, /The forecast is not available: no Stookwijzer configuration found; set config_entry_id/);
});

test("invalid configurations give a translated error", () => {
  const { Window, Wood } = load("nl");
  assert.throws(() => new Window().setConfig({ rooms: "x" }), /rooms moet een lijst zijn/);
  assert.throws(() => new Window().setConfig({ co2_air: "veel" }), /co2_air moet een getal zijn/);
  assert.throws(() => new Wood().setConfig({ advice: "geen-entiteit" }), /Ongeldige entiteit-ID: advice/);
  assert.throws(() => new Wood().setConfig(null), /Ongeldige configuratie/);
});

test("stub configs find CO2 sensors and the Stookwijzer entities", () => {
  const { Window, Wood } = load();
  const h = hass([
    ["sensor.bedroom_co2", "800", { device_class: "carbon_dioxide", friendly_name: "Bedroom CO2" }],
    ["weather.home", "sunny"],
    ["sensor.stookwijzer_advice", "code_yellow"],
    ["sensor.stookwijzer_air_quality_index", "2"],
    ["sensor.stookwijzer_wind_speed", "3"],
  ]);
  const w = Window.getStubConfig(h);
  assert.deepEqual(JSON.parse(JSON.stringify(w)), { rooms: [{ name: "Bedroom", co2: "sensor.bedroom_co2" }], weather: "weather.home", burning: "sensor.stookwijzer_advice" });
  const s = Wood.getStubConfig(h);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), { advice: "sensor.stookwijzer_advice", air_quality: "sensor.stookwijzer_air_quality_index", wind: "sensor.stookwijzer_wind_speed" });
});

test("editor schemas: every field has a label in both languages; every verdict and code has a text", () => {
  for (const lang of ["en", "nl"]) {
    const { Window, Wood, helpers } = load(lang);
    for (const Card of [Window, Wood]) {
      const form = Card.getConfigForm();
      const names = [];
      const walk = (s) => { for (const f of s) { if (f.schema) walk(f.schema); else names.push(f.name); } };
      walk(form.schema);
      for (const n of names) assert.ok(form.computeLabel({ name: n }), `${lang}: no label for ${n}`);
    }
    for (const k of ["v_yes", "v_short", "v_no", "v_not_needed", "v_open_ok", "v_close", "v_enough", "code_yellow", "code_orange", "code_red", "code_unknown", "d_yellow", "d_orange", "d_red"]) {
      assert.ok(helpers.I18N[lang][k], `${lang}: ${k}`);
    }
  }
});

// hourly forecast around NOW (Wednesday 23 December 09:00 Amsterdam): hour i starts at 09:00 + i
const hourly = (rows) => rows.map(([i, temperature, precipitation, wind_speed, condition]) => ({
  datetime: new Date(NOW + i * 3600e3).toISOString(), temperature, precipitation, wind_speed, condition: condition || "cloudy",
}));

test("best moment to air: dry, calm and mildest; night hours skipped; now when it is as good", () => {
  const { helpers } = load();
  // now rain, at 13:00 and 14:00 dry; 14:00 is milder
  const fc = hourly([[0, 6, 1.2, 10], [1, 6, 0.8, 10], [4, 8, 0, 12], [5, 9, 0, 14], [6, 8, 2, 12]]);
  const b = helpers.bestAiringHour(fc, {}, NOW, TZ);
  assert.equal(b.now, false);
  assert.equal(b.t, NOW + 5 * 3600e3);
  assert.equal(b.temp, 9);
  // the current hour dry and within 1 °C of the best: now
  const fc2 = hourly([[0, 8.4, 0, 10], [2, 9, 0, 10]]);
  assert.equal(helpers.bestAiringHour(fc2, {}, NOW, TZ).now, true);
  // ... unless air quality, pollen or wood burning says no right now
  const nb = helpers.bestAiringHour(fc2, {}, NOW, TZ, { nowBlocked: true });
  assert.equal(nb.now, false);
  assert.equal(nb.t, NOW + 2 * 3600e3);
  // too windy everywhere: none; no forecast: null
  assert.equal(helpers.bestAiringHour(hourly([[1, 9, 0, 70], [2, 9, 0, 45]]), {}, NOW, TZ).none, true);
  assert.equal(helpers.bestAiringHour([], {}, NOW, TZ), null);
  // hours from 23:00 to 07:00 are skipped (14 h ahead = 23:00, 22 h ahead = 07:00)
  const night = helpers.bestAiringHour(hourly([[0, 5, 3, 10], [14, 12, 0, 5], [22, 7, 0, 5]]), {}, NOW, TZ, { hours: 24 });
  assert.equal(night.t, NOW + 22 * 3600e3);
  // condition without precipitation, and wind in m/s
  assert.equal(helpers.bestAiringHour(hourly([[1, 9, undefined, 5, "pouring"], [2, 7, undefined, 5]]), {}, NOW, TZ, { windUnit: "m/s" }).t, NOW + 2 * 3600e3);
  assert.equal(helpers.bestAiringHour(hourly([[1, 9, 0, 12]]), {}, NOW, TZ, { windUnit: "m/s" }).none, true);
});

test("window card shows the best moment to air when a room needs air", async () => {
  const { Window } = load();
  const states = [
    ["weather.home", "rainy", { temperature: 6, humidity: 94, wind_speed: 9, wind_speed_unit: "km/h", temperature_unit: "°C", supported_features: 3 }],
    ["sensor.bed_co2", "1400", { unit_of_measurement: "ppm" }],
  ];
  const card = new Window();
  const h = hass(states);
  h.connection = { subscribeMessage: (cb, m) => { card._sub = m; cb({ forecast: hourly([[0, 6, 1.5, 9, "rainy"], [3, 8, 0, 10], [4, 9, 0, 11]]) }); return Promise.resolve(() => { card._unsubbed = true; }); } };
  const realNow = Date.now;
  Date.now = () => NOW;
  try {
    card.setConfig({ weather: "weather.home", rooms: [{ name: "Bedroom", co2: "sensor.bed_co2" }] });
    card.hass = h;
  } finally { Date.now = realNow; }
  assert.equal(card._sub.type, "weather/subscribe_forecast");
  assert.equal(card._sub.forecast_type, "hourly");
  assert.match(card.shadowRoot.innerHTML, /Best moment to air: 13:00 · dry, 9 °C/);
  card.disconnectedCallback();
  await new Promise((r) => setImmediate(r));
  assert.equal(card._unsubbed, true);
  // best_time: false: no subscription and no line
  const { html } = await render(Window, { weather: "weather.home", best_time: false, rooms: [{ name: "Bedroom", co2: "sensor.bed_co2" }] }, states);
  assert.doesNotMatch(html, /Best moment/);
});

test("Dutch: now is a good moment, and nothing when no room needs air", async () => {
  const { Window } = load("nl");
  const mk = (co2) => {
    const states = [
      ["weather.home", "cloudy", { temperature: 9, humidity: 80, wind_speed: 9, wind_speed_unit: "km/h", temperature_unit: "°C", supported_features: 2 }],
      ["sensor.bed_co2", co2, { unit_of_measurement: "ppm" }],
    ];
    const card = new Window();
    const h = hass(states, "nl");
    h.connection = { subscribeMessage: (cb) => { cb({ forecast: hourly([[0, 9, 0, 9], [2, 9.5, 0, 9]]) }); return Promise.resolve(() => {}); } };
    const realNow = Date.now;
    Date.now = () => NOW;
    try { card.setConfig({ weather: "weather.home", language: "nl", rooms: [{ name: "Slaapkamer", co2: "sensor.bed_co2" }] }); card.hass = h; } finally { Date.now = realNow; }
    return card.shadowRoot.innerHTML;
  };
  assert.match(mk("1300"), /Nu is een goed moment om te luchten/);
  assert.doesNotMatch(mk("600"), /luchtmoment|goed moment/);
});

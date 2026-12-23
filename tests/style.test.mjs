// Style contract test (STYLE.md): the cards follow the shared card style of the-cyberspace cards.
// Same checks as in the other card repositories; this repository has two cards in one file.
// Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const file = JSON.parse(read("hacs.json")).filename;
const src = read(`src/${file}`);
const style = read("STYLE.md");
const tags = [...src.matchAll(/const \w+_TAG = "([a-z-]+)";/g)].map((m) => m[1]);
const lines = (s) => s.split("\n").map((l) => l.trim()).filter(Boolean);

test("the file defines the two cards", () => {
  assert.deepEqual(tags, ["window-advice-card", "wood-burning-card"]);
});

test("the shared CSS block is the same as in STYLE.md", () => {
  const re = /\/\* tc-style 1: [\s\S]*?\/\* tc-style 1 end \*\//;
  const want = style.match(re);
  const got = src.match(re);
  assert.ok(want, "STYLE.md has no shared CSS block");
  assert.ok(got, "the cards have no shared CSS block");
  assert.deepEqual(lines(got[0]), lines(want[0]));
});

test("each card has the accent from STYLE.md, with an override variable", () => {
  for (const tag of tags) {
    const row = style.split("\n").find((l) => l.startsWith(`| ${tag} |`));
    assert.ok(row, `STYLE.md has no accent row for ${tag}`);
    const [, , variable, light, dark] = row.split("|").map((c) => c.trim().replace(/`/g, ""));
    const decl = `--tc-accent: var(${variable}, light-dark(${light}, ${dark}));`;
    assert.ok(src.includes(decl), `missing: ${decl}`);
  }
  assert.equal((src.match(/--tc-accent:/g) || []).length, tags.length, "the accent is set once per card");
});

test("uses ha-card, the header row and the state line", () => {
  for (const part of ["<ha-card", "tc-head", "tc-icon", "tc-title", "tc-msg"]) assert.ok(src.includes(part), `missing ${part}`);
  assert.ok(!/ha-circular-progress|--paper-/.test(src), "legacy elements or variables");
});

test("card API from the Home Assistant developer docs", () => {
  for (const part of ["static getStubConfig(", "static getConfigForm(", "getGridOptions(", "getCardSize(", "computeLabel"]) {
    assert.ok(src.includes(part), `missing ${part}`);
  }
  assert.equal((src.match(/static getConfigForm\(/g) || []).length, tags.length, "every card has a visual editor");
  assert.match(src, /window\.customCards\.push\(\{[\s\S]*?preview: (true|false)[\s\S]*?documentationURL:/);
  assert.match(src, /min_columns: 6/);
});

test("translations for en and nl", () => {
  for (const l of ["en", "nl"]) assert.match(src, new RegExp(`\\n\\s+${l}: \\{`), `no ${l} translations`);
});

test("no fixed light or dark colours in the card CSS", () => {
  // hex colours are only allowed as a fallback inside var(), in the accent pair, or in a block marked "data colours"
  for (const name of ["BASE_CSS", "WINDOW_CSS", "WOOD_CSS"]) {
    const start = src.indexOf(`const ${name} = \``);
    assert.ok(start > 0, `no ${name}`);
    const css = src.slice(start, src.indexOf("`;", start)).replace(/\/\* data colours[\s\S]*?\/\* end data colours \*\//g, "");
    const bad = [...css.matchAll(/(color|background|fill|stroke)\s*:\s*(#[0-9a-f]{3,8})\b/gi)].map((m) => m[0]);
    assert.deepEqual(bad, [], name);
  }
});

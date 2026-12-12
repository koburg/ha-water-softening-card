const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const source = readFileSync(path.join(__dirname, "../ha-water-softening-system-card.js"), "utf8");
const elements = {};
class Element {
  attachShadow() {
    this.shadowRoot = { innerHTML: "", querySelectorAll: () => [], append: (child) => { this.child = child; } };
  }
  addEventListener(type, handler) {
    this.listeners ||= {};
    this.listeners[type] = handler;
  }
  dispatchEvent(event) {
    this.dispatched = event;
  }
}
runInNewContext(source, {
  HTMLElement: Element,
  customElements: { define: (name, card) => { elements[name] = card; } },
  document: { createElement: (name) => elements[name] ? new elements[name]() : new Element() },
  CustomEvent: class {
    constructor(type, options) { this.type = type; Object.assign(this, options); }
  },
  window: {},
  Intl,
});
const Card = elements["ha-water-softening-system-card"];
const Editor = elements["ha-water-softening-system-card-editor"];

function render(state) {
  const card = new Card();
  card.setConfig({ entity: "sensor.salt" });
  card.hass = {
    language: "da",
    states: state === undefined ? {} : { "sensor.salt": { state, attributes: {} } },
  };
  return card;
}

test("valid percentage updates text and the actual tank fill", () => {
  const card = render("13.25");
  assert.match(card.shadowRoot.innerHTML, /13,25 %/);
  assert.match(card.shadowRoot.innerHTML, /y="238\.825" width="152" height="25\.175"/);
  card.hass = { language: "da", states: { "sensor.salt": { state: "100", attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /y="74" width="152" height="190"/);
  card.hass = { language: "da", states: { "sensor.salt": { state: "0", attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /y="264" width="152" height="0"/);
});

test("invalid or absent measurements never appear as an empty or full reading", () => {
  for (const state of [undefined, "", "unknown", "unavailable", "-1", "101"]) {
    const card = render(state);
    assert.match(card.shadowRoot.innerHTML, /Ikke tilgængelig/);
    assert.match(card.shadowRoot.innerHTML, /width="152" height="0"/);
  }
});

test("rows include all configured entities and escape user-provided text", () => {
  const card = new Card();
  card.setConfig({
    entity: "sensor.salt",
    title: "<unsafe>",
    entities: Array.from({ length: 13 }, (_, index) => ({
      entity: `sensor.extra_${index}`,
      name: index === 0 ? "<name>" : `Entity ${index}`,
      secondary_info: index === 0 ? "last_changed" : undefined,
    })),
  });
  card.hass = {
    language: "da",
    states: {
      "sensor.salt": { state: "13.25", attributes: {} },
      "sensor.extra_0": { state: "<value>", attributes: {}, last_changed: "2026-12-06T13:00:00Z" },
    },
  };
  const html = card.shadowRoot.innerHTML;
  assert.equal((html.match(/class="entity" type="button"/g) || []).length, 13);
  assert.match(html, /&lt;unsafe&gt;/);
  assert.match(html, /&lt;name&gt;/);
  assert.match(html, /&lt;value&gt;/);
  assert.match(html, /Sidst ændret:/);
  assert.match(html, /Ikke fundet/);
});

test("invalid configuration is reported", () => {
  const card = new Card();
  assert.throws(() => card.setConfig({}), /procent-entitet/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", entities: "bad" }), /liste/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", entities: [{}] }), /Hver række/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", entities: [{ entity: "sensor.x", secondary_info: "bad" }] }), /last_changed/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", columns: 3 }), /columns/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", columns: "1" }), /columns/);
  assert.throws(() => card.setConfig({ entity: "sensor.salt", theme: "blue" }), /theme/);
});

test("themes retain the solid rounded tank fill and default to grey", () => {
  const card = render("13.25");
  assert.match(card.shadowRoot.innerHTML, /<ha-card>/);
  assert.match(card.shadowRoot.innerHTML, /<clipPath id="tank"><rect x="34" y="74" width="152" height="190" rx="17"\/><\/clipPath>/);
  assert.match(card.shadowRoot.innerHTML, /clip-path="url\(#tank\)"><rect x="34" y="238\.825" width="152" height="25\.175" fill="#b9d5de"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /id="tablets"/);
  card.setConfig({ entity: "sensor.salt", theme: "dark" });
  assert.match(card.shadowRoot.innerHTML, /<ha-card class="dark">/);
  assert.match(card.shadowRoot.innerHTML, /height="25\.175" fill="#b9d5de"/);
  card.setConfig({ entity: "sensor.salt", theme: "system" });
  assert.match(card.shadowRoot.innerHTML, /<ha-card class="system">/);
  assert.match(card.shadowRoot.innerHTML, /ha-card\.system \{[^}]*background: var\(--ha-card-background/);
  assert.match(card.shadowRoot.innerHTML, /\.system \.entity \{[^}]*var\(--primary-text-color/);
  assert.match(card.shadowRoot.innerHTML, /\.system \.tank-lid-mask, \.system \.tank-lid \{[^}]*fill: #414b50; fill-opacity: 1; opacity: 1;/);
  assert.match(card.shadowRoot.innerHTML, /class="tank-lid-mask" x="34" y="49" width="152" height="18"/);
  assert.ok(card.shadowRoot.innerHTML.indexOf('class="tank-lid-mask"') < card.shadowRoot.innerHTML.indexOf('class="tank-lid"'));
  card.setConfig({ entity: "sensor.salt", theme: "grey" });
  assert.match(card.shadowRoot.innerHTML, /<ha-card>/);
  card.setConfig({ entity: "sensor.salt", theme: "full-dark" });
  assert.match(card.shadowRoot.innerHTML, /<ha-card class="full-dark">/);
  assert.match(card.shadowRoot.innerHTML, /ha-card\.full-dark \{[^}]*background: #000;/);
  assert.match(card.shadowRoot.innerHTML, /height="25\.175" fill="#b9d5de"/);
});

test("column layout defaults to two and changes to one without affecting rows", () => {
  const card = new Card();
  const hass = { language: "da", states: { "sensor.salt": { state: "50", attributes: {} } } };
  card.setConfig({ entity: "sensor.salt", entities: ["sensor.a", "sensor.b", "sensor.c"] });
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /class="entities"/);
  assert.equal(card.getCardSize(), 9);
  card.setConfig({ entity: "sensor.salt", columns: 1, entities: ["sensor.a", "sensor.b", "sensor.c"] });
  assert.match(card.shadowRoot.innerHTML, /class="entities single-column"/);
  assert.equal((card.shadowRoot.innerHTML.match(/class="entity" type="button"/g) || []).length, 3);
  assert.equal(card.getCardSize(), 10);
  card.setConfig({ entity: "sensor.salt", columns: 2, entities: ["sensor.a"] });
  assert.match(card.shadowRoot.innerHTML, /class="entities"/);
});

test("visual editor provides entity selectors for the salt level and extra rows", () => {
  const editor = Card.getConfigElement();
  assert.ok(editor instanceof Editor);
  assert.equal(editor._form.schema[1].selector.entity.multiple, undefined);
  assert.equal(editor._form.schema[2].selector.entity.multiple, true);
  assert.equal(editor._form.schema[2].selector.entity.reorder, true);
  const hass = { states: {} };
  editor.hass = hass;
  assert.equal(editor._form.hass, hass);
  editor.setConfig({ type: "custom:ha-water-softening-system-card" });
  assert.equal(editor._form.data.entity, undefined);
  assert.equal(editor._form.data.columns, "2");
  assert.equal(editor._form.data.theme, "grey");
  assert.deepEqual(Array.from(editor._form.schema[3].selector.select.options, (option) => option.value), ["1", "2"]);
  assert.deepEqual(Array.from(editor._form.schema[4].selector.select.options, (option) => option.value), ["grey", "dark", "full-dark", "system"]);
});

test("visual edits preserve row options, duplicates, other settings and selected order", () => {
  const editor = new Editor();
  const first = { entity: "sensor.a", name: "A", secondary_info: "last_changed" };
  const duplicate = { entity: "sensor.a", name: "Other A" };
  editor.setConfig({
    type: "custom:ha-water-softening-system-card",
    entity: "sensor.salt",
    title: "Old",
    visibility: [{ condition: "screen" }],
    entities: [first, "sensor.b", duplicate],
  });
  assert.deepEqual(Array.from(editor._form.data.selected_entities), ["sensor.a", "sensor.b"]);
  let stopped = false;
  editor._valueChanged({
    detail: { value: { title: "New", entity: "sensor.level", columns: "1", theme: "dark", selected_entities: ["sensor.b", "sensor.a", "sensor.c"] } },
    stopPropagation() { stopped = true; },
  });
  assert.equal(stopped, true);
  assert.equal(editor.dispatched.type, "config-changed");
  const config = editor.dispatched.detail.config;
  assert.equal(config.entity, "sensor.level");
  assert.equal(config.title, "New");
  assert.equal(config.columns, 1);
  assert.equal(config.theme, "dark");
  assert.equal(config.visibility[0].condition, "screen");
  assert.deepEqual(Array.from(config.entities), ["sensor.b", first, duplicate, "sensor.c"]);
  editor._valueChanged({
    detail: { value: { entity: "sensor.level", selected_entities: ["sensor.c"] } },
    stopPropagation() {},
  });
  assert.deepEqual(Array.from(editor.dispatched.detail.config.entities), ["sensor.c"]);
  assert.equal(editor.dispatched.detail.config.title, undefined);
  assert.equal(editor.dispatched.detail.config.columns, 1);
  assert.equal(editor.dispatched.detail.config.theme, "dark");
  editor.setConfig(editor.dispatched.detail.config);
  assert.equal(editor._form.data.columns, "1");
  assert.equal(editor._form.data.theme, "dark");
});

test("row names can be edited, cleared and reordered without losing other settings", () => {
  const editor = new Editor();
  editor.setConfig({
    entity: "sensor.salt",
    entities: ["sensor.a", { entity: "sensor.b", name: "Old", secondary_info: "last_changed" }, { entity: "sensor.b", name: "Duplicate" }],
  });
  assert.equal(editor._form.computeLabel(editor._form.schema[5]), "Navn for sensor.a (række 1)");
  assert.equal(editor._form.data.row_name_1, "Old");
  editor._valueChanged({
    detail: { value: { entity: "sensor.salt", selected_entities: ["sensor.b", "sensor.a", "sensor.c"], theme: "full-dark", row_name_0: "First", row_name_1: "", row_name_2: "Other" } },
    stopPropagation() {},
  });
  const rows = editor.dispatched.detail.config.entities;
  assert.equal(editor.dispatched.detail.config.theme, "full-dark");
  assert.equal(rows[0].entity, "sensor.b");
  assert.equal(rows[0].name, undefined);
  assert.equal(rows[0].secondary_info, "last_changed");
  assert.equal(rows[1].name, "Other");
  assert.equal(rows[2].name, "First");
  assert.equal(rows[3], "sensor.c");
  assert.equal(editor._form.data.row_name_0, "");
  assert.equal(editor._form.data.row_name_1, "Other");
  assert.equal(editor._form.data.row_name_2, "First");
  assert.equal(editor._form.computeLabel(editor._form.schema[8]), "Navn for sensor.c (række 4)");
  editor._valueChanged({
    detail: { value: { entity: "sensor.salt", selected_entities: ["sensor.a"], row_name_2: "Renamed" } },
    stopPropagation() {},
  });
  assert.equal(editor.dispatched.detail.config.entities[0].entity, "sensor.a");
  assert.equal(editor.dispatched.detail.config.entities[0].name, "Renamed");
  assert.equal(editor._form.data.row_name_0, "Renamed");
});

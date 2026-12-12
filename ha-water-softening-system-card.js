class HaWaterSofteningSystemCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("ha-water-softening-system-card-editor");
  }

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    if (!config || typeof config.entity !== "string" || !config.entity.trim()) {
      throw new Error("Angiv en procent-entitet i entity.");
    }
    if (config.title !== undefined && typeof config.title !== "string") {
      throw new Error("title skal være en tekst.");
    }
    if (config.entities !== undefined && !Array.isArray(config.entities)) {
      throw new Error("entities skal være en liste.");
    }
    if (config.columns !== undefined && config.columns !== 1 && config.columns !== 2) {
      throw new Error("columns skal være 1 eller 2.");
    }
    if (config.theme !== undefined && !["grey", "dark", "full-dark", "system"].includes(config.theme)) {
      throw new Error("theme skal være grey, dark, full-dark eller system.");
    }

    const entities = (config.entities || []).map((item) => {
      const row = typeof item === "string" ? { entity: item } : item;
      if (!row || typeof row.entity !== "string" || !row.entity.trim()) {
        throw new Error("Hver række i entities skal have en entity.");
      }
      if (row.name !== undefined && typeof row.name !== "string") {
        throw new Error("Rækkens name skal være en tekst.");
      }
      if (row.secondary_info !== undefined && row.secondary_info !== "last_changed") {
        throw new Error("secondary_info understøtter kun last_changed.");
      }
      return { ...row };
    });

    this._config = { ...config, entities };
    this._lastStates = undefined;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !hass) return;
    const ids = [this._config.entity, ...this._config.entities.map((row) => row.entity)];
    const states = ids.map((id) => hass.states[id]);
    if (
      this._lastStates &&
      states.every((state, index) => state === this._lastStates[index]) &&
      this._lastLocale === hass.locale &&
      this._lastLanguage === hass.language
    ) return;
    this._lastStates = states;
    this._lastLocale = hass.locale;
    this._lastLanguage = hass.language;
    this._render();
  }

  getCardSize() {
    return 7 + Math.ceil((this._config?.entities.length || 0) / (this._config?.columns ?? 2));
  }

  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 6 };
  }

  _escape(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }

  _render() {
    if (!this._config || !this._hass) return;
    const hass = this._hass;
    const locale = hass.locale?.language || hass.language || "da";
    const state = hass.states[this._config.entity];
    const raw = state?.state;
    const level = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
    const valid = Number.isFinite(level) && level >= 0 && level <= 100;
    const display = valid
      ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(level)} %`
      : "Ikke tilgængelig";
    const fillHeight = valid ? 190 * level / 100 : 0;
    const fillTop = 264 - fillHeight;
    const rows = this._config.entities.map((row) => {
      const entity = hass.states[row.entity];
      const name = row.name || (entity && hass.formatEntityName
        ? hass.formatEntityName(entity)
        : entity?.attributes?.friendly_name || row.entity);
      const value = entity
        ? (hass.formatEntityState ? hass.formatEntityState(entity) : `${entity.state}${entity.attributes?.unit_of_measurement ? ` ${entity.attributes.unit_of_measurement}` : ""}`)
        : "Ikke fundet";
      const changed = row.secondary_info === "last_changed" && entity?.last_changed
        ? `Sidst ændret: ${new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(new Date(entity.last_changed))}`
        : "";
      return `<button class="entity" type="button" data-entity="${this._escape(row.entity)}">
        <span class="entity-text"><span class="entity-name">${this._escape(name)}</span>${changed ? `<span class="changed">${this._escape(changed)}</span>` : ""}</span>
        <span class="entity-value">${this._escape(value)}</span><span class="arrow" aria-hidden="true">›</span>
      </button>`;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; color: #eef4f5; font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
        ha-card { display: block; overflow: hidden; color: inherit; border: 1px solid rgba(255,255,255,.09); border-radius: 24px; background: radial-gradient(ellipse at 12% 0%, #46565a 0, transparent 48%), linear-gradient(135deg, #303a3d, #202729 76%); box-shadow: 0 16px 36px rgba(0,0,0,.2); }
        .card { padding: 26px; }
        .heading { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
        .eyebrow { color: #9ab2b3; font-size: 10px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
        h2 { margin: 8px 0 0; font-size: 22px; line-height: 1.2; font-weight: 600; }
        .badge { flex: none; padding: 7px 10px; border: 1px solid rgba(140,207,194,.22); border-radius: 99px; color: #c9e6df; background: rgba(106,179,164,.11); font-size: 10px; letter-spacing: .1em; }
        .hero { display: grid; grid-template-columns: minmax(150px, 42%) 1fr; align-items: center; gap: 16px; padding: 16px 0 24px; }
        .illustration { width: 100%; max-width: 290px; margin: auto; }
        .illustration svg { width: 100%; display: block; }
        .metric-label { color: #b7c8c8; font-size: 13px; }
        .metric { margin: 7px 0 12px; font-size: clamp(30px, 5vw, 48px); font-weight: 650; letter-spacing: -.04em; line-height: 1; overflow-wrap: anywhere; }
        .metric.unavailable { font-size: 23px; letter-spacing: 0; }
        .caption { max-width: 240px; color: #aababb; font-size: 12px; line-height: 1.6; }
        .scale { height: 5px; background: rgba(255,255,255,.12); border-radius: 10px; overflow: hidden; margin: 18px 0 7px; }
        .scale span { display: block; height: 100%; background: #9ed5c6; border-radius: inherit; }
        .scale-labels { display: flex; justify-content: space-between; color: #9aadae; font-size: 10px; }
        .section-title { margin: 0 0 12px; color: #b9c9c9; font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
        .entities { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .entities.single-column { grid-template-columns: 1fr; }
        .entity { min-width: 0; display: flex; align-items: center; gap: 10px; width: 100%; padding: 13px; text-align: left; font: inherit; color: inherit; background: rgba(255,255,255,.045); border: 1px solid rgba(255,255,255,.055); border-radius: 12px; cursor: pointer; }
        .entity:hover { background: rgba(255,255,255,.085); }
        .entity:focus-visible { outline: 2px solid #a8e3d4; outline-offset: 2px; }
        .entity-text { min-width: 0; flex: 1; }
        .entity-name, .changed { display: block; overflow-wrap: anywhere; }
        .entity-name { font-size: 12px; line-height: 1.35; }
        .changed { color: #a9b9ba; font-size: 10px; margin-top: 4px; }
        .entity-value { font-size: 12px; font-weight: 600; text-align: right; overflow-wrap: anywhere; }
        .arrow { color: #9ab2b3; font-size: 21px; }
        .tank-lid-mask { fill: #94aaa8; fill-opacity: 1; opacity: 1; }
        ha-card.dark { color: #eef4fa; border-color: #293848; background: radial-gradient(ellipse at 18% 0%, #1a2c3c, transparent 48%), linear-gradient(140deg, #101923, #080d13 80%); box-shadow: 0 16px 36px #0005; }
        .dark .eyebrow, .dark .section-title { color: #9daebd; }
        .dark .badge { border-color: #36576a; color: #a7dce9; background: transparent; }
        .dark .metric-label { color: #aebdcb; }
        .dark .caption, .dark .changed { color: #9aaebf; }
        .dark .scale { background: #344453; }
        .dark .scale span { background: #76cce0; }
        .dark .scale-labels, .dark .arrow { color: #96aaba; }
        .dark .entity { background: #ffffff08; border-color: #293744; }
        .dark .entity:hover { background: rgba(255,255,255,.085); }
        .dark .entity:focus-visible { outline-color: #76cce0; }
        .dark .tank-body { stroke: #b8dce9; }
        .dark .tank-lid { fill: #4c6471; stroke: #b8dce9; }
        .dark .tank-top { fill: #2a3c49; stroke: #b8dce9; }
        .dark .tank-display { fill: #111e27; }
        .dark .tank-display-light { fill: #76cce0; }
        .dark .tank-lid-mask { fill: #4c6471; }
        ha-card.full-dark { color: #f1f1f1; border-color: #313131; background: #000; box-shadow: none; }
        .full-dark .eyebrow, .full-dark .section-title { color: #b0b0b0; }
        .full-dark .badge { color: #d3e6e9; border-color: #4a4a4a; background: transparent; }
        .full-dark .metric-label { color: #bbb; }
        .full-dark .caption, .full-dark .changed, .full-dark .scale-labels, .full-dark .arrow { color: #aaa; }
        .full-dark .scale { background: #333; }
        .full-dark .scale span { background: #b9d5de; }
        .full-dark .entity { color: #eee; background: #101010; border-color: #333; }
        .full-dark .entity:hover { background: #222; }
        .full-dark .entity:focus-visible { outline-color: #b9d5de; }
        .full-dark .tank-body { stroke: #b8dce9; }
        .full-dark .tank-lid { fill: #414b50; stroke: #b8dce9; }
        .full-dark .tank-top { fill: #252e33; stroke: #b8dce9; }
        .full-dark .tank-display { fill: #11191c; }
        .full-dark .tank-display-light { fill: #b9d5de; }
        .full-dark .tank-lid-mask { fill: #414b50; }
        ha-card.system { color: var(--primary-text-color, #212121); border-color: var(--divider-color, rgba(0,0,0,.12)); background: var(--ha-card-background, var(--card-background-color, var(--primary-background-color, #fff))); box-shadow: var(--ha-card-box-shadow, 0 2px 6px rgba(0,0,0,.15)); }
        .system .eyebrow, .system .section-title, .system .metric-label, .system .caption, .system .changed, .system .scale-labels, .system .arrow { color: var(--secondary-text-color, #727272); }
        .system .badge { color: var(--primary-color, #03a9f4); border-color: var(--divider-color, rgba(0,0,0,.12)); background: transparent; }
        .system .scale { background: var(--divider-color, rgba(0,0,0,.12)); }
        .system .scale span { background: var(--accent-color, var(--primary-color, #03a9f4)); }
        .system .entity { color: var(--primary-text-color, #212121); background: var(--secondary-background-color, var(--primary-background-color, #fff)); border-color: var(--divider-color, rgba(0,0,0,.12)); }
        .system .entity:hover { background: var(--secondary-background-color, var(--primary-background-color, #fff)); filter: brightness(.95); }
        .system .entity:focus-visible { outline-color: var(--primary-color, #03a9f4); }
        .system .tank-body { stroke: var(--secondary-text-color, #727272); }
        .system .tank-lid-mask, .system .tank-lid { fill: #414b50; fill-opacity: 1; opacity: 1; }
        .system .tank-lid { stroke: var(--divider-color, #888); }
        .system .tank-top { fill: var(--card-background-color, #fff); stroke: var(--secondary-text-color, #727272); }
        .system .tank-display { fill: var(--primary-background-color, #f5f5f5); }
        .system .tank-display-light { fill: var(--primary-color, #03a9f4); }
        @media (max-width: 430px) { .card { padding: 20px; } .hero { grid-template-columns: minmax(110px, 42%) 1fr; gap: 10px; } .entities { grid-template-columns: 1fr; } .badge { display: none; } }
      </style>
      <ha-card${this._config.theme && this._config.theme !== "grey" ? ` class="${this._config.theme}"` : ""}>
        <div class="card">
          <div class="heading"><div><div class="eyebrow">Water softening system</div><h2>${this._escape(this._config.title || "Blødgøringsanlæg")}</h2></div><div class="badge">SALTOVERVÅGNING</div></div>
          <div class="hero">
            <div class="illustration">
              <svg viewBox="0 0 220 310" role="img" aria-label="${this._escape(`Saltbeholder: ${display}`)}">
                <defs>
                  <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#e9fbfb" stop-opacity=".19"/><stop offset=".48" stop-color="#c1e9e9" stop-opacity=".04"/><stop offset="1" stop-color="#9bc9c9" stop-opacity=".18"/></linearGradient>
                  <clipPath id="tank"><rect x="34" y="74" width="152" height="190" rx="17"/></clipPath>
                </defs>
                <ellipse cx="110" cy="286" rx="90" ry="11" fill="#0b1011" opacity=".3"/>
                <rect class="tank-body" x="30" y="50" width="160" height="222" rx="24" fill="url(#glass)" stroke="#d7f0ec" stroke-opacity=".48" stroke-width="2"/>
                <g clip-path="url(#tank)"><rect x="34" y="${fillTop}" width="152" height="${fillHeight}" fill="#b9d5de"/></g>
                <path d="M47 84v150" stroke="#fff" stroke-opacity=".19" stroke-width="4" stroke-linecap="round"/>
                <rect class="tank-lid-mask" x="34" y="49" width="152" height="18" fill="#94aaa8"/>
                <rect class="tank-lid" x="25" y="39" width="170" height="28" rx="9" fill="#94aaa8" stroke="#d4e5e2" stroke-opacity=".5"/>
                <path class="tank-top" d="M47 39V29q0-12 12-12h102q12 0 12 12v10" fill="#596e6e" stroke="#bcd0cd" stroke-opacity=".55"/>
                <rect class="tank-display" x="88" y="23" width="44" height="10" rx="3" fill="#273d3c"/><rect class="tank-display-light" x="93" y="26" width="27" height="3" rx="1.5" fill="#9cd2c2"/>
                <path d="M53 264h114" stroke="#e8fffb" stroke-opacity=".3"/>
              </svg>
            </div>
            <div><div class="metric-label">Salt tilbage</div><div class="metric${valid ? "" : " unavailable"}">${this._escape(display)}</div>
              <div class="caption">${valid ? "Beholderens visning følger den valgte saltmåling." : "Saltmålingen mangler eller er ikke mellem 0 og 100 %."}</div>
              <div class="scale" aria-hidden="true"><span style="width:${valid ? level : 0}%"></span></div><div class="scale-labels"><span>0 %</span><span>100 %</span></div>
            </div>
          </div>
          ${rows ? `<div class="section-title">Målinger &amp; indstillinger</div><div class="entities${this._config.columns === 1 ? " single-column" : ""}">${rows}</div>` : ""}
        </div>
      </ha-card>`;

    this.shadowRoot.querySelectorAll("button[data-entity]").forEach((button) => {
      button.addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("hass-more-info", {
          detail: { entityId: button.dataset.entity }, bubbles: true, composed: true,
        }));
      });
    });
  }
}

class HaWaterSofteningSystemCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._form = document.createElement("ha-form");
    this._baseSchema = [
      { name: "title", selector: { text: {} } },
      { name: "entity", required: true, selector: { entity: {} } },
      { name: "selected_entities", selector: { entity: { multiple: true, reorder: true } } },
      { name: "columns", selector: { select: { options: [
        { value: "1", label: "1 kolonne" },
        { value: "2", label: "2 kolonner" },
      ] } } },
      { name: "theme", selector: { select: { options: [
        { value: "grey", label: "Grey" },
        { value: "dark", label: "Dark" },
        { value: "full-dark", label: "Full Dark" },
        { value: "system", label: "System (følg Home Assistant-tema)" },
      ] } } },
    ];
    this._form.schema = this._baseSchema;
    this._form.computeLabel = (schema) => schema.label || ({
      title: "Titel",
      entity: "Salt tilbage (%)",
      selected_entities: "Øvrige entiteter",
      columns: "Antal kolonner",
      theme: "Tema",
    })[schema.name];
    this._form.computeHelper = (schema) => {
      if (schema.name === "entity") return "Vælg en sensor, der viser saltbeholdningen i procent.";
      if (schema.name.startsWith("row_name_")) return "Lad feltet være tomt for at bruge entitetens navn.";
      return undefined;
    };
    this._form.addEventListener("value-changed", (event) => this._valueChanged(event));
    this.shadowRoot.append(this._form);
  }

  setConfig(config) {
    this._config = config;
    this._updateForm();
  }

  set hass(hass) {
    this._form.hass = hass;
  }

  _updateForm() {
    if (!this._config) return;
    const rows = this._config.entities || [];
    const rowIds = rows.map((row) => typeof row === "string" ? row : row.entity);
    const rowKey = JSON.stringify(rowIds);
    if (rowKey !== this._rowKey) {
      this._rowKey = rowKey;
      this._form.schema = [...this._baseSchema, ...rowIds.map((id, index) => ({
        name: `row_name_${index}`,
        label: `Navn for ${id} (række ${index + 1})`,
        selector: { text: {} },
      }))];
    }
    this._form.data = {
      title: this._config.title,
      entity: this._config.entity,
      columns: String(this._config.columns ?? 2),
      theme: this._config.theme ?? "grey",
      selected_entities: [...new Set(rowIds)],
      ...Object.fromEntries(rows.map((row, index) => [
        `row_name_${index}`, typeof row === "string" ? "" : row.name || "",
      ])),
    };
  }

  _valueChanged(event) {
    if (!this._config) return;
    event.stopPropagation();
    const data = event.detail.value;
    const config = { ...this._config };
    if (data.title) config.title = data.title;
    else delete config.title;
    if (data.entity) config.entity = data.entity;
    else delete config.entity;
    if (data.columns !== undefined) {
      if (data.columns !== "1" && data.columns !== "2") {
        throw new Error("Antal kolonner skal være 1 eller 2.");
      }
      config.columns = Number(data.columns);
    }
    if (data.theme !== undefined) {
      if (!["grey", "dark", "full-dark", "system"].includes(data.theme)) {
        throw new Error("Tema skal være grey, dark, full-dark eller system.");
      }
      config.theme = data.theme;
    }

    const selected = data.selected_entities || [];
    const existing = (this._config.entities || []).map((row, index) => {
      const key = `row_name_${index}`;
      if (!Object.prototype.hasOwnProperty.call(data, key)) return row;
      const name = data[key];
      if (name !== undefined && typeof name !== "string") {
        throw new Error("Rækkens navn skal være en tekst.");
      }
      const previousName = typeof row === "string" ? "" : row.name || "";
      if ((name || "") === previousName) return row;
      const updated = typeof row === "string" ? { entity: row } : { ...row };
      if (name) updated.name = name;
      else delete updated.name;
      return updated;
    });
    config.entities = selected.flatMap((id) => {
      const matches = existing.filter((row) => (typeof row === "string" ? row : row.entity) === id);
      return matches.length ? matches : [id];
    });

    this._config = config;
    const rowKey = JSON.stringify(config.entities.map((row) => typeof row === "string" ? row : row.entity));
    if (rowKey !== this._rowKey) this._updateForm();
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config }, bubbles: true, composed: true,
    }));
  }
}

customElements.define("ha-water-softening-system-card-editor", HaWaterSofteningSystemCardEditor);
customElements.define("ha-water-softening-system-card", HaWaterSofteningSystemCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "ha-water-softening-system-card",
  name: "HA Water Softening System Card",
  description: "Salt level and measurements for a water softening system.",
});

class VinylMediaTriggerCard extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._entity = null;
    this._boundControls = false;
    this._dialog = null;
    this.attachShadow({ mode: "open" });
  }

  static get observedAttributes() {
    return [];
  }

  setConfig(config) {
    if (!config.entity || !config.entity.startsWith("media_player.")) {
      throw new Error("Specify a media_player entity");
    }
    this._config = {
      entity: config.entity,
      name: config.name || "Now Playing",
      icon: config.icon || "mdi:disc",
      show_controls: config.show_controls !== false,
      show_tonearm: config.show_tonearm !== false,
      show_volume: config.show_volume !== false,
      version: config.version === "v2" ? "v2" : "v1"
    };
    this._entity = config.entity;
    this._renderShell();
    this._bindControls();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !this._name) return;
    this._renderState();
    if (this._dialog && this._vinylInstance) {
      this._vinylInstance.hass = hass;
    }
  }

  getCardSize() {
    return 3;
  }

  static getConfigForm() {
    return {
      schema: [
        {
          name: "entity",
          required: true,
          selector: { entity: { domain: "media_player" } }
        },
        {
          name: "name",
          selector: { text: {} }
        },
        {
          name: "show_tonearm",
          label: "Show tonearm",
          selector: { boolean: {} }
        },
        {
          name: "show_volume",
          label: "Show volume slider",
          selector: { boolean: {} }
        },
        {
          name: "version",
          label: "Style version",
          selector: {
            select: {
              options: [
                { value: "v1", label: "V1" },
                { value: "v2", label: "V2 (static light)" }
              ],
              mode: "dropdown"
            }
          }
        }
      ]
    };
  }

  static async getStubConfig(hass) {
    const entity = Object.entries(
      hass ? hass.states || {} : {}
    ).find(([eid]) => eid.startsWith("media_player."));
    return { entity: entity ? entity[0] : "" };
  }

  getGridOptions() {
    return {
      rows: 4,
      columns: 12,
      min_rows: 2,
      max_rows: 6,
      min_columns: 6
    };
  }

  _openDialog() {
    if (!this._hass) return;
    if (this._dialog && this._dialog.open) return;

    const dlg = document.createElement("dialog");
    dlg.classList.add("vinyl-dlg");
    dlg.style.cssText = `
      border: none;
      padding: 24px;
      border-radius: 18px;
      background: rgba(0, 0, 0, 0.97);
      color: var(--primary-text-color, #fff);
      max-width: min(94vw, 640px);
      width: 94vw;
      box-shadow: 0 24px 64px rgba(0,0,0,0.6);
      font-family: var(--paper-font-body_-_font-family, sans-serif);
    `;

    const styleId = "vinyl-dlg-style";
    if (!document.getElementById(styleId)) {
      const sheet = document.createElement("style");
      sheet.id = styleId;
      sheet.textContent = `
        dialog.vinyl-dlg {
          position: fixed;
          top: 7vh;
          left: 50%;
          margin: 0;
          transform: translateX(-50%);
          transform-origin: center center;
        }
        dialog.vinyl-dlg[open] {
          animation: vinyl-dlg-zoom 0.22s cubic-bezier(0, 0, 0.2, 1) forwards;
        }
        dialog.vinyl-dlg::backdrop {
          background: rgba(0, 0, 0, 0.4);
          animation: vinyl-dlg-fade 0.22s ease-out forwards;
        }
        @keyframes vinyl-dlg-zoom {
          from { opacity: 0; transform: translateX(-50%) scale(0.84); }
          to   { opacity: 1; transform: translateX(-50%) scale(1); }
        }
        @keyframes vinyl-dlg-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `;
      (document.head || document.documentElement).appendChild(sheet);
    }

    const header = document.createElement("div");
    header.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      gap: 12px;
    `;
    const title = document.createElement("div");
    title.textContent = this._config.name;
    title.style.cssText = "font-size: 18px; font-weight: 600; flex: 1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;";
    const closeX = document.createElement("button");
    closeX.innerHTML = "✕";
    closeX.style.cssText = `
      border: none; background: var(--divider-color, #333); color: inherit;
      width: 32px; height: 32px; border-radius: 50%; cursor: pointer;
      font-size: 14px; line-height: 1; flex: 0 0 auto;
    `;
    closeX.addEventListener("click", () => this._closeDialog());
    header.appendChild(title);
    header.appendChild(closeX);
    dlg.appendChild(header);

    try {
      const vinyl = document.createElement("vinyl-player-card");
      vinyl.setConfig({
        entity: this._entity,
        show_tonearm: this._config.show_tonearm,
        show_volume: this._config.show_volume,
        version: this._config.version
      });
      vinyl.style.setProperty("--vinyl-max", "340");
      vinyl._hass = this._hass;
      if (typeof vinyl.setHass === "function") vinyl.setHass(this._hass);
      vinyl.hass = this._hass;
      dlg.appendChild(vinyl);
      this._vinylInstance = vinyl;
    } catch (err) {
      const fallback = document.createElement("div");
      fallback.textContent = "Vinyl player unavailable";
      fallback.style.opacity = "0.6";
      dlg.appendChild(fallback);
    }

    this._dialog = dlg;
    document.body.appendChild(dlg);
    dlg.addEventListener("click", (ev) => {
      if (ev.target === dlg) this._closeDialog();
    });
    dlg.addEventListener("cancel", () => this._closeDialog(), { once: true });
    dlg.showModal();
  }

  _closeDialog() {
    if (this._dialog) {
      if (this._dialog.open) this._dialog.close();
      if (this._dialog.parentNode) this._dialog.parentNode.removeChild(this._dialog);
      this._dialog = null;
    }
    this._vinylInstance = null;
  }

  _renderShell() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; width: 100%; height: 100%; min-height: 0; box-sizing: border-box; }
        .card {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 100%;
          min-height: 120px;
          border-radius: var(--ha-card-border-radius, 18px);
          background: #111;
          color: var(--primary-text-color, #fff);
          box-shadow: var(--ha-card-box-shadow, none);
          cursor: pointer;
          font-family: var(--paper-font-body_-_font-family, sans-serif);
          box-sizing: border-box;
          overflow: hidden;
        }
        .backdrop {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          z-index: 0;
        }
        .overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to top,
            rgba(0,0,0,0.85) 0%,
            rgba(0,0,0,0.35) 45%,
            rgba(0,0,0,0.18) 100%
          );
          z-index: 1;
        }
        .content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          padding: 16px;
          box-sizing: border-box;
        }
        .top {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 0 0 auto;
        }
        .app-icon {
          width: 26px;
          height: 26px;
          color: #fff;
          opacity: 0.95;
        }
        .app-icon ha-icon { width: 100%; height: 100%; }
        .entity-name {
          font-size: 13px;
          font-weight: 500;
          opacity: 0.9;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .meta { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: flex-end; min-height: 0; padding-right: 120px; }
        .title {
          font-size: 20px;
          font-weight: 600;
          line-height: 1.25;
          text-shadow: 0 1px 3px rgba(0,0,0,0.6);
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: anywhere;
        }
        .art {
          margin-top: 4px;
          font-size: 14px;
          opacity: 0.88;
          text-shadow: 0 1px 3px rgba(0,0,0,0.6);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .controls {
          position: absolute;
          right: 14px;
          bottom: 12px;
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 0 0 auto;
        }
        .controls .btn {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          background: transparent;
          color: #fff;
          text-shadow: 0 1px 3px rgba(0,0,0,0.6);
          cursor: pointer;
        }
        .controls .btn:hover { background: rgba(255,255,255,0.2); }
        .controls .btn ha-icon { width: 24px; height: 24px; }
        .controls .btn.play {
          background: rgba(255,255,255,0.22);
          width: 46px;
          height: 46px;
        }
        .controls .btn.play ha-icon { width: 28px; height: 28px; }

        :host([compact]) .top { display: none; }
        :host([compact]) .title { font-size: 15px; -webkit-line-clamp: 1; }
        :host([compact]) .art { font-size: 12px; }
        :host([compact]) .controls { margin-top: 6px; }
        :host([compact]) .controls .btn { width: 34px; height: 34px; }
        :host([compact]) .controls .btn ha-icon { width: 20px; height: 20px; }
        :host([compact]) .controls .btn.play { width: 40px; height: 40px; }
        :host([compact]) .controls .btn.play ha-icon { width: 24px; height: 24px; }
        :host([compact]) .content { padding: 12px; }
      </style>
      <ha-card class="card">
        <div class="backdrop" id="backdrop"></div>
        <div class="overlay"></div>
        <div class="content">
          <div class="top">
            <div class="app-icon"><ha-icon id="appIcon" icon="mdi:disc"></ha-icon></div>
            <div class="entity-name" id="entityName">Now Playing</div>
          </div>
          <div class="meta">
            <div class="title" id="name">Media Player</div>
            <div class="art" id="art"></div>
          </div>
          <div class="controls" id="controls">
            <button class="btn" data-action="previous" title="Previous"><ha-icon icon="mdi:skip-previous"></ha-icon></button>
            <button class="btn play" data-action="play" title="Play/Pause"><ha-icon icon="mdi:play"></ha-icon></button>
            <button class="btn" data-action="next" title="Next"><ha-icon icon="mdi:skip-next"></ha-icon></button>
          </div>
        </div>
      </ha-card>
    `;
    this._card = this.shadowRoot.querySelector(".card");
    this._backdrop = this.shadowRoot.getElementById("backdrop");
    this._appIcon = this.shadowRoot.getElementById("appIcon");
    this._entityName = this.shadowRoot.getElementById("entityName");
    this._name = this.shadowRoot.getElementById("name");
    this._art = this.shadowRoot.getElementById("art");
    this._controls = this.shadowRoot.getElementById("controls");

    const cardTap = (ev) => {
      if (ev.composedPath().includes(this._controls)) return;
      this._openDialog();
    };
    this._card.addEventListener("click", cardTap);

    if (this._resizeObs) this._resizeObs.disconnect();
    this._resizeObs = new ResizeObserver(() => this._updateCompact());
    this._resizeObs.observe(this);
  }

  _updateCompact() {
    const h = this.clientHeight || this.offsetHeight || 0;
    this.toggleAttribute("compact", h > 0 && h < 160);
  }

  connectedCallback() {
    this._bindControls();
    if (this._resizeObs) this._resizeObs.observe(this);
  }

  disconnectedCallback() {
    this._closeDialog();
    if (this._resizeObs) this._resizeObs.disconnect();
  }

  _bindControls() {
    if (!this._controls || this._boundControls) return;
    this._boundControls = true;
    this._controls.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const a = btn.dataset.action;
        if (!this._hass) return;
        const ent = this._hass.states[this._entity];
        if (a === "previous") this._hass.callService("media_player", "media_previous_track", { entity_id: this._entity });
        else if (a === "next") this._hass.callService("media_player", "media_next_track", { entity_id: this._entity });
        else if (a === "play") {
          if (ent && ent.state === "playing") this._hass.callService("media_player", "media_pause", { entity_id: this._entity });
          else this._hass.callService("media_player", "media_play", { entity_id: this._entity });
        }
      });
    });
  }

  _renderState() {
    const ent = this._hass.states[this._entity];
    if (!ent) return;
    this._name.textContent = ent.attributes.media_title || ent.attributes.friendly_name || "Media Player";
    this._art.textContent = ent.attributes.media_artist || "";
    this._entityName.textContent = ent.attributes.friendly_name || "Now Playing";

    const pic = ent.attributes.entity_picture;
    if (pic) {
      this._backdrop.style.backgroundImage = `url("${this._hass.hassUrl(pic)}")`;
    } else {
      this._backdrop.style.backgroundImage = "";
    }

    const playIcon = this._controls && this._controls.querySelector('button[data-action="play"] ha-icon');
    if (playIcon) playIcon.icon = ent.state === "playing" ? "mdi:pause" : "mdi:play";
  }
}

customElements.define("vinyl-media-trigger-card", VinylMediaTriggerCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "vinyl-media-trigger-card",
  name: "Vinyl Media Trigger",
  description: "Media player card that opens the vinyl player popup"
});
class VinylPlayerCard extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._entity = null;
    this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    if (!config.entity || !config.entity.startsWith("media_player.")) {
      throw new Error("Specify a media_player entity");
    }
    this._config = config;
    this._entity = config.entity;
    this._showTonearm = config.show_tonearm !== false;
    this._showVolume = config.show_volume !== false;
    this._version = config.version === "v2" ? "v2" : "v1";
    this._renderShell();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !this._entity) return;
    const entity = hass.states[this._entity];
    if (!entity) return;

    const isPlaying = entity.state === "playing";
    const art = entity.attributes.entity_picture
      ? hass.hassUrl(entity.attributes.entity_picture)
      : "";

    this._updateClasses(isPlaying);
    this._updateArt(art);
    this._updateMeta(entity);
  }

  getCardSize() {
    return 4;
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
      columns: 12
    };
  }

  _renderShell() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --vinyl-accent: var(--primary-color, #4db8ff);
          display: block;
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;
        }
        .container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 18px;
          padding: 22px;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;
          color: var(--primary-text-color, #fff);
          font-family: var(--paper-font-body_-_font-family, sans-serif);
          overflow: hidden;
        }
        .vinyl-wrap {
          position: relative;
          flex: 0 0 auto;
          width: var(--vinyl-size, 240px);
          height: var(--vinyl-size, 240px);
        }
        .vinyl {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background:
            radial-gradient(circle at 30% 30%, #2a2a2a 0%, #151515 35%, #050505 70%, #000 100%);
          box-shadow:
            0 8px 40px rgba(0,0,0,0.85),
            inset 0 0 28px rgba(0,0,0,0.9),
            inset 0 0 4px rgba(255,255,255,0.12);
          animation: spin 3.2s linear infinite;
          transition: animation-duration 0.6s ease;
        }
        .vinyl.playing-fast { animation-duration: 2.4s; }
        .vinyl.paused {
          animation-play-state: paused;
        }
        .vinyl::before {
          content: "";
          position: absolute;
          inset: 6%;
          border-radius: 50%;
          background:
            repeating-radial-gradient(
              circle at 50% 50%,
              rgba(0,0,0,0.65) 0px,
              rgba(0,0,0,0.65) 1px,
              rgba(70,70,70,0.35) 1px,
              rgba(70,70,70,0.35) 3px
            );
        }
        .vinyl::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: linear-gradient(
            135deg,
            rgba(255,255,255,0.16) 0%,
            rgba(255,255,255,0.05) 22%,
            rgba(255,255,255,0) 42%,
            rgba(0,0,0,0.35) 100%
          );
          pointer-events: none;
        }
        .gloss {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: radial-gradient(
            circle at 78% 30%,
            rgba(255,240,200,0.5) 0%,
            rgba(255,240,200,0.16) 24%,
            rgba(255,240,200,0) 46%
          );
          mix-blend-mode: screen;
          pointer-events: none;
          display: none;
          z-index: 1;
        }
        :host([version="v2"]) .vinyl::after { display: none; }
        :host([version="v2"]) .vinyl {
          background: radial-gradient(circle at 50% 50%, #2a2a2a 0%, #151515 35%, #050505 70%, #000 100%);
          box-shadow:
            0 8px 40px rgba(0,0,0,0.85),
            inset 0 0 28px rgba(0,0,0,0.9);
        }
        :host([version="v2"]) .gloss { display: block; }
        .label {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 42%;
          height: 42%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: var(--vinyl-accent);
          box-shadow:
            inset 0 0 0 3px rgba(255,255,255,0.25),
            inset 0 0 0 10px rgba(0,0,0,0.12);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: spin-label 3.2s linear infinite;
          transition: animation-duration 0.6s ease;
        }
        .label.playing-fast { animation-duration: 2.4s; }
        .label.paused { animation-play-state: paused; }
        @keyframes spin-label {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .label img.art {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .label .placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background:
            radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.25) 100%);
        }
        .label .placeholder ha-icon {
          width: 45%;
          height: 45%;
          color: rgba(255,255,255,0.9);
        }
        .spindle {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 14px;
          height: 14px;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: radial-gradient(circle at 35% 35%, #d9d9d9, #8a8a8a 60%, #444);
          box-shadow: 0 0 6px rgba(0,0,0,0.8);
          z-index: 3;
        }
        .tonearm {
          position: absolute;
          top: -7%;
          left: 58%;
          width: 30%;
          height: 34%;
          transform-origin: 50% 0%;
          transform: rotate(-28deg);
          transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 4;
          filter: drop-shadow(0 3px 6px rgba(0,0,0,0.7));
        }
        .tonearm-body {
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 4px;
          height: 100%;
          margin-top: 22%;
          background: linear-gradient(90deg, #0d0d0d, #1c1c1c 50%, #060606);
          border-radius: 3px;
          box-shadow: 0 0 4px rgba(0,0,0,0.9);
        }
        .tonearm-body::after {
          content: "";
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 10px;
          height: 12px;
          border-radius: 3px;
          background: linear-gradient(180deg, #2b2b2b, #101010);
          box-shadow: 0 0 3px rgba(0,0,0,0.9);
        }
        .tonearm-head {
          position: absolute;
          bottom: -21%;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 18px;
          background: linear-gradient(180deg, #232323, #0a0a0a);
          border-radius: 28% 28% 42% 42%;
          box-shadow: 0 2px 4px rgba(0,0,0,0.85);
          border: 1px solid rgba(255,255,255,0.06);
        }
        .tonearm.playing {
          transform: rotate(-10deg);
        }
        .meta {
          text-align: center;
          max-width: 100%;
          width: 100%;
          box-sizing: border-box;
        }
        .title {
          font-size: 18px;
          font-weight: 600;
          line-height: 1.35;
          overflow-wrap: anywhere;
          word-break: break-word;
          max-width: 100%;
          margin: 0 auto;
        }
        .artist {
          margin-top: 4px;
          font-size: 14px;
          opacity: 0.75;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .controls {
          margin-top: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        .controls .btn {
          width: 46px;
          height: 46px;
          border-radius: 50%;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.08);
          color: var(--primary-text-color, #fff);
          cursor: pointer;
          transition: background 0.2s ease, transform 0.1s ease;
        }
        .controls .btn:hover { background: rgba(255,255,255,0.16); }
        .controls .btn:active { transform: scale(0.92); }
        .controls .btn ha-icon { width: 24px; height: 24px; }
        .controls .btn.play { background: rgba(255,255,255,0.08); width: 56px; height: 56px; }
        .controls .btn.play:hover { background: rgba(255,255,255,0.16); }
        .controls .btn.play ha-icon { width: 30px; height: 30px; }
        .volume {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin: 18px auto 0 auto;
          max-width: 240px;
        }
        .volume ha-icon { color: var(--primary-text-color, #fff); opacity: 0.6; width: 18px; height: 18px; flex: 0 0 auto; }
        .volume input[type="range"] {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 3px;
          border-radius: 2px;
          background: linear-gradient(90deg, var(--primary-text-color, #fff) 0 var(--val, 0%), rgba(255,255,255,0.25) var(--val, 0%) 100%);
          outline: none;
          cursor: pointer;
          flex: 1 1 auto;
        }
        .volume input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--primary-text-color, #fff);
          border: none;
          box-shadow: 0 1px 4px rgba(0,0,0,0.5);
        }
        .volume input[type="range"]::-moz-range-thumb {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--primary-text-color, #fff);
          border: none;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      </style>
      <div class="container">
        <div class="vinyl-wrap">
          <div class="vinyl" id="vinyl"></div>
          <div class="gloss" id="gloss"></div>
          <div class="label" id="label"></div>
          <div class="spindle"></div>
          <div class="tonearm" id="tonearm">
            <div class="tonearm-head"></div>
            <div class="tonearm-body"></div>
          </div>
        </div>
        <div class="meta">
          <div class="title" id="title">Not playing</div>
          <div class="artist" id="artist"></div>
          <div class="controls" id="controls">
            <button class="btn" data-action="previous" title="Previous"><ha-icon icon="mdi:skip-previous"></ha-icon></button>
            <button class="btn play" data-action="play" title="Play/Pause"><ha-icon icon="mdi:play"></ha-icon></button>
            <button class="btn" data-action="next" title="Next"><ha-icon icon="mdi:skip-next"></ha-icon></button>
          </div>
          <div class="volume">
            <ha-icon icon="mdi:volume-low"></ha-icon>
            <input type="range" id="volume" min="0" max="1" step="0.01">
            <ha-icon icon="mdi:volume-high"></ha-icon>
          </div>
        </div>
      </div>
    `;
    this._vinyl = this.shadowRoot.getElementById("vinyl");
    this._label = this.shadowRoot.getElementById("label");
    this._tonearm = this.shadowRoot.getElementById("tonearm");
    this._title = this.shadowRoot.getElementById("title");
    this._artist = this.shadowRoot.getElementById("artist");
    this._controls = this.shadowRoot.getElementById("controls");
    this._playIcon = this._controls.querySelector('button[data-action="play"] ha-icon');
    this._volume = this.shadowRoot.getElementById("volume");
    this.setAttribute("version", this._version);
    if (this._tonearm) this._tonearm.style.display = this._showTonearm ? "" : "none";
    if (this._volume) this._volume.closest(".volume").style.display = this._showVolume ? "" : "none";
    this._bindControls();
    this._bindVolume();

    if (this._resizeObs) this._resizeObs.disconnect();
    this._resizeObs = new ResizeObserver(() => this._fitVinyl());
    this._resizeObs.observe(this);
  }

  _fitVinyl() {
    const host = this;
    const w = host.clientWidth || host.offsetWidth || 0;
    const h = host.clientHeight || host.offsetHeight || 0;
    if (!w || !h) return;
    const cap = parseFloat(
      getComputedStyle(host).getPropertyValue("--vinyl-max")
    ) || 300;
    const size = Math.min(w * 0.82, h * 0.6, cap);
    host.style.setProperty("--vinyl-size", `${Math.max(90, size)}px`);
  }

  connectedCallback() {
    this._bindControls();
    if (this._resizeObs) this._resizeObs.observe(this);
  }

  disconnectedCallback() {
    if (this._resizeObs) this._resizeObs.disconnect();
  }

  _bindControls() {
    if (!this._controls) return;
    this._controls.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._onControl(btn.dataset.action);
      });
    });
  }

  _onControl(action) {
    if (!this._hass) return;
    const entity = this._entity;
    const state = this._hass.states[entity];
    switch (action) {
      case "previous":
        this._hass.callService("media_player", "media_previous_track", { entity_id: entity });
        break;
      case "next":
        this._hass.callService("media_player", "media_next_track", { entity_id: entity });
        break;
      case "play": {
        if (state && state.state === "playing") {
          this._hass.callService("media_player", "media_pause", { entity_id: entity });
        } else {
          this._hass.callService("media_player", "media_play", { entity_id: entity });
        }
        break;
      }
    }
  }

  _updateClasses(isPlaying) {
    if (!this._vinyl) return;
    this._vinyl.classList.toggle("paused", !isPlaying);
    this._vinyl.classList.toggle("playing-fast", isPlaying);
    if (this._label) {
      this._label.classList.toggle("paused", !isPlaying);
      this._label.classList.toggle("playing-fast", isPlaying);
    }
    if (this._tonearm) this._tonearm.classList.toggle("playing", isPlaying);
  }

  _updateArt(art) {
    if (!this._label) return;
    this._label.innerHTML = "";
    if (art) {
      const img = document.createElement("img");
      img.className = "art";
      img.src = art;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      this._label.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "placeholder";
      const icon = document.createElement("ha-icon");
      icon.icon = "mdi:music";
      ph.appendChild(icon);
      this._label.appendChild(ph);
    }
  }

  _updateMeta(entity) {
    if (!this._title) return;
    this._lastState = entity.state;
    this._title.textContent =
      entity.attributes.media_title ||
      entity.attributes.media_content_id ||
      entity.attributes.friendly_name ||
      "Not playing";
    this._artist.textContent = entity.attributes.media_artist || "";
    this._updateClasses(entity.state === "playing");

    if (this._playIcon) {
      this._playIcon.icon = entity.state === "playing" ? "mdi:pause" : "mdi:play";
    }
    if (this._volume) {
      const vol = entity.attributes.volume_level;
      if (typeof vol === "number") {
        this._volume.value = String(vol);
        this._volume.style.setProperty("--val", `${Math.round(vol * 100)}%`);
      }
    }
  }

  _bindVolume() {
    if (!this._volume || this._volumeBound) return;
    this._volumeBound = true;
    this._volume.addEventListener("input", (ev) => {
      const val = Number(ev.target.value);
      ev.target.style.setProperty("--val", `${Math.round(val * 100)}%`);
      if (!this._hass) return;
      this._hass.callService("media_player", "volume_set", {
        entity_id: this._entity,
        volume_level: val
      });
    });
  }
}

customElements.define("vinyl-player-card", VinylPlayerCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "vinyl-player-card",
  name: "Vinyl Player",
  description: "Media player with spinning vinyl record UI"
});

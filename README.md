# Vinyl Player Cards

Super-minimal, plug &amp; play cards for Home Assistant that turn your boring media player into a beautiful spinning vinyl record — nothing extra, nothing complicated. Just volume, play/pause and track skips.

Two cards, one aesthetic. No bloated setup, no endless options, no dashboards full of config you'll forget what does what.

![Vinyl player card in action](screenshots/Animation-card-7.gif)

---

## Cards

### 1 · Vinyl Player Card (full size)

A cool, ready-to-go, full-size spinning vinyl record you drop straight onto any dashboard.

- A full-size vinyl record that **spins while playing** with the album artwork as the center label.
- A **tonearm that swings down onto the record** when music plays and lifts when paused.
- **Previous / play-pause / next** controls, right on the card.
- A thin, clean **volume slider**.
- Two visual styles:
  - **V1** — light &amp; gloss spin together with the record.
  - **V2** — a fixed warm light stays still on the right while the record spins underneath.
- Use it directly on a dashboard, or it appears automatically inside the popup of the trigger card.

![Vinyl player card in action](screenshots/Animation.gif)

### 2 · Vinyl Media Trigger Card (compact)

A super-minimalistic album-art trigger home.

- Compact, fits in **2 rows** of dashboard height.
- Shows the album artwork, the track name and the artist.
- Built-in music controls: **previous / play-pause / next**.
- **Tap the card** and it presents "music mode" — a popup where the currently playing track takes over the entire dashboard.
- One card for the whole day; the big player only appears when you actually want it.

![Trigger card in action](screenshots/Animation-card-6.gif)

---

## What these cards are (and are not)

| This is...  | This is NOT... |
|---|---|
| Minimal, plug-and-play aesthetic card | A crowded feature overload |
| Just volume, play/pause and skips | A settings labyrinth |
| A nice thing for a media center / kitchen / living-room tablet | Bloatware |

**No extra buttons. No alarms. No presets. No config files to craft by hand.** Point the card at your media player entity and it simply works.

---

## Prerequisites

- **Home Assistant** (2024.7 or newer).
- A **`media_player` entity** with controls support (Spotify, Apple Music, Alexa Media Player, Sonos, Roon, etc.).
- **No extra cards or integrations are required.** These cards do not depend on card-mod, mushroom, layout cards, or any other custom component — just Home Assistant's built-in media player services.

Album artwork: the cards use the media player's built-in `entity_picture` attribute, which Home Assistant already populates for most integrations (including Alexa Media Player — no extra configuration needed). If a device reports no album art, the card gracefully falls back to a vinyl gradient and shows the track title/artist from the media entity instead.

---

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=h-moi&repository=home-assistant-vinyl-player&category=plugin)

> The badge above points to this repository once published.

1. Make sure [HACS](https://hacs.xyz) is installed.
2. Click the badge above, or go to **HACS → ⋮ → Custom repositories** and add this repository as a **Frontend** category.
3. Install **Vinyl Player Cards**.
4. Refresh your browser and add a card.

HACS registers both Lovelace resources for you. If not, add them manually:

```yaml
resources:
  - url: /hacsfiles/home-assistant-vinyl-player/vinyl-player-card.js
    type: module
  - url: /hacsfiles/home-assistant-vinyl-player/vinyl-media-trigger-card.js
    type: module
```

### Manual

Copy the files from [`dist/`](dist) into `<config>/www/`, then register them:

```yaml
resources:
  - url: /local/vinyl-player-card.js
    type: module
  - url: /local/vinyl-media-trigger-card.js
    type: module
```

---

## Usage

| Card type | Description |
| --- | --- |
| `custom:vinyl-player-card` | The full spinning-record player. |
| `custom:vinyl-media-trigger-card` | Compact trigger card; tap to open the full player popup. |

Both cards are configured from the Home Assistant card editor (or YAML):

```yaml
# Compact trigger card
type: custom:vinyl-media-trigger-card
entity: media_player.living_room
name: Living Room
show_tonearm: true
show_volume: true
version: v2
```

```yaml
# Full-size vinyl player card
type: custom:vinyl-player-card
entity: media_player.living_room
show_tonearm: true
show_volume: true
version: v2
```

---

## Configuration options

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | The `media_player` entity to control. |
| `name` *(trigger only)* | string | — | Label shown at the top of the trigger card. |
| `show_tonearm` | boolean | `true` | Show the tonearm that swings onto the record. |
| `show_volume` | boolean | `true` | Show the volume slider. |
| `version` | select | `v1` | Visual style: `v1` (gloss spins) or `v2` (static light). |

---

## Support

- Found a bug or want a feature? Open an [issue](../../issues).
- Pull requests are welcome.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE) for copyright notices and more information.

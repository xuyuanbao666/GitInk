<div align="center">

# GitInk · 码上山河

**Turn your GitHub year into a living Chinese landscape. Fly through it on a sword.**

[**Paint my year ↗**](https://xuyuanbao666.github.io/GitInk/?lang=en)　·　[Fly now](https://xuyuanbao666.github.io/GitInk/?fly=1&lang=en)　·　[简体中文](README.zh-CN.md)　·　[Profile Action](docs/action.md)　·　[Offline edition](https://github.com/xuyuanbao666/GitInk/releases/latest/download/GitInk.html)

<a href="https://xuyuanbao666.github.io/GitInk/"><img src="docs/media/passage.webp" alt="A GitHub contribution calendar becomes a painted valley. A sword rider flies above the river, a mountaintop temple and a lantern-lit village." width="840"></a>

[Watch the 24-second film with sound](https://xuyuanbao666.github.io/GitInk/film.html?lang=en)　·　[Open a snowy night](https://xuyuanbao666.github.io/GitInk/?season=winter&amp;hour=22&amp;lang=en)

</div>

Each active week raises a peak. A streak feeds a waterfall. When the sun sets, public stars and releases light up the valley.

## Try it in 30 seconds

1. Open [GitInk](https://xuyuanbao666.github.io/GitInk/?lang=en). Enter a public GitHub username and pick a year. On a phone, tap the magnifier. No sign-in or API key is required.
2. Select a summit to read its week. Tap the signature for the daily calendar. Drag across the sky to leave a trail of wet ink.
3. Choose **Sword flight**. Cruise through the valley, steer for yourself, or jump to a particular week. In the example, the second peak has a temple above the clouds.
4. Return to the painting and open **Share**. Save a wallpaper, a phone poster, an animated SVG or a short year-in-review film. Scan a public poster’s QR code to launch a flight. Imported calendars stay unlinked. The link opens a fresh lookup. Keep a data snapshot to reproduce the same calendar later.

| [Spring · cherry blossoms](https://xuyuanbao666.github.io/GitInk/?season=spring&amp;hour=16.8) | [Summer · jade water](https://xuyuanbao666.github.io/GitInk/?season=summer&amp;hour=11) |
| --- | --- |
| ![Spring](docs/media/spring.jpg) | ![Summer](docs/media/summer.jpg) |
| [Autumn · dawn](https://xuyuanbao666.github.io/GitInk/?season=autumn&amp;hour=6.3) | [Winter · lanterns](https://xuyuanbao666.github.io/GitInk/?season=winter&amp;hour=22) |
| ![Autumn](docs/media/maple.jpg) | ![Winter](docs/media/moon.jpg) |

## Share a flight

[Launch above the temple](https://xuyuanbao666.github.io/GitInk/?fly=2&season=summer&hour=10&lang=en) or [cruise by moonlight](https://xuyuanbao666.github.io/GitInk/?fly=1&season=winter&hour=22&lang=en). Add `fly=1` to any landscape URL to start automatically. Higher numbers select a one-based active week, capped at the last available peak. For a custom flight link, use **Share → Flight link**.

## Put the scroll on your GitHub profile

Download **Animated profile image** from the Share panel. Commit `gitink.svg` beside your profile README and paste this Markdown.

```md
[![My GitInk landscape](./gitink.svg)](https://xuyuanbao666.github.io/GitInk/)
```

For automatic refreshes, use the [complete workflow](docs/action.md). The Action renders the file. You decide whether to commit it.

```yaml
- uses: xuyuanbao666/GitInk@v1.1.0
  with:
    user: ${{ github.repository_owner }}
    season: spring
    hour: '16.8'
    output: gitink.svg
```

The self-contained SVG wraps a raster painting with animated ripples and weather. PNG works in viewers that restrict embedded images or motion.

## Fly the river

| Over the water | Above the clouds |
| --- | --- |
| ![A sword rider approaching an arched bridge](docs/media/valley.jpg) | ![A temple and a lantern bridge over the mist](docs/media/summit.jpg) |

| Action | Keyboard | Touch |
| --- | --- | --- |
| Turn, climb, descend | Arrows or WASD | Drag the scene or use the left stick |
| Boost | Hold Shift | Hold the double chevron |
| Cruise / manual | R | Tap the flight mode |
| Jump between weeks | [ and ] | Arrows beside the date |
| Pause / photo | Space / C | Pause / camera |
| Hide controls / return | H / Esc | Menu or flight guide / back arrow |

The sky controls can follow local time and the Northern Hemisphere seasons, or cycle a whole day in 96 seconds. Sound starts off. The optional river and wind are synthesized in the browser.

## Run locally

Use Node.js 22.12+ or 24 LTS.

```sh
git clone https://github.com/xuyuanbao666/GitInk.git
cd GitInk
npm ci
npm run dev
```

Render a painting from your terminal. Replace `octocat` with a GitHub login.

```sh
npm run paint -- --user octocat --season winter --hour 22 --output gitink.svg
npm run paint -- --demo --width 3840 --height 2160 --output landscape.png
npm run paint -- --json calendar.json --output my-year.png
```

| Command | Result |
| --- | --- |
| `npm run build` | Static site in `dist/`. Serve the folder over HTTP or HTTPS. |
| `npm run portable` | Self-contained `out/GitInk.html`. Open it directly. |
| `npm test` | Calendar, cache, artwork, CLI, profile Action boundaries and simulated flights. |
| `npm run test:ui` | Desktop, touch and offline checks after both builds. Uses Edge on Windows, Chrome elsewhere, or `BROWSER_PATH`. |

## What the numbers mean

- Weeks start on Monday and stop at the chosen year’s boundaries. A peak’s reference height scales with the square root of its weekly total. Perspective, overlap and decorative ridges are artistic. Click for the underlying number.
- Longer streaks feed the largest waterfalls. Quiet periods deepen the mist. Public repositories, known stars and releases add buildings, stars and lanterns, with visual limits. Repository metadata reflects the lookup date. It does not reconstruct historical star totals.
- The bundled example is a dated public snapshot. A zero-activity year has no countable peaks. Online lookups never substitute a different account’s numbers.
- The browser requests public calendars from [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api) and public repository metadata from GitHub. Calendar queries share the login and year with the provider. Local imports stay on the device. The CLI reads GitHub’s public calendar directly. [Data coverage, privacy and limits](docs/data.md).
- The animated painting uses Canvas 2D. Flight loads Three.js on demand and needs WebGL 2. Movie export uses the browser’s MediaRecorder. Low power mode and reduced motion are in the menu. The offline edition contains the example and the full renderer. New online lookups still require a connection.

## Make a contribution

See [CONTRIBUTING.md](CONTRIBUTING.md) for the rendering pipeline, test commands and places to add a season, data source or accessibility improvement.

[MIT](LICENSE) · [Third-party notices and fonts](THIRD_PARTY.md) · Independent of GitHub.

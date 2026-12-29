<div align="center">

# GitInk · 码上山河

**Turn your GitHub contribution graph into a Chinese ink painting. Ride a flying sword across your year.**

[**Paint my year ↗**](https://xuyuanbao666.github.io/GitInk/?lang=en)　·　[Fly now](https://xuyuanbao666.github.io/GitInk/?fly=1&lang=en)　·　[简体中文](README.zh-CN.md)　·　[Profile Action](docs/action.md)　·　[Offline edition](https://github.com/xuyuanbao666/GitInk/releases/latest/download/GitInk.html)

<a href="https://xuyuanbao666.github.io/GitInk/?lang=en"><img src="docs/media/passage.webp" alt="A GitHub contribution calendar unfolds into an ink landscape. A sword rider glides past misty peaks and riverside villages." width="840"></a>

[Watch the 24-second film with sound](https://xuyuanbao666.github.io/GitInk/film.html?lang=en)　·　[Open a snowy night](https://xuyuanbao666.github.io/GitInk/?season=winter&hour=22&lang=en)

</div>

[**View the handscroll without controls**](https://xuyuanbao666.github.io/GitInk/?view=scroll&fly=1&lang=en) · Tap the paper to return to the controls.

In **v2.1.0**, each active week raises a peak in a side-scrolling 2D *shanshui* (山水) handscroll. Long streaks feed waterfalls. After dark, stars and releases light the sky and riverbanks.

The default painting layers six original ink studies with mist, moving water, brush lettering and vermilion highlights. Your active weeks determine the placement, depth and scale of the peaks. For a blue-green edition, turn on **More options → Mineral colors** or open [`?style=mineral`](https://xuyuanbao666.github.io/GitInk/?style=mineral&lang=en).

## Paint your year

1. Open [GitInk](https://xuyuanbao666.github.io/GitInk/?lang=en), enter a public GitHub username and choose a year. On a phone, tap the magnifier. No sign-in or API key required.
2. Pick a peak to see that week’s contributions. Tap the signature for the daily calendar. Drag a finger or mouse across the paper to leave a trail of ink.
3. Choose **Sword flight** to cruise along the river. Steer to take control. The scroll loops from the last active week back to the first.
4. Return to the painting and open **Share** for a 4K wallpaper, phone poster, animated SVG or 16-second film.

| [Spring · blossoms](https://xuyuanbao666.github.io/GitInk/?season=spring&hour=16.8&lang=en) | [Summer · river](https://xuyuanbao666.github.io/GitInk/?season=summer&hour=11&lang=en) |
| --- | --- |
| ![Spring](docs/media/spring.jpg) | ![Summer](docs/media/summer.jpg) |
| [Autumn · dawn](https://xuyuanbao666.github.io/GitInk/?season=autumn&hour=6.3&lang=en) | [Winter · lanterns](https://xuyuanbao666.github.io/GitInk/?season=winter&hour=22&lang=en) |
| ![Autumn](docs/media/maple.jpg) | ![Winter](docs/media/moon.jpg) |

## Fly the scroll

| [First active week · `fly=1`](https://xuyuanbao666.github.io/GitInk/?fly=1&season=winter&hour=22&lang=en) | [Second active week · `fly=2`](https://xuyuanbao666.github.io/GitInk/?fly=2&season=summer&hour=10&lang=en) |
| --- | --- |
| ![A sword rider gliding over the river](docs/media/valley.jpg) | ![A mountaintop temple above the mist](docs/media/summit.jpg) |

| Action | Keyboard | Touch |
| --- | --- | --- |
| Fly left or right, reverse direction | ← → or A D | Drag horizontally on the scene or left stick |
| Climb or descend | ↑ ↓ or W S | Drag vertically |
| Boost | Hold Shift | Hold the double chevron |
| Cruise / free flight | R | Tap the flight mode |
| Jump between weeks | `[` and `]` | Arrows beside the date |
| Pause / photo | Space / C | Pause / camera |
| Hide controls / return | H / Esc | Flight guide / back arrow |

Choose **Share → Flight link** to start at the first active week (`fly=1`). Change it to `fly=2` for the second, or pick a later week up to the last available peak. Public posters include a flight QR code. Links look up the calendar again, so save a data snapshot to preserve the exact counts. Imported calendars stay unlinked.

## Put the scroll on your GitHub profile

Download **Share → Animated profile image**, commit `gitink.svg` beside your profile README and paste this Markdown.

```md
[![My GitInk landscape](./gitink.svg)](https://xuyuanbao666.github.io/GitInk/)
```

For automatic updates, use the [complete workflow](docs/action.md). The Action renders the image. Your workflow decides whether to commit it. Switch `style` from `ink` (default) to `mineral` for blue and green washes.

```yaml
- uses: xuyuanbao666/GitInk@v2.1.0
  with:
    user: ${{ github.repository_owner }}
    style: ink
    season: spring
    hour: '16.8'
    output: gitink.svg
```

The SVG embeds a raster painting and animates ripples and weather. Choose PNG for viewers that restrict embedded images or motion.

## Run locally

Use Node.js 22.12+ or 24 LTS.

```sh
git clone https://github.com/xuyuanbao666/GitInk.git
cd GitInk
npm ci
npm run dev
```

Render from the command line with a public username, the bundled example or a local snapshot.

```sh
npm run paint -- --user octocat --season winter --hour 22 --output gitink.svg
npm run paint -- --demo --style mineral --width 3840 --height 2160 --output landscape.png
npm run paint -- --json calendar.json --output my-year.png
```

| Command | Result |
| --- | --- |
| `npm run build` | Static site in `dist/`. Serve over HTTP or HTTPS. |
| `npm run portable` | Self-contained `out/GitInk.html`. Open it directly. |
| `npm test` | Calendar, cache, artwork, CLI, profile Action and simulated flights. |
| `npm run test:ui` | Desktop, touch and offline checks after both builds. Uses Edge on Windows, Chrome elsewhere, or `BROWSER_PATH`. |

Both painting and flight use Canvas 2D. Video export needs MediaRecorder. **More options** includes low power and reduced motion settings. The offline edition includes the example and full renderer. New lookups need an internet connection.

## How to read the landscape

- Weeks begin on Monday and stay within the selected year. A peak’s reference height scales with the square root of that week’s total. Overlap and decorative ridges affect what you see. Select a peak for exact counts.
- Quiet periods deepen the mist. Public repositories add buildings, known stars add starlight and releases light lanterns. Visual counts are capped. Metadata reflects the lookup date, even for earlier years.
- The example is a dated public snapshot. An empty year has no contribution peaks. A failed lookup never substitutes another account’s data.
- The browser sends the username and year to the independent [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api) and requests public repository metadata from GitHub. The CLI reads GitHub’s public calendar directly. Public counts can include anonymized private activity. Local imports stay on your device. [Data coverage, privacy and limits](docs/data.md).

[Contributing](CONTRIBUTING.md) · [MIT](LICENSE) · [Third-party notices and fonts](THIRD_PARTY.md) · Independent of GitHub.

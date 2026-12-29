# Contributing to GitInk

English and Chinese issues and pull requests are welcome. 中文和英文都可以。

## Reproduce a change

1. Use Node.js 24 and run `npm ci`.
2. Run `npm run dev`. The default public sample needs no credentials.
3. Run `npm test`, `npm run build`, `npm run portable` and `npm run test:ui`. For browser tests, use a locally installed Edge on Windows or Chrome on macOS/Linux, or set `BROWSER_PATH` to a Chromium executable.
4. For a visual change, include comparable screenshots with the same username, year, hour and season. Use the demo or synthetic data. Keep private information out of screenshots and logs.

## Where to work

| Path | Responsibility |
| --- | --- |
| `src/data` | Public calendar, schema validation, metadata, snapshot and caching |
| `src/world.js` | Monday-based grouping and the reproducible mapping from calendar to peaks |
| `public/ink` | Six original monochrome studies used as ink textures by the browser, portable build and CLI |
| `src/art` | Paper, brushwork, animated water, weather, interactive ink and SVG export |
| `src/scroll` | 2D journey, layered scenery, calligraphic character, water reflections, plants and architecture |
| `src/main.js`, `src/viewer.js`, `src/panels.js` | User interface, lifecycle and controls |
| `src/i18n.js` | English and Chinese strings |
| `cli/paint.js`, `action.yml` | Local rendering and GitHub Actions |
| `scripts/portable.js` | Single-file offline packaging |

Keep generated screenshots out of the source tree unless they are referenced in documentation. For compatibility fixes, include the browser, screen dimensions, reproduction steps and whether reduced motion or low power mode was enabled. Please avoid sending tokens or private calendar exports.

## 提交改动

本地先运行 `npm ci` 和 `npm run dev`。画面改动建议附同一账号、年份、季节与时辰下的前后截图。移动端问题请说明浏览器、屏幕尺寸、是否开启轻量模式。使用内置示例或模拟数据复现即可，无需公开私人日历或访问令牌。

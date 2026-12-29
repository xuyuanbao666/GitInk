# How GitInk reads a year

[简体中文](#数据来源与离线导入)

## Calendar

The landscape encodes daily counts from a [public GitHub profile](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile). Contributions include more than commits. A person can opt to show anonymized counts for private activity. GitInk reads the public counts and does not request private repository details.

- **Web app.** A lookup sends the public login and calendar year to [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api), an independent service at `github-contributions-api.jogruber.de`. The browser also requests public project metadata from `api.github.com`. These cross-origin requests omit cookies and carry no access token. The service can cache a calendar for an hour. A refresh in GitInk skips the app's own cached copy.
- **CLI and GitHub Actions.** The calendar comes from [GitHub's public calendar HTML](https://github.com/users/xuyuanbao666/contributions?from=2026-01-01&to=2026-12-31), fetched anonymously. Counts are read from the associated day labels. GitInk rejects a missing count instead of guessing from the square's color.
- **Offline.** The start page and offline edition have no preselected profile. The historical [demo snapshot](../src/data/snapshot.js) is used by the CLI and tests only. Imported JSON and HTML are parsed locally. The import path makes no network request and never executes embedded markup.

A year begins on January 1. An in-progress year stops at the recorded cutoff. Select a month to narrow the calendar using UTC dates. Weeks start on Monday. The first and last week and all streaks are clipped to the selected period, including leap days. Annual and monthly total counts use the same daily records. Only weeks with activity become contribution peaks. An empty year can still have scenery. Missing calendars, unreadable dates and invalid responses raise errors.

## How the landscape follows the calendar

Each peak represents a Monday–Sunday week with activity. Its horizontal position blends the order of active weeks with the average date weighted by daily contributions. A week's base height follows the square root of its total relative to the busiest week. Concentrated days narrow the peaks. Long streaks can add waterfalls. A long gap increases the room for mist.

The composition uses the selected dates and counts plus the case-insensitive username. A monthly scene ignores counts from the other months. A year uses its busiest month for the default scenery, with the earliest month breaking ties. An empty year uses spring. Natural scenery remains visible in quiet periods. Weather and the boat move, and optional repository details can change when fetched again.

## Repositories, stars and lanterns

GitInk records stars and releases at lookup time, even if you choose an earlier year.

| Item | Coverage |
| --- | --- |
| Repositories | Up to 100 most recently updated [public repositories owned by the user](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user), including forks. |
| Stars | Sum across the returned repositories. A truncated result has no account-wide total. |
| Releases | Anonymous requests sample the first two returned repositories if enough [REST quota](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) remains. [Published releases](https://docs.github.com/en/rest/releases/releases#list-releases) can include prereleases. Tags alone do not count. |
| Optional CLI token | Only a query for public repository metadata is sent to GitHub GraphQL with the supplied token. Repositories must pass both public visibility checks. Drafts are excluded. For a repository with more than 40 release records the count stays unknown. |

A missing total is `null` and a verified zero is `0`. If repository metadata is unavailable, the contribution calendar still works. Individual lamps and stars reflect known counts. GraphQL access can be restricted in Actions, in which case metadata falls back to anonymous GitHub REST.

## Local storage

The browser reuses the same username and year for one hour. A second year for the same user can share the fresh repository counts. If a connection fails, GitInk may show a saved copy for the **same** username and year, marked stale. Without a matching saved calendar the app reports an error and leaves the form available. Up to 16 calendar entries are stored under `gitink.calendar.v1.` keys in local storage. Entries older than 30 days are ignored and pruned on later writes. Remove those keys to clear the cache. Storage restrictions do not prevent a fresh lookup.

## Import a calendar

For a direct copy from GitHub, open the address below in a signed-out window, substituting your username and year. Save the HTML document, then use GitInk's import control.

```text
https://github.com/users/octocat/contributions?from=2024-01-01&to=2024-12-31
```

You can also import a GitInk profile, the flat JSON from GitHub Contributions API, GitHub GraphQL `contributionCalendar.weeks`, or a list of daily counts. In a manually prepared JSON file, **omitted dates mean zero contributions**. Supply a cutoff to avoid extending an incomplete export through the entire year. Public network lookups require coverage for every day through the cutoff.

```json
{
  "login": "octocat",
  "year": 2024,
  "through": "2024-03-01",
  "days": [
    { "date": "2024-02-28", "count": 1 },
    { "date": "2024-02-29", "count": 3 }
  ]
}
```

This is a format example. The numbers above are illustrative. Use unique ISO dates and whole, nonnegative counts. Keep the input below 4 MiB. A login in the file takes precedence over a fallback login. Remove any fields you would not want to share before publishing a file.

## 数据来源与离线导入

网页和通用离线版均不内置作者日历。打开首页或仅指定年份、月份时，不会发起账号查询。提交用户名或打开带 `user` 的分享链接才会读取相应的日历。命令行的 `--demo` 使用独立的历史示例。

年报与月报使用同一份按 UTC 日期排列的日历。月报只统计该月到截止日为止的贡献，跨月的活跃周与连续记录在月初、月末截断，闰日照常计入。切换月份不会重新查询。保存数据时始终保留全年记录，导出的总结图只显示当前选择的时段。

月景只用当月的逐日记录，其他月份增减贡献不会改变这一月的山势。峰的位置由活跃周顺序和按贡献次数加权的日期共同决定。年报取贡献最多的月份为景，若并列则取最早的月份。无贡献的年份默认取春景。相同记录与账号可复现山势。船和天气会动，仓库元数据更新时点缀也可能变化。

- **贡献日历**读取 GitHub 个人主页公开展示的每日贡献次数。贡献包括提交以外的活动。若用户自愿公开匿名的私有活动统计，日历也可能包含这些次数。程序不查询私有仓库详情。
- **网页查询**将用户名和年份发送到第三方 [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api)，并向 GitHub REST 获取公开仓库信息。跨域请求不携带登录 Cookie 或访问令牌。第三方服务可能缓存一小时。
- **命令行和 Actions**直接匿名读取 GitHub 官方贡献日历。显式传入令牌时，仅用于 GitHub GraphQL 公开仓库元数据查询，查询受限时回退到匿名 REST。
- **统计范围**为当年 1 月 1 日至记录截止日，周一为每周起点。只有存在贡献的周会生成贡献峰。真正的零贡献年可以观景，查询失败不会生成虚假的零贡献年。
- **仓库和星光**取查询时最近更新的最多 100 个自有公开仓库，含派生仓库。切换往年时仍使用读取时的仓库快照。若仓库列表不完整，账户总星数保持未知。
- **发布和灯火**在匿名接口额度充足时最多读取两个仓库。令牌查询会剔除草稿，单仓库超过 40 条发布记录时将该项记为未知。预发布版本属于公开发布，只有标签不计入。
- **缓存**按用户名和年份分别保存，正常复用一小时，断网时可使用同一用户同一年的旧副本。浏览器最多保留 16 项，30 天以上的数据会在后续写入时清理。可在浏览器开发者工具中删除本站以 `gitink.calendar.v1.` 开头的本地存储项。
- **离线导入**可在未登录的窗口打开上方 GitHub 网址，将账号和年份换成自己的信息，保存 HTML 后导入。也可使用上面的 JSON 格式，省略日期按零贡献处理，未结束的年份应写清截止日。文件仅在本地解析，建议小于 4 MiB。

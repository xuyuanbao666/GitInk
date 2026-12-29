# Add GitInk to your profile

[简体中文](#将山河放上个人主页)

## One image, no workflow

Generate an SVG or PNG in GitInk, place it next to your profile README, then add this Markdown. The image lives in your repository and needs no rendering server.

```md
[![GitInk landscape](./gitink.svg)](https://xuyuanbao666.github.io/GitInk/)
```

SVG includes the raster painting, animated weather and ripples. Viewers can disable CSS motion. Use PNG for a flat image or when a viewer blocks embedded content.

## Refresh the image with GitHub Actions

In your [profile repository](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme), save the following as `.github/workflows/gitink.yml` on the default branch. Run **Actions → GitInk → Run workflow** once. Then add the Markdown above.

The job is designed for `ubuntu-latest`. It requests [`contents: write`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions) for the final commit. GitInk itself only creates an image. It does not run Git commands. For a render-only workflow, remove the last step and use `contents: read`.

```yaml
name: GitInk
on:
  workflow_dispatch:
  schedule:
    - cron: '23 1 * * *'
permissions:
  contents: write
concurrency: gitink-profile
jobs:
  paint:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: xuyuanbao666/GitInk@v2.3.1
        with:
          user: ${{ github.repository_owner }}
          output: gitink.svg
          style: ink
      - name: Update profile image
        run: |
          git add -- gitink.svg
          if git diff --cached --quiet -- gitink.svg; then exit 0; fi
          git config user.name 'github-actions[bot]'
          git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
          git commit -m 'Refresh GitInk landscape' -- gitink.svg
          git push
```

The [schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) requests one update each day at 01:23 UTC. Remove the `schedule` block for manual runs. For repositories with a protected branch, publish the generated image through your existing review process. For immutable dependencies, replace the release tag with the [full commit SHA](https://docs.github.com/en/actions/reference/security/secure-use) of the GitInk release you reviewed.

### Inputs

| Name | Default | Meaning |
| --- | --- | --- |
| `user` | Repository owner | Public GitHub login. Set this explicitly when the repository belongs to an organization. |
| `year` | Current UTC year | Four digits. Omit it to roll over in January. |
| `month` | Whole year | Optional number from 1 to 12. Only dates within that month count. A month after the cutoff is rejected. |
| `style` | `ink` | `ink` for ink wash or `mineral` for mineral colors. Both work with SVG and PNG. |
| `season` | Season of the selected or busiest month | `spring`, `summer`, `autumn` or `winter`. |
| `hour` | 16.8 for the year, automatic for a month | Time of day in the landscape, from 0 to 24. Fractions are decimal hours. |
| `output` | `gitink.svg` | A path such as `images/profile.svg` or `assets/winter.png` inside the workspace. Update the commit and README paths if you change it. |
| `token` | Empty | Optional. Set to `${{ github.token }}` to query public project metadata through GitHub GraphQL. The calendar always uses a signed-out request. |

Add `id: landscape` to the step to read its `${{ steps.landscape.outputs.file }}` relative path in a later step. The action installs production dependencies with lifecycle scripts disabled in runner temporary storage. The caller's package manifest and `node_modules` stay untouched.

### Local CLI

Run these commands in a clone of GitInk with Node.js 22.12+ and npm. The supplied fonts and native canvas bindings render without a browser.

```sh
npm ci
npm run paint -- --demo --output out/preview.svg
npm run paint -- --demo --month 7 --output out/july.png
npm run paint -- --user octocat --year 2024 --season autumn --hour 18 --output out/profile.svg --save-json out/calendar.json
npm run paint -- --json out/calendar.json --style mineral --season winter --hour 21 --width 3840 --height 2160 --output out/winter.png
npm run paint -- --help
```

An optional `GITINK_TOKEN` environment variable enables the same public metadata query as the action. Keep credentials out of files, arguments and browser input. The CLI reports optional metadata omissions separately. If the calendar fails, it exits unsuccessfully before replacing the existing image. See [data sources and file formats](data.md).

## 将山河放上个人主页

1. 在与用户名同名的个人主页仓库中，把上面的 YAML 保存到默认分支的 `.github/workflows/gitink.yml`。
2. 进入 **Actions → GitInk → Run workflow** 手动运行一次。工作流最后一步会在画面变化时提交 `gitink.svg`，该步骤需要仓库内容写权限。
3. 把本文开头的 Markdown 加入个人主页 README。默认使用水墨风格（`style: ink`），改为 `style: mineral` 可切换到青绿设色。`season` 控制季节，`hour` 使用十进制小时，`16.8` 表示 16 点 48 分。
4. 示例计划每天北京时间 9 点 23 分运行一次。删除 `schedule` 段即可改为仅手动运行。若只想保存一张图，也可直接下载图片并手动放进仓库。

按月作画时填入 `month: '7'`，或在命令行加上 `--month 7`。可选 1 至 12，超出日历截止月份时会报错。省略 `season` 时，年报采用贡献最多月份的季节，月报按所选月份取景。省略 `hour` 时，月份有各自默认的时辰。`--save-json` 始终保存完整的全年日历，方便回看其他月份。

需要固定年份时填写 `year`，留空会跟随 UTC 年份切换。修改输出文件名时，同步更新最后一步的 Git 路径和 README 图片路径。若仓库开了分支保护，请按现有审核流程提交文件。

命令行同样默认使用 `--style ink`，可用 `--style mineral` 切换风格。命令行可以离线读取本地日历、生成 4K 壁纸并保存可复用的数据快照。详细范围见[数据来源与离线导入](data.md#数据来源与离线导入)。

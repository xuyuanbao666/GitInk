<div align="center">

# 码上山河 · GitInk

**把一年的 GitHub 贡献画成一卷山水，御剑飞过自己写下的每一周。**

[**直接御剑 ↗**](https://xuyuanbao666.github.io/GitInk/?fly=1&lang=zh)　·　[打开画卷](https://xuyuanbao666.github.io/GitInk/?lang=zh)　·　[English](README.md)　·　[放到 GitHub 主页](docs/action.md#将山河放上个人主页)　·　[下载单文件离线版](https://github.com/xuyuanbao666/GitInk/releases/latest/download/GitInk.html)

<a href="https://xuyuanbao666.github.io/GitInk/?fly=1&amp;lang=zh"><img src="docs/media/passage.webp" alt="御剑飞过春江、夏日云海、秋山与冬夜灯火，点击直接起飞" width="840"></a>

[观看 24 秒有声短片](https://xuyuanbao666.github.io/GitInk/film.html?lang=zh)　·　[直接进入冬夜](https://xuyuanbao666.github.io/GitInk/?season=winter&amp;hour=22&amp;lang=zh)

</div>

[**赏画 · 隐去操作栏，保留行书与印章**](https://xuyuanbao666.github.io/GitInk/?view=scroll&fly=1&lang=zh)　轻点画面恢复操作。

**2.1.0 · 云山入墨**　淡墨铺远山，浓墨勾松石，剑穗和印章上点几笔朱砂。每个活跃周一座主峰，连日的创作化作溪瀑。入夜后，仓库的星标照亮天空，发布记录点起山间的灯。

**点上方动图，一键起飞。** 手机和电脑都能直接看飞剑沿江巡航，无需登录或填写用户名。也可以从示例画卷的[第二峰云桥](https://xuyuanbao666.github.io/GitInk/?fly=2&season=summer&hour=10&lang=zh)出发。

## 第一次游玩

1. 打开[码上山河](https://xuyuanbao666.github.io/GitInk/?lang=zh)，填入 GitHub 用户名并选择年份。手机点顶部放大镜。
2. 点山峰查看那一周的日期和贡献数，点左下角署名看日历和最高峰。在空白处轻轻一划，墨迹会沿纸面洇开。
3. 点 **御剑飞行**，飞剑会沿江巡航。电脑用左右键调头、上下键升降，按住 `Shift` 加速。手机拖动画面或左侧摇杆，按住右侧双箭头加速。
4. 回到画卷，点 **分享** 保存 4K 壁纸、手机海报、主页动图或年度短片。公开数据生成的海报支持扫码御剑，本地导入的日历不加二维码。链接会重新查询公开数据，想留住今天的记录，可在菜单里保存数据快照。

默认用水墨作画。在 **更多选项** 菜单开启 **青绿设色**，或打开[青绿画卷](https://xuyuanbao666.github.io/GitInk/?style=mineral&lang=zh)（`?style=mineral`），给山峦染上石青石绿。

| [春 · 江上飞花](https://xuyuanbao666.github.io/GitInk/?season=spring&amp;hour=16.8&amp;lang=zh) | [夏 · 碧水青峰](https://xuyuanbao666.github.io/GitInk/?season=summer&amp;hour=11&amp;lang=zh) |
| --- | --- |
| ![春日画卷](docs/media/spring.jpg) | ![夏日画卷](docs/media/summer.jpg) |
| [秋 · 霜林初晓](https://xuyuanbao666.github.io/GitInk/?season=autumn&amp;hour=6.3&amp;lang=zh) | [冬 · 雪夜千灯](https://xuyuanbao666.github.io/GitInk/?season=winter&amp;hour=22&amp;lang=zh) |
| ![秋日画卷](docs/media/maple.jpg) | ![冬夜画卷](docs/media/moon.jpg) |

## 邀请朋友入画

在分享面板选择「御剑链接」，把自己的航线发给朋友，也可以邀他们[沿着冬夜河道御剑](https://xuyuanbao666.github.io/GitInk/?fly=1&season=winter&hour=22&lang=zh)。链接里的 `fly` 取值为 1 到 54，按活跃周的顺序选峰。`fly=1` 从第一峰出发，`fly=2` 从第二峰出发，超过已有峰数时从最后一峰起飞。

## 把山河挂到个人主页

从分享面板下载 `gitink.svg`，将其放入个人主页仓库，和 `README.md` 放在同一目录。然后在 README 中加入以下一行。

```md
[![我的代码山河](./gitink.svg)](https://xuyuanbao666.github.io/GitInk/)
```

希望画卷每天更新，可以复制[完整工作流](docs/action.md#将山河放上个人主页)。渲染步骤如下。

```yaml
- uses: xuyuanbao666/GitInk@v2.1.0
  with:
    user: ${{ github.repository_owner }}
    style: ink
    season: spring
    hour: '16.8'
    output: gitink.svg
```

将 `style: ink` 改为 `style: mineral` 即可切换到青绿设色。SVG 内嵌完整底图，使用 CSS 驱动波光与花雪。需要静态图时，可通过命令行直接输出 PNG。

## 飞行操作

| 沿江入画 | 第二峰 · 云桥 |
| --- | --- |
| ![春日穿过河谷](docs/media/valley.jpg) | ![御剑掠过云端](docs/media/summit.jpg) |

| 操作 | 键盘 | 触屏 |
| --- | --- | --- |
| 左右调头 | ← → 或 A、D | 左右拖动摇杆或画面 |
| 上下升降 | ↑ ↓ 或 W、S | 上下拖动摇杆或画面 |
| 加速 | 按住 Shift | 按住双箭头 |
| 自动巡航 / 手动 | R | 点击飞行模式 |
| 前往另一周 | `[` 和 `]` | 日期两侧箭头 |
| 暂停 / 拍照 | 空格 / C | 暂停键 / 相机 |
| 隐藏操作栏 / 返回 | H / Esc | 帮助内的隐去界面 / 左上返回键 |

点击时辰，可跟随当地时钟与北半球季节，或开启自动轮转。自动模式中每 96 秒过一天，过午夜后季节向前推进。网页默认静音，风声和流水由浏览器实时合成。

## 本地运行

使用 Node.js 22.12 以上版本，推荐 Node.js 24。

```sh
git clone https://github.com/xuyuanbao666/GitInk.git
cd GitInk
npm ci
npm run dev
```

用命令行出图时，将 `octocat` 换成自己的用户名。

```sh
npm run paint -- --user octocat --season winter --hour 22 --output gitink.svg
npm run paint -- --demo --style mineral --width 3840 --height 2160 --output landscape.png
npm run paint -- --json calendar.json --output my-year.png
```

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 构建到 `dist/`，可部署到静态托管服务 |
| `npm run portable` | 生成可双击的单文件 `out/GitInk.html` |
| `npm test` | 检查日历、缓存、绘制、CLI、Action 路径和模拟航线 |
| `npm run test:ui` | 完成上述两种构建后，在禁用硬件加速的浏览器中检查桌面、模拟触屏和离线版的 Canvas 2D 飞行画面与操作。Windows 默认使用 Edge，其他平台使用 Chrome，也可用 `BROWSER_PATH` 指定 |

## 数据说明

- 一周从周一开始，首尾截断到所选年份与统计截止日。每个活跃周生成一座主峰，基础高度与周贡献总数的平方根成正比。远近透视和前后遮挡会改变视觉高度，准确数字可点击查看。
- 连续活跃影响瀑布，长时间空白会加重山雾。仓库、星标和公开发布决定村舍、星光和灯火，画面设置了数量上限。切换年份只改变贡献日历，仓库信息取自查询时刻。
- 首页内置作者公开日历快照。零贡献年份保留自然风景，不显示可计数的活跃峰。查询失败时会提示，只有同账号、同年份的数据可作为缓存。
- 网页查询时会将用户名和年份发给 [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api)，另从 GitHub 获取公开仓库资料。导入文件只在本机解析。命令行直接读取 GitHub 公开日历。详见[数据来源与限制](docs/data.md)。
- 画卷和御剑飞行均使用 Canvas 2D，影片导出需要 MediaRecorder。手机上可在菜单中开启轻量渲染或减少动态效果。离线版包含示例、绘图与完整飞行功能，新账号查询需要联网。

欢迎提交主题、交互优化和兼容性改进。参见[贡献指南](CONTRIBUTING.md)。

[MIT 许可证](LICENSE) · [第三方依赖与字体](THIRD_PARTY.md) · 本项目独立开发，与 GitHub 官方无隶属关系。

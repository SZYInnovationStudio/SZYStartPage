# SZY起始页（SZYStartPage）

一个纯前端的浏览器起始页。气质目标只有一个：**清爽、安静、想一直用下去**。

- Vue 3（Composition API）+ Vite + TypeScript，原生 CSS 变量，没有 UI 库、没有图标库、没有 i18n 库。
- 全部状态存 `localStorage`，无后端、无 API Key。
- 桌面端与移动端同等重要：同一套设计令牌，靠断点重排，而不是整体缩放。
- 首次访问使用思源宋体，显示秒、日期和一言，背景为 3px 柔焦的本地[林间晨光](./pexels-sargonsama-38440480.jpg)。已保存的主题、壁纸和时间偏好会保留。
- 网页、Chrome 和 Edge 扩展共用同一份界面代码。见[扩展安装、离线说明和商店发布指南](./PUBLISHING.md)。
- 材质可一键切换：**液态玻璃（默认）/ 毛玻璃**。

---

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 类型检查，生成两种扩展及附带自用版下载包的 dist/
npm run preview    # 预览构建产物
npm test           # 构建后运行浏览器回归测试，需要本机 Chrome
```

可以将 `dist/` 部署到静态服务器的任意子路径。在本地建议用 `npm run preview` 打开网页。构建时输出带 `defer` 的单个经典脚本，双击 `dist/index.html` 也能启动，但访问本地文件时远程图床可能拒绝请求，此时使用内置壁纸。

完整构建自动生成自用版 `plugin.zip` 和商店版 `release/SZYStartPage-store.zip`。网页版下载按钮指向域名根目录的 `/plugin.zip`，子路径部署时请将 `dist/plugin.zip` 另放一份到域名根目录。双击本地页面时，下载指向同目录的 `plugin.zip`。仅构建网页可用 `npm run build:web`，该命令会复用已有的自用包。

## 目录结构

```
├── index.html                      # 网页和扩展入口
├── pexels-sargonsama-38440480.jpg  # 本地默认壁纸，按原文件打包
├── extension/                      # Manifest V3、_locales 四语名称与简介、不同尺寸的图标
├── store-assets/                   # 商店展示用图标、截图和宣传图
├── icons/                          # 搜索引擎的本地图标（ICO / PNG）
├── public/
│   ├── appearance.js               # 首帧前恢复外观，避免内联脚本
│   ├── privacy.html                # 可单独部署的扩展隐私说明
│   ├── favicon.svg
│   ├── fonts/                      # 自托管字体（OFL），按 unicode-range 切片
│   └── wallpapers/fallback.jpg     # 远程图片不可用时的内置壁纸
├── scripts/
│   ├── build-extensions.mjs        # 构建、校验并压缩自用版和商店版
│   ├── build-fonts.py              # 重新生成字体与 fonts.css（一般不需要跑）
│   └── make-fallback-wallpaper.py  # 重新生成内置壁纸
└── src/
    ├── App.vue                     # 版心、模式切换与弹窗共用遮罩
    ├── types.ts
    ├── styles/
    │   ├── tokens.css              # 设计令牌：版心、节奏、圆角、阴影、字号、颜色、字体栈
    │   ├── base.css                # 重置 + 共享原语（按钮、胶囊、输入框、设置行）
    │   ├── glass.css               # 材质层：毛玻璃 / 液态玻璃基线层 / 折射增强层
    │   ├── motion.css              # 过渡类、缓动曲线与 reduced-motion
    │   └── fonts.css               # 206 个 @font-face（由脚本生成）
    ├── composables/                # 设置、壁纸、书签、时钟、弹窗、媒体查询、空闲计时
    ├── lib/                        # 输入判断、搜索引擎、翻译地址、Bing 壁纸、亮度分析、高度折叠过渡
    ├── i18n/                       # 简中 / 繁中 / English / 日本語
    ├── icons/                      # 手写 SVG 图标路径
    └── components/
        ├── TopControls.vue         # 右上角的模式与设置控件
        ├── ClockDisplay.vue        # 时间与日期
        ├── ClockDigits.vue         # 主时钟与设置预览共用的等宽数字
        ├── SearchBox.vue           # 搜索胶囊、URL 直跳提示、键盘与输入法处理
        ├── EngineMenu.vue / TranslateMenu.vue
        ├── BookmarkBar.vue         # 固定书签（最多两行，超出折叠）
        ├── BookmarkDialog.vue      # 全部书签
        ├── SettingsDialog.vue      # 设置面板
        ├── DialogShell.vue         # 弹窗 / 底部抽屉通用外壳
        ├── WallpaperLayer.vue      # 壁纸层
        ├── PageQuote.vue           # 一言正文和出处，接口与缓存见 lib/hitokoto.ts
        ├── AppFooter.vue
        ├── LiquidRefractionDefs.vue# 折射滤镜定义
        └── ui/                     # 分段控件、开关（步进器已不再使用）
```

## 设计令牌与双端节奏

所有令牌都在 `src/styles/tokens.css`，桌面端与移动端共用同一套，只在断点里收紧节奏。

| 令牌 | 桌面端 | 移动端（≤720px） |
| --- | --- | --- |
| `--content-max` | `1080px`（≥1500px 放宽到 `1120px`） | 同左 |
| `--gutter` | `clamp(24px, 5vw, 64px)` | 同左（窄屏落到 24px） |
| `--rhythm` | `clamp(30px, 4.4vh, 48px)` | `clamp(22px, 3.25vh, 36px)` |
| `--fs-time` | `clamp(4.125rem, min(8.25vw, 12vh), 6.5rem)` | `clamp(3.25rem, 16.25vw, 4.625rem)` |
| `--fs-time-wallpaper` | `clamp(5rem, 11vw, 9rem)` | `clamp(3.5rem, 18vw, 6rem)` |
| `--shadow-float` | `0 12px 40px rgba(0,0,0,0.08)` | `0 8px 30px rgba(0,0,0,0.06)` |

- 用 `--radius-pill` 定义胶囊和圆形入口，用 `--radius-panel` 定义 26px 面板圆角。
- 简洁模式的上下留白按 43 / 57 分配，壁纸模式保留 48 / 52，短屏单独限制顶部空间，横屏进一步收紧行距。
- 纯色背景跟随主题，壁纸背景根据图片亮度或手动指定的文字明暗配色。手动选择浅色或深色主题后，弹窗和菜单会采用指定主题。局部渐变和文字投影保证亮处的可读性。

## 材质：液态玻璃与毛玻璃

所有玻璃表面只用 `glass.css` 里的类，切换材质只需要改 `<html data-material>`。

| 类 | 用途 |
| --- | --- |
| `.glass` | 玻璃基类（两种材质共用） |
| `.glass--panel` | 弹窗、下拉菜单：更实的表面色 |
| `.glass--float` | 浮层：叠加唯一允许的一层阴影 |
| `.glass--refract` | 允许叠加折射增强层 |
| `.glass--interactive` | hover / press 时表面与边缘高光亮度变化 |

毛玻璃使用 24px 柔化与细边。液态玻璃使用 7px 柔化，通过柔边内阴影和渐变蒙版绘制弧形高光。弹窗和菜单单独使用 28px 柔化和较实的表面色，提升文字对比度。

搜索框、右上角控件和书签使用 `v-lens`。在支持 SVG 背景滤镜的 Chromium 浏览器上，`src/lib/lens.ts` 按圆角矩形的边缘法线生成位移图，对小圆弧做双倍采样，平滑过渡到中心无位移区，用 `feDisplacementMap` 实现折射。相同尺寸共享位移图，尺寸改变后重新计算。关闭折射、使用毛玻璃、低内存设备或不支持的浏览器保留基础材质。开启减少动态效果后禁用跟随鼠标的高光。

## 功能

**两种模式**（右上角按钮切换）

- 简洁模式（默认）：时间 → 搜索框 → 固定书签，单列居中。
- 壁纸模式：居中的大号时间，日期跟随「显示日期」开关；鼠标 / 触控无操作 3 秒后时间降到 0.85 不透明度，交互后恢复（始终可见）。壁纸用铺满视口的 `<img>` 实现 `cover`，不用 `background-attachment: fixed`。「背景遮罩」选「壁纸柔焦」时，壁纸模式也使用柔焦后的背景。

**搜索框**

搜索结果、直达网址、翻译、首页书签、全部书签和外部链接都在新标签页打开。浏览器如果拦截弹窗，起始页仍会保留当前内容。

- 网页版和自用扩展的左侧图标可切换搜索引擎。按钮与菜单共用根目录 `icons/` 的图标，Vite 在构建时处理资源路径，打开菜单无需访问搜索网站。
- 网页版和自用扩展按菜单顺序，用 `Alt+1` 到 `Alt+6` 切换 Google、Bing、百度、DuckDuckGo、Yandex 和搜狗。搜索词与引擎选择会保留，设置和书签管理弹窗内不响应。
- 商店版使用 `chrome.search.query` 调用浏览器默认搜索引擎，左侧显示地球图标，不提供引擎菜单或切换快捷键。
- 智能输入判断：显式协议、`localhost`、IP，或带已知顶级域的域名 → 搜索框下方出现「直接访问」提示条，回车或点击即跳转；其余按当前引擎构造搜索地址。判断刻意保守，`README.md`、`node.js`、`3.14` 这类输入仍然走搜索。
- 右侧翻译图标：弹出语言选择（9 种语言，记住上次选择）并**在新标签页**打开翻译页，页面内不调用任何翻译接口。文本模式 `https://translate.google.com/?sl=auto&tl={目标语言}&text={编码文本}`，网址模式 `https://translate.google.com/translate?sl=auto&tl={目标语言}&u={URL}`；菜单里可切换 Google / 百度，网址模式固定走 Google。
- 键盘：`/` 或 `⌘/Ctrl + K` 聚焦，`Esc` 先关闭菜单或提示，输入时可退出焦点并保留搜索词。菜单内上下键 / Home / End 导航；输入法组字中的回车不会误触发跳转。

**书签**

- 数据结构 `{ id, title, url, icon?, pinned }`，存 `localStorage`；数组顺序即用户排序。
- 简洁模式只渲染 `pinned: true`，默认显示 6 个（设置里 4–8）；窄屏最多两行，超出部分折叠成 `+N`。
- 「全部书签」弹窗：搜索、点击跳转、固定 / 取消固定、上移 / 下移、删除、添加（名称 + 网址）。
- 默认六个站点使用本地单色图标。网页优先显示自定义图标，其他站点请求 favicon.ico，失败时回退首字母。扩展仅使用本地图形或首字母，不会在打开新标签页时逐个请求书签站点。窄屏从每行的更多按钮展开操作。关闭管理面板前可撤销最近一次删除。

**设置面板**

- 外观可设置界面语言、主题、玻璃材质、折射、字体和一言。
- 壁纸可选择默认图、Bing、上传或链接，并调整文字明暗、背景遮罩、虚化与镜像地址。
- 时间支持 12/24 小时制、秒和日期。书签支持调整固定数量和打开管理面板。
- 关于展示中英文站名、工作室主页和 GitHub 仓库。网页版检查压缩包后提供下载，扩展版在这里提供本地隐私说明。

**壁纸**

- 默认使用林间晨光。可以切换到 Bing、上传图片或填写链接。上传上限为 3 MiB。换图时先验证图片并写入本地，失败保留上一张图片。选择新的来源会取消旧请求。
- 默认图和内置图使用浅色文字，其他新图片在允许跨域读取像素时使用 48×48 画布计算中心加权亮度。可以手动选择文字颜色。
- 背景柔焦同时作用于两种模式，强度范围 0–60px。拖动滑块时同步更新主图与预览，操作结束后保存。关闭后简洁模式显示纯色，壁纸模式显示清晰图。

**字体**：Inter、Noto Sans SC（思源黑体）、Noto Serif SC（思源宋体）、Rubik、系统字体，全部 OFL 授权自托管，`@font-face` + `font-display: swap`。切换只影响时间、搜索框文字与 UI 正文，图标不随字体变化。繁中与日文界面会优先使用系统 CJK 字体（我们只自托管了简中字形），避免简体字形外泄。

**一言**

简洁模式默认在页脚上方显示诗句和出处，正文字号最大为 17px。壁纸模式隐藏一言并中止加载，切回简洁模式后保留开关偏好。开启时使用[一言语句接口](https://developer.hitokoto.cn/sentence/)，选用诗词分类，长度为 8 至 16 字。有详情链接时可点击诗句在新标签页查看。连续访问会复用一分钟内的缓存，超时或断网时显示上次成功获取的语句或内置诗词。关闭「设置 → 外观 → 显示一言」后不再发起请求。

**页脚**：`京ICP备2024098823号-4`、`由 SZY创新工作室 开发`、`开源地址`。低对比度、无彩色链接，hover / focus 只加下划线并略微提亮；文字很小但热区补到 44px 级。壁纸模式下极淡，无操作时隐去。

## 持久化

全部使用 `localStorage`，键统一加 `szy:` 前缀：

| 键 | 内容 |
| --- | --- |
| `szy:settings` | 模式、材质、折射、主题、时间、书签数量、引擎、翻译、壁纸来源与明暗等 |
| `szy:hitokoto` | 最近一次获取的一言及缓存时间 |
| `szy:lang` | 界面语言 |
| `szy:font` | 字体选择 |
| `szy:bookmarks` | 书签数组 |
| `szy:wallpaper` | 壁纸来源、地址、上次亮度分析结果、Bing 解析日期 |

读写都包了 `try/catch`：隐私模式或配额写满时页面照常可用，只是不落盘。

## Bing 每日壁纸

选择 Bing 后，先通过 CORS 请求官方 JSON 接口，失败时才尝试用户配置的镜像，默认地址为 `https://60s.viki.moe/v2/bing`，清空可禁用。接口返回的 JSON 不作为脚本执行。成功后按本地日期缓存地址，刷新失败会保留原图。没有可用图片时使用 `public/wallpapers/fallback.jpg`。

## 动效

- 首屏从背景底色渐显，持续 620ms。动画不阻挡点击，开启减少动态效果时直接显示。
- 进入 / 展开统一用 `cubic-bezier(0.32, 0.72, 0, 1)`（接近临界阻尼，前段快、收尾稳）；退出 / 收起用 `cubic-bezier(0.5, 0, 0.75, 0)`（先慢后快）；颜色、透明度这类状态过渡用 `cubic-bezier(0.65, 0, 0.35, 1)`。全站没有线性过渡。
- 按压反馈用 `cubic-bezier(0.34, 1.56, 0.64, 1)`，幅度只有 `scale(0.94 ~ 0.97)`。
- 弹窗直接挂载到 body，玻璃面板与背景遮罩分别过渡，避免外层透明度干扰背景模糊。设置切换到书签管理时共用同一层遮罩。移动端抽屉从底部滑入。
- 模式切换：时间是同一个元素，在两种布局之间连续变形（`App.vue` 在布局变化前后各量一次，用 WAAPI 从旧位置和旧字号过渡到新位置，440ms 弹簧曲线；切换中途再点一次会从当前视觉位置接续）。搜索框、书签圆钮和标题各自在原位淡入淡出，外层保持不透明，保证玻璃在过渡中持续采样壁纸。退场时锁定原位置，不参与新布局。切回简洁模式时保留搜索词。
- 书签弹窗的列表是 `TransitionGroup`：新增 / 删除用高度折叠（`lib/collapse.ts` 的 JS 钩子，同时过渡纵向内外边距与透明度，带 margin / padding 的行也能完整收起），上移 / 下移用 FLIP 位移。搜索过滤时空状态与提示文字用纯透明度过渡。
- 设置面板里随选项出现或消失的行（边缘折射、壁纸来源、背景虚化）用同一个折叠过渡（grid 行高 + 透明度），来源切换是先收后展；切换分区时面板内容从标签方向滑入。
- 右上角按钮的图标切换是缩小淡出再放大淡入。
- `prefers-reduced-motion: reduce`：移除全部位移与 overshoot，只保留透明度渐变；滑块、提示条、列表换位改为瞬移，折叠过渡直接完成。

## 双端适配清单

**共享**

- 主要按钮的热区至少 44×44px，页脚链接用伪元素扩展热区。
- 字号用 `clamp()` / 视口单位；触控端不依赖 `:hover`，按压反馈走 `:active`。

**桌面端**

- 版心 1080–1120px，搜索框最大宽度 616px、高度 60px，书签圆钮直径 50px，顶部控件靠右并避开设备安全区。
- 弹窗居中（`max-width: 560px`），遮罩 `rgba(0,0,0,0.26 ~ 0.32)`，不超过 0.35。
- `Tab` 顺序：右上角控件 → 引擎按钮 → 输入框 → 翻译 → 搜索 → 书签 → 一言详情（如有） → 页脚；`focus-visible` 描边用当前文字色 55% 透明度。搜索框自动聚焦时保持原样，点击、输入或快捷键聚焦后显示柔光，并轻抬 2px。Tab 导航时加强轮廓。开启减少动态效果后仅改变颜色和透明度。

**移动端**

- `100dvh`；顶部控件用 `env(safe-area-inset-top)` / `env(safe-area-inset-right)`，页脚与抽屉用 `env(safe-area-inset-bottom)`。
- 弹窗为底部抽屉：下拉标题栏可关闭，顶部圆角 26px、`max-height: 85dvh`、内部可滚动、底部留安全区。
- 弹窗打开时锁定背景滚动（`<html>` 加 `is-scroll-locked`：`overflow: hidden` + 背景层 `touch-action: none`），关闭后恢复；弹窗 Teleport 到 `body`，所以背景层的 `touch-action` 不会影响抽屉内部滚动。
- 下拉菜单根据可见视口的上下空间选择展开方向并限制高度。
- 搜索框高 52px，书签圆钮直径 44px。窄屏下保持每个可见按钮至少有 44px 的触控区域。
- 输入框聚焦时键盘弹出会把搜索框滚回可视区域；输入框字号不小于 16px，iOS 不会自动放大页面。
- 320px 窄屏实测无横向溢出。

## 浏览器回归测试

扩展构建完成后运行 `npm run test:extension`，可检查两个 ZIP 的目录、权限及原图完整性，并在断网的临时浏览器配置中打开实际新标签页。测试环境的安装与 Edge 运行方式见[发布指南](./PUBLISHING.md)。

`npm test` 会执行生产构建，再通过 Playwright Core 调用已安装的 Chrome。可通过环境变量 `CHROME_PATH` 指定浏览器可执行文件。详见 `tests/start-page.test.mjs`。

测试在独立浏览器上下文中模拟外部请求，覆盖初次加载、一言缓存与开关、关于与插件下载、引擎快捷键、新标签页导航、时钟宽度、搜索引擎图标、搜索框焦点、模式切换动效、弹窗遮罩与焦点、旧版配置、异常存档、搜索和翻译、书签撤销、壁纸请求竞态、配额不足、抽屉手势、设置持久化、本地文件及子路径部署。布局覆盖 320×568、390×844、844×390 和 1920×1080。移动端为浏览器模拟，尚未覆盖真机 Safari 和 Android Chrome。

## 字体文件

`public/fonts/` 下共 10.2 MB，全部是 SIL OFL 1.1，许可证随文件放在各字体目录的 `LICENSE.txt`。

- Inter、Rubik：只保留 `latin` + `latin-ext` 切片（时间数字与西文 UI 足够）。
- Noto Sans SC、Noto Serif SC：保留 Google Fonts 的 101 个 `unicode-range` 切片，浏览器只会下载当前页面实际用到的分片。
- `src/styles/fonts.css` 由 `scripts/build-fonts.py` 生成，`unicode-range` 取自每个分片真实的 cmap 覆盖范围（包里的声明会列出大量没有字形的码位，照搬会让样式膨胀）。字体样式约 190 KB，通过独立样式链接在应用挂载后加载，不阻塞首屏。

重新生成（一般不需要）：

```bash
npm i -D --no-save @fontsource-variable/inter @fontsource-variable/rubik \
  @fontsource-variable/noto-sans-sc @fontsource-variable/noto-serif-sc
python3 scripts/build-fonts.py     # 需要 python3 + fonttools + brotli
```

## 浏览器支持

面向现代浏览器：Chrome / Edge 108+、Safari 15.4+、Firefox 121+（用到 `:has()`、`100dvh`、`inset`、`aspect-ratio`；`backdrop-filter` 与 `mask-image` 都同时写了 `-webkit-` 前缀版本）。折射增强层只在 Chromium 生效。

## 许可

代码由 SZY创新工作室 开发。字体为 SIL Open Font License 1.1，许可证见 `public/fonts/<family>/LICENSE.txt`。

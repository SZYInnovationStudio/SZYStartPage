# SZY起始页 · Chrome 和 Edge 安装与上架

## 选对安装包

本项目使用 Manifest V3。两个版本都把浏览器的普通新标签页替换为本地的 SZY 起始页，支持桌面版 Chrome 和 Microsoft Edge。安装一个版本即可。

| 用途 | 文件和解压目录 | 搜索方式 |
| --- | --- | --- |
| 自己安装，或在网站提供下载 | [plugin.zip](./plugin.zip)，已解压到 [release/personal](./release/personal/) | 保留六个搜索引擎和 Alt+1 至 Alt+6，不申请额外 API 权限 |
| 送审 Chrome 和 Edge，或提前检查商店效果 | [SZYStartPage-store.zip](./release/SZYStartPage-store.zip)，已解压到 [release/store](./release/store/) | 申请 `search` 权限，调用浏览器默认搜索服务 |

两个商店都上传 **SZYStartPage-store.zip** 原文件。压缩包根目录已有 `manifest.json`，无需再套目录。Chrome 要求提供网页搜索的新标签页扩展尊重用户已有的搜索设置并使用[浏览器搜索接口](https://developer.chrome.com/docs/extensions/reference/api/search)，详见[新标签页搜索政策](https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq)。两个商店包共用这一实现。扩展不会修改地址栏搜索引擎。

## 先在电脑上使用

1. 当前项目可以直接选 `release/personal`。在另一台电脑使用时，把 `plugin.zip` 解压到准备长期保留的目录。
2. Chrome 打开 `chrome://extensions/`，Edge 打开 `edge://extensions/`，启用「开发者模式」。
3. 点击「加载已解压的扩展程序」或「加载解压缩的扩展」，选择直接包含 `manifest.json` 的那层文件夹。可参考 [Chrome 手动安装](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)和 [Edge 手动安装](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)。
4. 确认启用。浏览器询问是否保留新标签页更改时，选择保留。按 `Ctrl+T` 检查。若仍显示其他页面，检查有没有其他新标签页扩展冲突，或组织策略限制。
5. 加载后请保留原文件夹。手动更新时在原位置替换文件，在扩展管理页点「重新加载」，再开一个新标签页。卸载前先保存需要保留的书签和设置。网页版、不同扩展 ID、不同浏览器的本地数据相互独立。

### 让启动浏览器和点击主页按钮也打开起始页

扩展使用 [`chrome_url_overrides.newtab`](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)。启动时本来就打开新标签页的浏览器会直接显示 SZY 起始页。浏览器会保留用户已有的恢复会话、指定网址和主页按钮设置。如需调整，按下表选择「新标签页」。

| 浏览器 | 启动时 | 点击主页按钮时 |
| --- | --- | --- |
| [Chrome](https://support.google.com/chrome/answer/95314) | 打开 `chrome://settings/onStartup`，选「打开新标签页」 | 设置 → 外观 → 显示主页按钮 → 新标签页 |
| [Edge](https://support.microsoft.com/en-us/edge/make-the-switch-to-microsoft-edge) | 打开 `edge://settings/startHomeNTP`，在「Microsoft Edge 启动时」选「打开新标签页」 | 同一设置页中显示主页按钮，选择「新标签页」 |

菜单名称可能随版本变化，可在设置里搜索「启动」或「主页」。隐私窗口的新标签页不在本扩展的覆盖范围内。

### 离线体验

- 默认背景直接打包项目根目录的 `pexels-sargonsama-38440480.jpg` 原图。字体、图标、时钟、日期、两种模式、设置、上传本地壁纸与书签管理均可离线使用。添加的书签保存在起始页内，扩展不读取浏览器收藏夹。
- 简洁模式默认显示一言，断网时使用最近缓存或内置诗词。壁纸模式隐藏一言并停止请求。关闭「设置 → 外观 → 显示一言」并使用默认或上传壁纸，可以避免新标签页主动获取在线内容。
- 网页搜索、翻译、访问外部网站、刷新一言、Bing 每日壁纸和远程图片需要网络。外部结果会在新标签页打开。

## 提交前准备

1. 在两个浏览器分别加载 `release/store`，核对新标签页、默认搜索、设置持久化和断网效果。检查原图、图标、字体及品牌素材的使用和分发授权。
2. 核对[隐私说明](./public/privacy.html)中工作室信息、联系方式、第三方服务及数据处理方式。构建后将 `dist/privacy.html` 发布到自己的 HTTPS 网站。使用无需登录即可访问的完整网址填报，先在未登录窗口打开核对。扩展内部的本地网址不能供审核员访问。
3. 备好开发者联系邮箱、支持渠道、网站地址和商店介绍。明确说明「替换浏览器新标签页」。按实际分发地区和主体完成后台要求的身份、地址及经营者信息验证。
4. [store-assets](./store-assets/) 中的图片单独上传到表单。Chrome 选择 [128×128 图标](./store-assets/chrome-icon.png)，Edge 选择 [300×300 标志](./store-assets/edge-logo.png)。可按顺序上传 [新标签页](./store-assets/newtab.png)、[壁纸模式](./store-assets/wallpaper.png)、[外观设置](./store-assets/settings.png)、[书签管理](./store-assets/bookmarks.png) 四张 1280×800 截图。另备有 [440×280](./store-assets/promo-440.png) 和 [1400×560](./store-assets/promo-1400.png) 两张宣传图。参考 [Chrome 图片规范](https://developer.chrome.com/docs/webstore/images)和 [Edge 商店详情规范](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)。

## 上架 Chrome 网上应用店

1. 用 Google 账号开启[两步验证](https://developer.chrome.com/docs/webstore/program-policies/two-step-verification)。进入[开发者后台](https://chrome.google.com/webstore/devconsole)，同意协议、完成[开发者注册](https://developer.chrome.com/docs/webstore/register)并支付一次性注册费，金额以后台为准。
2. 选择「新建项目 / New item」，上传 `release/SZYStartPage-store.zip`。核对解析出的名称、版本和权限。
3. 在「Store listing」填写说明、类别、语言、支持入口，上传图标和至少一张截图。在「Privacy」填写单一用途、权限用途、远程代码说明、数据披露和隐私政策网址，按真实情况确认承诺。
4. 在分发设置选择公开范围和目标地区。检查预览，选择「Submit for review」。按需选择审核通过后自动发布或手动发布。详见 [Chrome 官方发布流程](https://developer.chrome.com/docs/webstore/publish)。

## 上架 Microsoft Edge 加载项

1. 使用 Microsoft 账号登录 [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview)，[注册 Microsoft Edge 开发者](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account)。Edge 扩展计划免注册费。根据实际情况选择个人或公司并完成验证。
2. 在 Microsoft Edge 工作区选择「Create new extension」，上传同一个 `release/SZYStartPage-store.zip`。
3. 填写 Availability、Properties、Privacy 和 Store listings，选择地区、可见性、类别和语言，提交隐私与权限说明。上传 Edge 标志、截图和可选宣传图。
4. 在审核备注填写下方测试步骤，核对[关于浏览器设置变更的政策](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies)，检查完成后提交认证。后续在后台查看审核结果。详见 [Edge 官方发布流程](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)。

### 清单只有英语，无法点击「添加语言」

版本 1.0.0 只在网页界面中切换语言，扩展包的名称与简短说明是固定文本。自 1.0.1 起，扩展使用 `__MSG_extensionName__` 和 `__MSG_extensionDescription__` 引用 `extension/_locales/` 下的四组消息，默认回退到 `en_US`。详见[微软关于清单只显示一种语言的说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension#if-a-single-locale-appears-but-the-package-includes-multiple-languages)。

1. 保存已填写的英文详情，保留英文行。在同一扩展草稿的「程序包 / Packages」页重新上传新版 `release/SZYStartPage-store.zip`。确认解析出的版本为 1.0.1 或更高，保存并继续。
2. 回到商店清单核对英语（美国）、中文（简体）、中文（繁体）和日语。若有识别到但尚未列出的语言，可在「添加语言」中选回。四种都已列出时下拉框灰显属于正常情况。
3. 打开[四语言填写助手](./store-assets/edge-listing.html)，逐行核对名称和简短说明，检查原有英文资料是否保留，补齐各语言的长说明和徽标，按需补充对应语言的截图、宣传图和搜索词。填写助手只在本地提供材料。

## 可用于商店表单的中文草稿

**名称**

名称由包内语言文件提供。简体中文显示「SZY起始页」，繁体中文显示「SZY起始頁」，英语显示「SZY Start Page」，日语显示「SZY スタートページ」。

**商店介绍**

安装后，SZY起始页会替换浏览器的新标签页。打开新标签就能查看时间、日期和常用书签，或使用浏览器当前的默认搜索引擎。搜索、翻译和书签会在独立标签页打开。

喜欢安静的桌面时，可以切换到只保留大时钟与日期的壁纸模式。自带林间晨光壁纸，也能上传图片、调整柔焦和字体，选择液态玻璃或毛玻璃。无需注册，离线也能看时间、更换本地壁纸、管理书签与调整设置。

简洁模式默认从一言获取诗词，可在外观设置中关闭。联网搜索、在线翻译、外部网页和远程壁纸需要互联网连接。书签和偏好保存在本机，扩展不会修改默认搜索引擎。

**单一用途**

将浏览器新标签页替换为可个性化、可离线显示的本地起始页，方便用户查看时间和访问常用内容。

**search 权限用途**

用户主动在新标签页提交搜索词时，通过 `chrome.search.query` 调用浏览器当前默认搜索引擎，在新标签页打开结果。不会修改搜索引擎设置，也不会在输入时上传搜索词。

**远程代码与数据处理**

扩展执行的代码全部随安装包提供。联网获取的诗句、壁纸元数据和图片仅用于显示。没有后台服务脚本、内容脚本、站点访问权限、广告或统计 SDK。偏好、起始页内书签、上传图片和诗句缓存留在浏览器本地。开启一言或选用网络壁纸时会请求对应服务，主动搜索、翻译和打开外链时相关内容会发往对应服务。按商店问题逐项核实披露，隐私政策与实际发布包应一致。

**审核测试步骤**

无需登录。安装启用并确认新标签页更改，按 Ctrl+T。输入普通关键词回车，核对浏览器默认搜索服务在新标签页显示结果。回到起始页，点击右上角图片按钮进入壁纸模式，确认一言隐藏。断网后新开标签页，核对本地壁纸、时钟和模式偏好。切回简洁模式，可在右上角设置中关闭一言、管理书签或查看关于页的隐私说明。

## 后续构建与更新

### Edge 现有商店条目

本机项目根目录的 `edge-publish.local` 用 JSON 保存 SZY起始页的三个标识，由 `.gitignore` 中的 `*.local` 排除。该文件仅供本机核对，不参与网页和扩展打包。换电脑后从 Partner Center 的扩展概述页重新核对。

| 字段 | 用途 |
| --- | --- |
| `productId` | Edge 更新接口用来指定目标扩展的 Product ID |
| `microsoftStoreId` | 核对 Microsoft Store ID |
| `crxId` | 核对商店安装版的扩展 ID，手动加载的开发版 ID 可能不同 |

首次发布在 Partner Center 完成。上架后按[微软更新 API 文档](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api)提交新版。发布时从安全凭据存储读取有效的 Client ID 和 API Key。不要将密钥写入项目、扩展包或日志。上传 `release/SZYStartPage-store.zip` 后先查询上传结果，确认成功后再提交审核并查询提交状态。

### 构建和测试

使用近版本 Node.js 22 和 npm。在项目根目录运行以下命令。

```powershell
npm ci
npm run build
npm test
npx playwright-core install chromium --no-shell
npm run test:extension
$env:EXT_BROWSER = 'msedge'
npm run test:extension
Remove-Item Env:EXT_BROWSER
```

`npm run build` 先类型检查并构建两种扩展，再构建网页及 `dist/plugin.zip`。`npm test` 会重新构建并用本机 Chrome 检查网站。扩展测试默认使用隔离的 Chrome for Testing，指定 `msedge` 时需要本机安装 Edge。若正式版浏览器限制命令行加载扩展，请按上方步骤手动验证，见 [Playwright 扩展测试说明](https://playwright.dev/docs/chrome-extensions)。

发布新版本时，同步递增 `package.json`、锁文件和 `extension/manifest.json` 中的版本号，重新构建并测试。在原有两个商店条目中上传新版商店 ZIP。更新网页时同步替换网站根目录的 `plugin.zip`，并按数据处理变化更新隐私说明。

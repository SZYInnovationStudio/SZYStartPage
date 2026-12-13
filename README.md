# SZY起始页 · SZY Start Page

一个可以自行部署的浏览器起始页，提供网页版和 Chrome、Edge 新标签页扩展。

简洁模式把时钟、搜索框和常用书签放在一起。点右上角的图片按钮切换到壁纸模式，搜索框、书签和诗句就会隐去。切回来时，刚才输入的搜索词还在。

[从源码安装](#从源码安装) · [部署网页](#部署网页) · [本地开发](#本地开发) · [反馈问题](https://github.com/SZYInnovationStudio/SZYStartPage/issues)

![简洁模式下的 SZY 起始页，林间壁纸上依次显示时钟、搜索框、常用书签和一言](./store-assets/newtab.png)

[壁纸模式](./store-assets/wallpaper.png) · [外观设置](./store-assets/settings.png) · [书签管理](./store-assets/bookmarks.png)

## 从源码安装

本项目使用 Node.js 22 和 npm。首次构建需要下载依赖。

```sh
git clone https://github.com/SZYInnovationStudio/SZYStartPage.git
cd SZYStartPage
npm ci
npm run build
```

构建会生成三个目录。安装扩展时，想自己切换搜索引擎就选自用版，想沿用浏览器的搜索设置就选商店版。

| 版本 | 构建目录 | 搜索方式 |
| --- | --- | --- |
| 网页版 | `dist/` | 在搜索框里切换六个搜索引擎 |
| 自用版扩展 | `release/personal/` | 与网页版相同，支持快捷键切换 |
| 商店版扩展 | `release/store/` | 使用浏览器的默认搜索引擎 |

### 安装浏览器扩展

1. 在 Chrome 地址栏输入 `chrome://extensions/`，或在 Edge 输入 `edge://extensions/`。
2. 打开「开发者模式」，点击「加载已解压的扩展程序」，选择上表中的一个扩展目录。选中的目录里应当能直接看到 `manifest.json`。
3. 按 `Ctrl+T` 打开新标签页。如果浏览器询问是否保留更改，选择保留。

安装后请保留这个目录。扩展只接管新标签页。想在启动浏览器时也看到起始页，可以在浏览器的启动设置里选择「打开新标签页」。

### 部署网页

把 `dist/` 里的文件放到静态服务器上即可，无需后端或数据库。想先在本机试用，运行 `npm run preview`，打开终端显示的地址。

网页支持部署到子目录。若保留「设置 → 关于」里的扩展下载入口，还需确保域名根目录下的 `/plugin.zip` 指向构建生成的 `dist/plugin.zip`。

## 搜索与翻译

按 `/` 聚焦搜索框。输入关键词可以搜索，输入网址可以直接访问。要翻译整页，把网址粘贴到搜索框，点右侧的翻译图标，再选择目标语言。搜索结果、翻译和书签都会在新标签页打开。

网页版和自用版扩展支持用 `Alt+1` 到 `Alt+6` 切换搜索引擎，顺序是 Google、Bing、百度、DuckDuckGo、Yandex 和搜狗。例如，在 Google 搜过一次后，回到起始页按 `Alt+2`，再按回车，就能用 Bing 搜同一组关键词。

## 书签与外观

点书签栏末尾的「全部」可以添加书签、固定常用网站或调整顺序。首页默认显示六个书签，最多可放八个。

壁纸可以用本地图片、图片链接或 Bing 每日壁纸。如果照片太亮，看不清时间，可以在「设置 → 壁纸」里把文字改为深色。液态玻璃、毛玻璃和字体都可以在「设置 → 外观」里调整。界面支持简体中文、繁体中文、英语和日语。

## 离线使用与隐私

扩展内置默认壁纸、字体和图标。断网后仍能看时间、换本地壁纸和管理书签。书签、偏好设置和上传的图片保存在当前浏览器的 `localStorage` 中。网页版和扩展版各自保存数据，扩展也不会读取浏览器收藏夹。

简洁模式默认从[一言](https://developer.hitokoto.cn/sentence/)获取诗词，断网时显示缓存或内置诗句。壁纸模式不会请求一言。若希望扩展在打开新标签页时只加载本地资源，关闭「设置 → 外观 → 显示一言」，并选用内置或本地上传的壁纸。

搜索、翻译和远程壁纸需要联网。扩展内可在「设置 → 关于」查看[隐私说明](./public/privacy.html)。

## 本地开发

网页和扩展共用一套 Vue 3 + TypeScript 代码，由 Vite 构建。安装依赖后运行 `npm run dev` 启动开发服务器。

| 命令 | 用途 |
| --- | --- |
| `npm run typecheck` | 检查 TypeScript 和 Vue 组件类型 |
| `npm run build:web` | 只构建网页，若根目录已有 `plugin.zip` 则一并复制 |
| `npm run build:extension` | 构建并打包两种 Manifest V3 扩展 |
| `npm test` | 完整构建后，用本机 Chrome 运行网页回归测试 |
| `npm run test:extension` | 检查扩展包、离线启动、搜索行为和四种语言的清单 |

首次运行扩展测试前，先构建扩展，再执行 `npx playwright-core install chromium --no-shell` 安装测试浏览器。Edge 测试和商店提交步骤见[扩展发布指南](./PUBLISHING.md)。

修改默认设置可从 [useSettings.ts](./src/composables/useSettings.ts) 入手。搜索引擎定义在 [engines.ts](./src/lib/engines.ts)，玻璃材质和边缘折射分别由 [glass.css](./src/styles/glass.css) 和 [lens.ts](./src/lib/lens.ts) 实现。

## 许可

[SZY创新工作室](https://www.szystudio.cn) 开发，项目代码采用 [MIT 许可证](./LICENSE)。随项目分发的字体采用 SIL Open Font License 1.1，许可文件保存在[各字体目录](./public/fonts/)中。

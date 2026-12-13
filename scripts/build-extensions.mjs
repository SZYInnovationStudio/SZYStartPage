import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { build } from 'vite'
import { zipSync } from 'fflate'

const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'))
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
if (pkg.version !== manifest.version) throw new Error('请同步 package.json 和 extension/manifest.json 的版本号')

// 商店根据这两个清单引用及对应的 messages.json 识别语言，不会读取 Vue 的界面词典。
const locales = readdirSync('extension/_locales', { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name)
if (!locales.includes(manifest.default_locale)) throw new Error('找不到扩展默认语言资源')
const fields = [['name', 75], ['description', 132]]
const catalogs = new Map()
for (const locale of locales) {
  const file = `_locales/${locale}/messages.json`
  const contents = readFileSync(join('extension', file))
  const messages = JSON.parse(contents.toString('utf8'))
  for (const [field, limit] of fields) {
    const key = /^__MSG_(\w+)__$/.exec(manifest[field])?.[1]
    const value = messages[key]?.message
    if (!key || typeof value !== 'string' || !value.trim() || value.length > limit) {
      throw new Error(`${file} 无法提供有效的 ${field}，请检查清单引用、译文和长度`)
    }
  }
  catalogs.set(file, contents)
}

for (const mode of ['extension', 'store']) {
  const store = mode === 'store'
  const outDir = store ? 'release/store' : 'release/personal'
  const archive = store ? 'release/SZYStartPage-store.zip' : 'plugin.zip'
  await build({ mode, build: { outDir }, logLevel: 'warn' })
  cpSync('extension/icons', join(outDir, 'icons'), { recursive: true })
  cpSync('extension/_locales', join(outDir, '_locales'), { recursive: true })
  const metadata = store ? { ...manifest, permissions: ['search'] } : manifest
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(metadata, null, 2) + '\n')

  const files = {}
  for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(outDir, path).split(sep).join('/')
    if (name.endsWith('.zip')) throw new Error('扩展包不应包含其他 ZIP 文件')
    const data = readFileSync(path)
    // 已压缩的壁纸和字体无需重复压缩。
    files[name] = [data, { level: /\.(?:woff2|jpg|png)$/.test(name) ? 0 : 6 }]
  }
  for (const path of [manifest.chrome_url_overrides.newtab, ...Object.values(manifest.icons)]) {
    if (!files[path]) throw new Error('缺少扩展文件 ' + path)
  }
  for (const [path, contents] of catalogs) {
    if (!files[path]?.[0].equals(contents)) throw new Error('扩展缺少正确的语言文件 ' + path)
  }
  const html = files['index.html'][0].toString()
  if (/<script\b(?![^>]*\bsrc=)/i.test(html)) throw new Error('Manifest V3 不允许内联脚本')
  writeFileSync(archive, zipSync(files))
  console.log(outDir, '→', archive)
}

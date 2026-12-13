import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { unzipSync } from 'fflate'

const channel = process.env.EXT_BROWSER || 'chromium'
const url = channel === 'msedge' ? 'edge://newtab/' : 'chrome://newtab/'
const locales = ['en_US', 'zh_CN', 'zh_TW', 'ja']

async function openExtension(t, dir, locale) {
  const context = await chromium.launchPersistentContext('', {
    channel, headless: true, offline: true, locale,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir, '--lang=' + locale],
  })
  t.after(() => context.close())
  context.setDefaultTimeout(10000)
  return context
}

for (const variant of ['personal', 'store']) {
  const store = variant === 'store'
  const archive = store ? 'release/SZYStartPage-store.zip' : 'plugin.zip'
  const dir = resolve('release', variant)

  test(variant + ' ZIP 根目录、权限、本地原图和脚本完整', () => {
    const files = unzipSync(readFileSync(archive))
    const read = name => Buffer.from(files[name]).toString('utf8')
    const manifest = JSON.parse(read('manifest.json'))
    assert.equal(manifest.manifest_version, 3)
    assert.equal(manifest.version, JSON.parse(readFileSync('package.json', 'utf8')).version)
    assert.equal(manifest.default_locale, 'en_US')
    assert.equal(manifest.name, '__MSG_extensionName__')
    assert.equal(manifest.description, '__MSG_extensionDescription__')
    for (const locale of locales) {
      const messages = JSON.parse(read(`_locales/${locale}/messages.json`))
      assert.ok(messages.extensionName.message.trim(), locale)
      assert.ok(messages.extensionDescription.message.trim(), locale)
    }
    assert.deepEqual(manifest.chrome_url_overrides, { newtab: 'index.html' })
    assert.deepEqual(manifest.permissions ?? [], store ? ['search'] : [])
    assert.equal(manifest.host_permissions, undefined)
    assert.equal(manifest.chrome_settings_overrides, undefined)
    assert.equal(Object.keys(files).some(name => name.endsWith('.zip')), false)
    for (const icon of Object.values(manifest.icons)) assert.ok(files[icon]?.length)
    const background = Object.keys(files).find(path => path.includes('pexels-sargonsama-38440480'))
    assert.ok(readFileSync('pexels-sargonsama-38440480.jpg').equals(files[background]))
    assert.doesNotMatch(read('index.html'), /<script\b(?![^>]*\bsrc=)/i)
    for (const [name, data] of Object.entries(files)) {
      assert.ok(readFileSync(resolve(dir, name)).equals(data), name)
      if (!name.endsWith('.js')) continue
      assert.ok(!/szycdn\.szyd\.fun|\beval\(|new Function\(/.test(read(name)), name)
      if (store) assert.ok(!read(name).includes('www.google.com/search?q='), name)
    }
  })

  test(variant + ' 断网启动、切换模式、跨标签设置和搜索行为', async t => {
    const context = await openExtension(t, dir, 'zh-CN')
    const errors = []
    const page = context.pages()[0]
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (/content security policy/i.test(message.text())) errors.push(message.text())
    })
    await page.goto(url)
    await page.waitForSelector('.wallpaper__img.is-ready')
    assert.match(await page.evaluate(() => location.href), /^chrome-extension:\/\/[a-p]{32}\/index.html$/)
    assert.equal(await page.evaluate(() => navigator.onLine), false)
    assert.equal(await page.locator('.wallpaper__img').evaluate(img => img.naturalWidth), 4000)
    assert.ok(await page.locator('.quote').isVisible())
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.fonts.check('16px "Noto Serif SC"', '起始页')))
    const mode = page.locator('.topbar button').first()
    await mode.click()
    await page.locator('.quote').waitFor({ state: 'detached' })
    const next = await context.newPage()
    await next.goto(url)
    await next.waitForSelector('.clock--wallpaper')
    assert.equal(await next.locator('.quote').count(), 0)
    await next.close()
    // 只模拟一言响应，核对联网时壁纸模式同样不会发出请求。
    let requests = 0
    await context.route(/^https?:\/\//, route => {
      if (!route.request().url().startsWith('https://v1.hitokoto.cn/')) return route.abort()
      requests++
      return route.fulfill({
        json: { hitokoto: '明月松间照，清泉石上流。', from: '山居秋暝', uuid: 'example' },
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    })
    await context.setOffline(false)
    await page.goto(url)
    await page.waitForSelector('.clock--wallpaper')
    assert.equal(requests, 0)
    await mode.click()
    await page.locator('.quote a').waitFor()
    assert.equal(requests, 1)
    await context.setOffline(true)
    await page.goto(url)
    assert.match(await page.locator('.quote a').textContent(), /明月松间照/)
    assert.equal(requests, 1)
    await page.locator('.topbar button').last().click()
    await page.locator('#tab-about').click()
    assert.equal(await page.locator('[download]').count(), 0)
    assert.equal(await page.locator('.plugin-button').getAttribute('href'), './privacy.html')
    await page.keyboard.press('Escape')
    await page.locator('.dialog').waitFor({ state: 'detached' })
    if (store) {
      assert.equal(await page.locator('button.search__engine').count(), 0)
      assert.equal(await page.evaluate(() => typeof chrome.search?.query), 'function')
    } else {
      await page.keyboard.press('Alt+2')
      assert.match(await page.locator('.search__engine').getAttribute('aria-label'), /Bing/)
    }
    // 在断网的临时配置中验证真实搜索调用能创建独立标签页。
    await context.route(/^https?:\/\//, r => r.fulfill({ contentType: 'text/html', body: 'OK' }))
    const input = page.locator('.search__input')
    await input.fill('SZY offline test')
    const [result] = await Promise.all([context.waitForEvent('page'), input.press('Enter')])
    await result.waitForURL(/^https?:\/\//)
    assert.equal(await input.inputValue(), 'SZY offline test')
    assert.deepEqual(errors, [])
  })
}

for (const locale of locales) {
  test(`商店版 ${locale} 的浏览器清单和新标签页使用匹配的语言`, async t => {
    const context = await openExtension(t, resolve('release/store'), locale.replace('_', '-'))
    const page = context.pages()[0]
    await page.goto(url)
    await page.waitForSelector('.stage')
    const expected = JSON.parse(readFileSync(`extension/_locales/${locale}/messages.json`, 'utf8'))
    const metadata = await page.evaluate(() => {
      const { name, description } = chrome.runtime.getManifest()
      return { name, description, title: document.title }
    })
    assert.equal(metadata.name, expected.extensionName.message)
    assert.equal(metadata.description, expected.extensionDescription.message)
    assert.equal(metadata.title, metadata.name)
  })
}

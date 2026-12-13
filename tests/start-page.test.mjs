import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const preset = /\/assets\/pexels-sargonsama-38440480-[\w-]+\.jpg$/
const localImage = resolve('public/wallpapers/fallback.jpg')
let browser
let server
let base

before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' })
  server = await preview({ base: '/start/', preview: { host: '127.0.0.1', port: 0 } })
  base = 'http://127.0.0.1:' + server.httpServer.address().port + '/start/'
})

after(async () => {
  await browser?.close()
  server?.httpServer.close()
})

async function open(t, { initial = {}, route, file = false, ...options } = {}) {
  const page = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'reduce', ...options })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(6000)
  await page.addInitScript(data => {
    if (sessionStorage.initialized) return
    sessionStorage.initialized = '1'
    for (const [name, value] of Object.entries(data)) localStorage.setItem('szy:' + name, JSON.stringify(value))
  }, initial)
  await page.route('**/*', r => {
    const url = r.request().url()
    if (url.startsWith(base) || url.startsWith('file:')) return r.continue()
    return route ? route(r, url) : r.abort()
  })
  await page.goto(file ? pathToFileURL(resolve('dist/index.html')).href : base)
  await page.waitForSelector('.clock__time')
  await page.evaluate(() => document.fonts.ready)
  return page
}

const saved = (page, name) => page.evaluate(key => JSON.parse(localStorage.getItem('szy:' + key)), name)
const settings = page => page.locator('.topbar button').last().click()
const close = async page => {
  await page.keyboard.press('Escape')
  await page.locator('.dialog').waitFor({ state: 'detached' })
}

test('新用户默认值，模式切换与重复打开', async t => {
  const p = await open(t, { reducedMotion: 'no-preference' })
  assert.deepEqual(await p.locator('#app').evaluate(el => {
    const layer = getComputedStyle(el, '::after')
    return [layer.animationName, layer.pointerEvents, getComputedStyle(el).opacity]
  }), ['page-reveal', 'none', '1'])
  assert.equal(await p.locator('html').getAttribute('data-font'), 'noto-serif')
  assert.match(await p.locator('.wallpaper__img').getAttribute('src'), preset)
  assert.equal(await p.locator('.quote').evaluate(el => getComputedStyle(el).fontSize), '17px')
  assert.equal(await p.locator('html').evaluate(el => el.style.getPropertyValue('--soft-blur')), '3px')
  assert.ok(await p.locator('.clock__date').isVisible())
  assert.ok(await p.locator('.clock__sec').isVisible())
  assert.equal(await p.locator('.shortcut').count(), 7)
  const mode = p.locator('.topbar button').first()
  await p.locator('.search__input').fill('unfinished search')
  await mode.click()
  await p.locator('.search').waitFor({ state: 'hidden' })
  await mode.click()
  await p.locator('.search__input').waitFor()
  assert.equal(await p.locator('.search__input').inputValue(), 'unfinished search')
  await mode.click()
  await p.locator('.search').waitFor({ state: 'hidden' })
  await p.reload()
  await p.locator('.clock--wallpaper').waitFor()
  for (let i = 0; i < 5; i++) await mode.click()
  await p.locator('.search__input').waitFor()
  assert.equal(await p.locator('.clock__time').count(), 1)
  assert.equal(await p.locator('.search').count(), 1)
})

test('默认宋体切换宽窄数字时，主时钟和预览都保持原位', async t => {
  const p = await open(t)
  await settings(p)
  await p.locator('.preview-time').waitFor()
  const measure = async time => {
    await p.clock.setFixedTime(new Date('2026-01-02T' + time))
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await p.evaluate(() => document.fonts.ready)
    assert.equal(await p.locator('.clock__time').textContent(), time)
    return p.locator('.clock__hm, .clock__sec, .preview-time').evaluateAll(nodes => nodes.map(el => el.offsetWidth))
  }
  const narrow = await measure('11:11:11')
  assert.deepEqual(await measure('11:11:08'), narrow)
  assert.deepEqual(await measure('08:08:08'), narrow)
})

test('一言按需请求、缓存并在关闭后停止加载，获取失败时保留出处', async t => {
  let requests = 0
  let release
  const pending = new Promise(resolve => { release = resolve })
  const p = await open(t, { route: (r, url) => {
    if (!url.startsWith('https://v1.hitokoto.cn/')) return r.abort()
    requests++
    if (requests > 1) return r.abort()
    return pending.then(() => r.fulfill({
      json: { hitokoto: '明月松间照，清泉石上流。', from: '山居秋暝', uuid: 'example' },
      headers: { 'Access-Control-Allow-Origin': '*' },
    }))
  } })
  t.after(release)
  assert.match(await p.locator('figcaption').textContent(), /青玉案/)
  const position = await p.locator('.search__bar').boundingBox()
  release()
  await p.locator('.quote a').waitFor()
  await p.locator('.quote figure').nth(1).waitFor({ state: 'detached' })
  assert.equal((await p.locator('.search__bar').boundingBox()).y, position.y)
  assert.equal(await p.locator('#app').evaluate(el => getComputedStyle(el, '::after').animationName), 'none')
  assert.equal(await p.locator('.quote a').textContent(), '「 明月松间照，清泉石上流。 」')
  assert.equal(await p.locator('figcaption').textContent(), '—— 山居秋暝')
  assert.equal(await p.locator('.quote a').getAttribute('href'), 'https://hitokoto.cn/?uuid=example')
  await p.reload()
  await p.locator('.quote a').waitFor()
  assert.equal(requests, 1)
  await p.evaluate(() => localStorage.removeItem('szy:hitokoto'))
  await settings(p)
  await p.getByRole('switch', { name: '显示一言' }).click()
  await p.locator('.quote').waitFor({ state: 'detached' })
  await p.reload()
  assert.equal(requests, 1)
  assert.equal(await p.locator('.quote').count(), 0)
  await settings(p)
  await p.getByRole('switch', { name: '显示一言' }).click()
  await p.locator('.quote').waitFor()
  assert.equal(requests, 2)
  assert.match(await p.locator('figcaption').textContent(), /青玉案/)
})

test('关于展示双语站名、外链与下载入口，未发布时不下载 HTML', async t => {
  const p = await open(t)
  await settings(p)
  await p.locator('#tab-about').click()
  const text = await p.locator('.dialog__body').innerText()
  for (const name of ['SZY起始页', 'SZY Start Page', 'SZY创新工作室']) assert.ok(text.includes(name))
  assert.deepEqual(await p.locator('.about-link').evaluateAll(links => links.map(el => el.getAttribute('href'))),
    ['https://www.szystudio.cn', 'https://github.com/SZYInnovationStudio/SZYStartPage'])
  const button = p.locator('#panel-about [download]')
  assert.equal(await button.getAttribute('href'), '/plugin.zip')
  await p.route('**/plugin.zip', r => r.fulfill({ body: '<html></html>', contentType: 'text/html' }))
  await button.click()
  await p.locator('#panel-about [role=status]').waitFor()
  await p.route('**/plugin.zip', r => r.fulfill({ path: resolve('dist/plugin.zip'), contentType: 'application/zip' }))
  const [file] = await Promise.all([p.waitForEvent('download'), button.click()])
  assert.equal(file.suggestedFilename(), 'plugin.zip')
  assert.equal(await file.failure(), null)
  assert.ok(readFileSync(await file.path()).equals(readFileSync('plugin.zip')))
  await file.delete()
})

test('保留现有偏好并容错异常存档', async t => {
  const p = await open(t, { initial: {
    settings: { theme: 'light', simpleBackdrop: 'solid', showDate: false, showSeconds: false, material: 'frosted' },
    font: 'inter', lang: 'bad_locale', bookmarks: {}, wallpaper: null,
  } })
  assert.equal(await p.locator('html').getAttribute('data-font'), 'inter')
  assert.equal(await p.locator('html').getAttribute('data-refract'), 'off')
  assert.equal(await p.locator('.wallpaper, .clock__sec, .clock__date').count(), 0)
  assert.equal(await p.locator('.shortcut').count(), 7)
})

test('六个搜索引擎的图标都能本地解码，切换后按钮和存档保持一致', async t => {
  const p = await open(t)
  const button = p.locator('.search__engine')
  const icon = button.locator('img')
  await button.click()
  const icons = await p.locator('.menu--engine img').evaluateAll(images =>
    Promise.all(images.map(async image => {
      await image.decode()
      return image.src
    })),
  )
  assert.equal(new Set(icons).size, 6)
  assert.ok(icons.every(src => src.startsWith(base) || src.startsWith('data:image/')))
  assert.equal(await icon.evaluate(el => el.src), icons[0])
  await p.locator('.menu--engine [role=option]').nth(2).click()
  assert.equal((await saved(p, 'settings')).engine, 'baidu')
  assert.equal(await icon.evaluate(el => el.src), icons[2])
  await p.reload()
  assert.equal(await icon.evaluate(el => el.src), icons[2])
  assert.match(await button.getAttribute('aria-label'), /百度/)
})

test('桌面自动聚焦保持静默，点击、键入和快捷键显示焦点，退出保留搜索词', async t => {
  const p = await open(t)
  const input = p.locator('.search__input')
  const active = p.locator('.search__pill.is-editing')
  assert.ok(await input.evaluate(el => el === document.activeElement))
  assert.equal(await active.count(), 0)
  await input.click()
  await active.waitFor()
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.search__pill'), '::after').opacity === '1')
  assert.equal(await active.evaluate(el => getComputedStyle(el).transform), 'none')
  await p.locator('.clock__time').click()
  assert.equal(await active.count(), 0)
  await p.keyboard.press('/')
  await active.waitFor()
  await p.keyboard.type('example')
  await p.keyboard.press('Escape')
  assert.equal(await active.count(), 0)
  assert.equal(await input.inputValue(), 'example')
  await p.keyboard.press('Control+k')
  await active.waitFor()
  await p.reload()
  await p.keyboard.type('abc')
  await active.waitFor()
  assert.equal(await input.inputValue(), 'abc')
})

test('Alt + 数字按菜单顺序切换并保留输入，设置面板内不抢占快捷键', async t => {
  const p = await open(t, { initial: { settings: { engine: 'bing' } } })
  const input = p.locator('.search__input')
  await input.fill('未完成的搜索')
  await p.locator('.search__engine').click()
  const keys = await p.locator('.menu--engine kbd').allTextContents()
  assert.deepEqual(keys, ['Alt+1', 'Alt+2', 'Alt+3', 'Alt+4', 'Alt+5', 'Alt+6'])
  for (const [index, id] of ['google', 'bing', 'baidu', 'duckduckgo', 'yandex', 'sogou'].entries()) {
    await p.keyboard.press(keys[index])
    assert.equal((await saved(p, 'settings')).engine, id)
    assert.equal(await input.inputValue(), '未完成的搜索')
    assert.ok(await input.evaluate(el => el === document.activeElement))
  }
  await settings(p)
  await p.keyboard.press('Alt+2')
  assert.equal((await saved(p, 'settings')).engine, 'sogou')
  await close(p)
  await p.keyboard.press('Alt+2')
  await p.reload()
  assert.match(await p.locator('.search__engine').getAttribute('aria-label'), /Bing/)
})

test('搜索、直达、翻译和两处书签在独立标签页打开，原页和输入保留', async t => {
  const p = await open(t)
  // 在新标签页导航前拦截请求，不把测试输入发往外站。
  await p.context().route(/^https:\/\//, route => route.fulfill({ contentType: 'text/html', body: 'OK' }))
  const input = p.locator('.search__input')
  async function destination(action) {
    const [popup] = await Promise.all([p.context().waitForEvent('page', { timeout: 6000 }), action()])
    await popup.waitForURL(/^https:\/\//, { waitUntil: 'domcontentloaded', timeout: 6000 })
    const url = new URL(popup.url())
    assert.ok(await popup.evaluate(() => !window.opener))
    await popup.close()
    assert.equal(p.url(), base)
    return url
  }
  await input.fill('深林 晨光')
  await p.keyboard.press('Alt+2')
  const search = await destination(() => input.press('Enter'))
  assert.equal(search.hostname, 'www.bing.com')
  assert.equal(search.searchParams.get('q'), '深林 晨光')
  assert.equal(await input.inputValue(), '深林 晨光')
  await input.fill('example.org/path')
  assert.equal((await destination(() => p.locator('.hint').click())).href, 'https://example.org/path')
  await p.locator('.search__translate').click()
  const translate = await destination(() => p.locator('.menu--translate [data-menu-item]').first().click())
  assert.equal(translate.searchParams.get('u'), 'https://example.org/path', translate.href)
  const pinned = p.locator('a.shortcut').first()
  assert.equal((await destination(() => pinned.click())).href, await pinned.evaluate(el => el.href))
  await p.locator('.chip--all').click()
  const bookmark = p.locator('.bm__link').first()
  assert.equal((await destination(() => bookmark.click())).href, await bookmark.evaluate(el => el.href))
})

test('从壁纸返回搜索时，玻璃与书签标题分别淡入，外层始终不透明', async t => {
  const p = await open(t, { initial: { settings: { mode: 'wallpaper' } }, reducedMotion: 'no-preference' })
  assert.equal(await p.locator('.quote').count(), 0)
  await p.mouse.move(64, 64)
  assert.equal(await p.locator('.quote').count(), 0)
  await p.evaluate(() => {
    window.fadeTargets = new Set()
    document.querySelector('.stage').addEventListener('transitionrun', event => {
      if (event.propertyName !== 'opacity' || event.pseudoElement) return
      window.fadeTargets.add(event.target)
    })
  })
  await p.locator('.topbar button').first().click()
  await p.locator('.search__input').waitFor()
  await p.locator('.home-enter-active').first().waitFor({ state: 'detached' })
  const faded = selector => p.locator(selector).evaluateAll(nodes => nodes.filter(el => window.fadeTargets.has(el)).length)
  assert.equal(await faded('.search, .bookmarks'), 0)
  assert.equal(await faded('.search__pill'), 1)
  assert.equal(await faded('.shortcut__lens'), 7)
  assert.equal(await faded('.shortcut__title'), 7)
  assert.equal(await p.locator('.search__pill.is-editing').count(), 0)
  assert.ok(await p.locator('.quote').isVisible())
})

test('搜索、直达、翻译和弹窗键盘焦点', async t => {
  const p = await open(t)
  const input = p.locator('.search__input')
  await input.fill('README.md')
  assert.equal(await p.locator('.hint').count(), 0)
  await input.fill('example.com/test?q=1')
  await p.locator('.hint__url').waitFor()
  await p.evaluate(() => { window.open = url => { window.translated = url } })
  await p.locator('.search__translate').click()
  await p.locator('.menu--translate [data-menu-item]').first().click()
  const translated = new URL(await p.evaluate(() => window.translated))
  assert.equal(translated.searchParams.get('u'), 'https://example.com/test?q=1')
  await settings(p)
  await p.waitForFunction(() => document.activeElement.closest('[role=dialog]'))
  for (const key of ['Control+k', '/', 'Shift+Tab', 'Tab']) {
    await p.keyboard.press(key)
    assert.ok(await p.evaluate(() => !!document.activeElement.closest('[role=dialog]')))
  }
  await close(p)
  assert.ok(await p.evaluate(() => !document.getElementById('app').inert))
  await p.keyboard.press('Control+k')
  assert.ok(await input.evaluate(el => el === document.activeElement))
})

test('弹窗独立模糊，设置切换书签时复用遮罩，点外部关闭后归还焦点', async t => {
  const p = await open(t, { reducedMotion: 'no-preference' })
  await settings(p)
  const scrim = p.locator('.dialog__scrim')
  const original = await scrim.elementHandle()
  const panel = p.locator('.dialog__panel')
  assert.ok(await panel.evaluate(el =>
    el.parentElement === document.body && getComputedStyle(el).backdropFilter.includes('blur('),
  ))
  await p.locator('#tab-bookmarks').click()
  await p.locator('.manage-button').click()
  await p.locator('.bm__toolbar').waitFor()
  assert.equal(await scrim.count(), 1)
  assert.ok(await original.evaluate(el => el.isConnected))
  await p.waitForFunction(() => document.activeElement.closest('[role=dialog]')?.querySelector('.bm__toolbar'))
  await scrim.click({ position: { x: 10, y: 10 } })
  await scrim.waitFor({ state: 'detached' })
  await panel.waitFor({ state: 'detached' })
  assert.equal(await p.locator('.is-scroll-locked, #app[inert]').count(), 0)
  assert.ok(await p.locator('.topbar button').last().evaluate(el => document.activeElement === el))
})

test('书签可补全协议，窄屏操作与删除撤销', async t => {
  const p = await open(t, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })
  await p.locator('.chip--all').click()
  await p.locator('.bm__toolbar button').click()
  await p.locator('.bm__add input').first().fill('Example')
  await p.locator('.bm__add input').last().fill('example.org')
  await p.locator('.bm__add button').click()
  const row = p.locator('.bm__row').filter({ hasText: 'Example' })
  await row.waitFor()
  assert.equal((await saved(p, 'bookmarks')).at(-1).url, 'https://example.org/')
  await row.locator('.bm__more').click()
  await row.locator('.bm__actions button').last().click()
  assert.equal((await saved(p, 'bookmarks')).length, 6)
  await p.locator('.bm__undo button').click()
  assert.equal((await saved(p, 'bookmarks')).at(-1).title, 'Example')
})

test('自定义壁纸优先于旧请求，失效链接和配额失败保留原图', async t => {
  let release
  const pending = new Promise(resolve => { release = resolve })
  const p = await open(t, {
    initial: { settings: { wallpaperSource: 'bing' } },
    route: async (r, url) => {
      if (!url.startsWith('https://cn.bing.com/')) return r.abort()
      await pending
      return r.fulfill({ json: { images: [{ url: base + 'wallpapers/fallback.jpg' }] }, headers: { 'Access-Control-Allow-Origin': '*' } })
    },
  })
  t.after(release)
  await settings(p)
  await p.locator('#tab-wallpaper').click()
  const source = p.locator('#panel-wallpaper select')
  await source.selectOption('url')
  const custom = base + 'wallpapers/fallback.jpg?custom'
  const apply = async url => {
    await p.locator('.wallpaper-form input').fill(url)
    await p.locator('.wallpaper-form button').click()
  }
  await apply(custom)
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('szy:wallpaper'))?.source === 'url')
  release()
  await apply('https://invalid.example/missing.jpg')
  await p.locator('.error-message').waitFor()
  await source.selectOption('upload')
  await p.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'szy:wallpaper') throw new DOMException('quota', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await p.locator('input[type=file]').setInputFiles(localImage)
  await p.locator('.error-message').filter({ hasText: '保存失败' }).waitFor()
  assert.equal((await saved(p, 'wallpaper')).url, custom)
  assert.equal((await saved(p, 'settings')).wallpaperSource, 'url')
  await p.reload()
  assert.equal(await p.locator('.wallpaper__img').getAttribute('src'), custom)
})

test('双击构建页断网时也能加载本地原图', async t => {
  const p = await open(t, { file: true })
  await p.locator('.wallpaper__img.is-ready').waitFor()
  assert.match(await p.locator('.wallpaper__img.is-ready').last().getAttribute('src'), preset)
  await p.locator('.search__engine img').evaluate(img => img.decode())
})

test('移动抽屉短滑回弹，下滑关闭，解除焦点锁', async t => {
  const p = await open(t, { viewport: { width: 390, height: 844 }, hasTouch: true })
  await settings(p)
  const header = p.locator('.dialog__head')
  await header.waitFor()
  for (const distance of [25, 135]) {
    const box = await header.boundingBox()
    const x = box.x + box.width / 2
    await p.mouse.move(x, box.y + 15)
    await p.mouse.down()
    await p.mouse.move(x, box.y + 15 + distance, { steps: 5 })
    await p.mouse.up()
    if (distance === 25) assert.ok(await header.isVisible())
  }
  await header.waitFor({ state: 'detached' })
  assert.equal(await p.locator('.is-scroll-locked').count(), 0)
})

test('壁纸虚化、明暗、材质、日期和秒数实时生效并持久化', async t => {
  const p = await open(t)
  await settings(p)
  await p.locator('#panel-appearance .seg').first().locator('button').nth(1).click()
  assert.equal(await p.locator('.dialog__panel').evaluate(el => getComputedStyle(el).colorScheme), 'light')
  assert.equal(await p.locator('html').getAttribute('data-tone'), 'dark')
  await p.locator('#panel-appearance .seg').last().locator('button').first().click()
  assert.equal(await p.locator('html').getAttribute('data-refract'), 'off')
  await p.locator('#tab-time').click()
  for (const toggle of await p.locator('#panel-time .switch').all()) await toggle.click()
  await p.locator('#tab-wallpaper').click()
  await p.locator('#panel-wallpaper .seg').first().locator('button').last().click()
  assert.equal(await p.locator('html').getAttribute('data-tone'), 'light')
  const range = p.locator('input[type=range]')
  await range.fill('0')
  await range.dispatchEvent('change')
  await close(p)
  await p.reload()
  assert.equal(await p.locator('html').getAttribute('data-material'), 'frosted')
  assert.equal(await p.locator('.clock__date, .clock__sec').count(), 0)
  assert.equal((await saved(p, 'settings')).simpleBackdropBlur, 0)
})

test('中英日和繁中，竖屏、横屏、宽屏及小屏菜单', async t => {
  const p = await open(t, { hasTouch: true, isMobile: true })
  assert.equal(await p.locator('.search__input:focus').count(), 0)
  await p.locator('.search__input').tap()
  await p.locator('.search__pill.is-editing').waitFor()
  await p.locator('.clock__time').tap()
  assert.equal(await p.locator('.search__pill.is-editing').count(), 0)
  for (const [width, height, lang] of [[320, 568, 'en'], [390, 844, 'zh-CN'], [844, 390, 'ja'], [1920, 1080, 'zh-TW']]) {
    await p.setViewportSize({ width, height })
    const bounds = await p.evaluate(() => ['.stage', '.quote', '.footer'].map(selector => {
      const { top, bottom } = document.querySelector(selector).getBoundingClientRect()
      return { top, bottom }
    }))
    assert.ok(bounds[0].bottom <= bounds[1].top && bounds[1].bottom <= bounds[2].top, JSON.stringify(bounds))
    await settings(p)
    await p.locator('#tab-appearance').click()
    await p.locator('#panel-appearance select').first().selectOption(lang)
    await p.evaluate(() => document.fonts.ready)
    for (const id of ['appearance', 'wallpaper', 'time', 'bookmarks', 'about']) {
      await p.locator('#tab-' + id).click()
      const overflow = await p.locator('.dialog__body').evaluate(el => el.scrollWidth - el.clientWidth)
      assert.ok(overflow <= 1, [lang, width, id, overflow].join(' '))
    }
    await close(p)
    await p.locator('.search__engine').click()
    await p.locator('.menu').waitFor()
    const rect = await p.locator('.menu').boundingBox()
    assert.ok(rect.y >= 0 && rect.y + rect.height <= height + 1, JSON.stringify(rect))
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), lang)
    const rows = await p.locator('.bookmarks li').evaluateAll(items => new Set(items.map(x => x.offsetTop)).size)
    assert.ok(rows <= 2)
    await p.keyboard.press('Escape')
    const search = await p.locator('.search__pill').boundingBox()
    assert.ok(search.width <= 616 && search.height <= 60)
    // 380px 及以下收起提交按钮，使用软键盘的搜索键。
    const controls = p.locator('.shortcut, .search__pill button:visible')
    assert.ok(await controls.evaluateAll(items => items.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)), lang)
  }
})

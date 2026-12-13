/**
 * 首帧之前把已保存的外观状态写到 <html> 上，避免刷新时出现「先浅色再变深色」的闪动。
 * 逻辑与 src/composables/useSettings.ts / useWallpaper.ts 保持一致。
 */
;(function () {
  try {
    var s = JSON.parse(localStorage.getItem('szy:settings') || '{}') || {}
    var w = JSON.parse(localStorage.getItem('szy:wallpaper') || '{}') || {}
    var mode = s.mode === 'wallpaper' ? 'wallpaper' : 'simple'
    var theme =
      s.theme === 'light' || s.theme === 'dark'
        ? s.theme
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
    var backdrop = mode === 'wallpaper' || s.simpleBackdrop !== 'solid' ? 'wallpaper' : 'solid'
    var tone = theme
    if (backdrop === 'wallpaper') {
      tone =
        s.wallpaperTone === 'light' || s.wallpaperTone === 'dark'
          ? s.wallpaperTone
          : w.tone === 'light'
            ? 'light'
            : 'dark'
    }
    var d = document.documentElement
    d.dataset.mode = mode
    d.dataset.theme = theme
    d.dataset.backdrop = backdrop
    d.dataset.tone = tone
    d.dataset.material = s.material === 'frosted' ? 'frosted' : 'liquid'
    d.dataset.font = localStorage.getItem('szy:font') ? JSON.parse(localStorage.getItem('szy:font')) : 'noto-serif'
    d.dataset.lang = localStorage.getItem('szy:lang') ? JSON.parse(localStorage.getItem('szy:lang')) : 'zh-CN'
    if (location.protocol !== 'file:' && d.dataset.font === 'noto-serif') {
      var font = document.createElement('link')
      font.rel = 'preload'
      font.as = 'font'
      font.crossOrigin = 'anonymous'
      font.href = './fonts/noto-serif-sc/noto-serif-sc-latin-wght-normal.woff2'
      document.head.appendChild(font)
    }
    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', tone === 'dark' ? '#101113' : '#f4f5f6')
  } catch (e) {
    /* 读取失败时使用默认样式即可 */
  }
})()

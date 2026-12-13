// 官方接口返回裸 JSON，不能作为 JSONP 脚本执行。先尝试 CORS，再使用用户允许的镜像。
const BING_ENDPOINT = 'https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1'
const BING_HOST = 'https://www.bing.com'

export type BingVia = 'cors' | 'mirror'

export interface BingResult {
  url: string
  title: string
  copyright: string
  via: BingVia
}

interface BingImage {
  url: string
  title: string
  copyright: string
}

function absolute(url: string): string {
  if (url.startsWith('http')) return url.replace(/^https?:\/\/bing\.com\//i, `${BING_HOST}/`)
  return BING_HOST + url
}

/** 兼容官方 `{ images: [{ url }] }` 与常见镜像 `{ data: { cover } }` 两种结构 */
function pickImage(data: unknown): BingImage | null {
  if (!data || typeof data !== 'object') return null
  const root = data as Record<string, unknown>

  const images = root.images
  if (Array.isArray(images) && images.length > 0) {
    const first = images[0] as Record<string, unknown>
    if (typeof first.url === 'string' && first.url) {
      return {
        url: absolute(first.url),
        title: typeof first.title === 'string' ? first.title : '',
        copyright: typeof first.copyright === 'string' ? first.copyright : '',
      }
    }
  }

  const payload = (root.data ?? root) as Record<string, unknown>
  for (const key of ['cover', 'url', 'imgurl', 'image', 'pic']) {
    const value = payload[key]
    if (typeof value === 'string' && /^https?:\/\//.test(value)) {
      return {
        url: absolute(value),
        title: typeof payload.title === 'string' ? payload.title : '',
        copyright: typeof payload.copyright === 'string' ? payload.copyright : '',
      }
    }
  }

  return null
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timer = window.setTimeout(abort, 6000)
  signal.addEventListener('abort', abort, { once: true })
  try {
    const response = await fetch(url, { mode: 'cors', signal: controller.signal })
    if (!response.ok) throw new Error(`http-${response.status}`)
    return await response.json()
  } finally {
    signal.removeEventListener('abort', abort)
    window.clearTimeout(timer)
  }
}

export async function fetchBingWallpaper(mirror: string, signal: AbortSignal): Promise<BingResult> {
  const urls = [BING_ENDPOINT]
  const target = mirror.trim().replace('{url}', encodeURIComponent(BING_ENDPOINT))
  if (/^https?:\/\//i.test(target)) urls.push(target)
  for (const url of urls) {
    if (signal.aborted) break
    try {
      const image = pickImage(await fetchJson(url, signal))
      if (image) return { ...image, via: url === BING_ENDPOINT ? 'cors' : 'mirror' }
    } catch {
      // 尝试下一个地址。所有路径失败后，页面保留上一张可用图片。
    }
  }
  throw new Error('bing-unavailable')
}

/**
 * 智能输入判断：区分「网址」与「普通文本」。
 * 规则刻意保守——只有显式协议、localhost/IP、或带已知顶级域的域名才当作网址，
 * 像 README.md、node.js、3.14 这类输入仍然走搜索。
 */

export type ParsedInput =
  | { type: 'empty' }
  | { type: 'text' }
  | { type: 'url'; url: string; display: string }

/**
 * 常见顶级域。刻意不收录与文件扩展名高度重合的域（md / sh / py / js / ts / go / rs …），
 * 否则「README.md」会被误判成网址。
 */
const TLDS = new Set(
  (
    [
      // 通用
      'com', 'net', 'org', 'io', 'co', 'me', 'app', 'dev', 'ai', 'info', 'biz', 'xyz', 'top', 'site',
      'online', 'store', 'tech', 'space', 'cloud', 'live', 'blog', 'wiki', 'news', 'shop', 'club', 'work',
      'team', 'tools', 'design', 'art', 'studio', 'video', 'music', 'game', 'games', 'tv', 'fm', 'cc', 'gg',
      'to', 'so', 'one', 'link', 'page', 'wiki', 'gov', 'edu', 'ac', 'mil', 'int', 'name', 'pro', 'mobi',
      'asia', 'tel', 'travel', 'jobs', 'cat', 'coop', 'museum', 'aero', 'post',
      // 国家和地区
      'cn', 'hk', 'tw', 'mo', 'jp', 'kr', 'sg', 'my', 'id', 'th', 'vn', 'ph', 'in', 'au', 'nz', 'uk', 'de',
      'fr', 'it', 'es', 'pt', 'nl', 'be', 'ch', 'at', 'se', 'no', 'fi', 'dk', 'pl', 'cz', 'gr', 'hu', 'ro',
      'bg', 'hr', 'sk', 'si', 'ee', 'lv', 'lt', 'ie', 'is', 'lu', 'ru', 'ua', 'tr', 'il', 'ae', 'sa', 'za',
      'eg', 'ng', 'ke', 'ma', 'br', 'ar', 'cl', 'mx', 'pe', 've', 'uy', 'ca', 'us', 'im', 'je', 'al', 'ba',
      'mk', 'by', 'kz', 'uz', 'mn', 'pk', 'bd', 'lk', 'np', 'mm', 'kh', 'la', 'bn', 'tl',
    ] as const
  ).map((tld) => tld.toLowerCase()),
)

const PROTOCOL_RE = /^https?:\/\//i
const LOCAL_RE = /^localhost(:\d+)?([/?#].*)?$/i
const IP_RE = /^\d{1,3}(\.\d{1,3}){3}(:\d+)?([/?#].*)?$/
const DOMAIN_RE = /^([a-z0-9-]+\.)+([a-z]{2,24})(:\d+)?([/?#].*)?$/i

function toUrl(candidate: string): ParsedInput | null {
  try {
    const url = new URL(candidate)
    if (!url.hostname) return null
    const path = url.pathname === '/' ? '' : url.pathname
    return { type: 'url', url: url.href, display: `${url.host}${path}${url.search}${url.hash}` }
  } catch {
    return null
  }
}

export function parseInput(raw: string): ParsedInput {
  const value = raw.trim()
  if (!value) return { type: 'empty' }
  // 含空格一律当作搜索词
  if (/\s/.test(value)) return { type: 'text' }

  if (PROTOCOL_RE.test(value)) return toUrl(value) ?? { type: 'text' }
  if (LOCAL_RE.test(value) || IP_RE.test(value)) return toUrl(`http://${value}`) ?? { type: 'text' }

  const match = value.match(DOMAIN_RE)
  if (match && TLDS.has(match[2].toLowerCase())) return toUrl(`https://${value}`) ?? { type: 'text' }

  return { type: 'text' }
}

/** 书签、壁纸链接等用户输入的地址补全协议 */
export function normalizeUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  if (/[\s\\]/.test(value) || (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) && !PROTOCOL_RE.test(value))) return null
  const candidate = PROTOCOL_RE.test(value)
    ? value
    : (LOCAL_RE.test(value) || IP_RE.test(value) ? 'http://' : 'https://') + value
  try {
    const url = new URL(candidate)
    if (url.username || url.password || url.hostname.startsWith('.') || url.hostname.includes('..')) return null
    if (!url.hostname || !url.hostname.includes('.')) {
      // 允许 localhost
      if (!/^localhost$/i.test(url.hostname)) return null
    }
    return url.href
  } catch {
    return null
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

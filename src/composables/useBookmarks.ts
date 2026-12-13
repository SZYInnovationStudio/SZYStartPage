import { computed } from 'vue'
import { useStoredRef } from './useStorage'
import { normalizeUrl } from '../lib/input'
import type { Bookmark } from '../types'

const DEFAULT_BOOKMARKS: Bookmark[] = [
  { id: 'b_github', title: 'GitHub', url: 'https://github.com', pinned: true },
  { id: 'b_zhihu', title: '知乎', url: 'https://www.zhihu.com', pinned: true },
  { id: 'b_bilibili', title: '哔哩哔哩', url: 'https://www.bilibili.com', pinned: true },
  { id: 'b_juejin', title: '掘金', url: 'https://juejin.cn', pinned: true },
  { id: 'b_weibo', title: '微博', url: 'https://weibo.com', pinned: true },
  { id: 'b_google', title: 'Google', url: 'https://www.google.com', pinned: true },
]

const bookmarks = useStoredRef<Bookmark[]>(
  'bookmarks',
  DEFAULT_BOOKMARKS.map((bookmark) => ({ ...bookmark })),
  (items) => {
    if (!Array.isArray(items)) return DEFAULT_BOOKMARKS.map(item => ({ ...item }))
    const ids = new Set<string>()
    return items.flatMap(item => {
      if (typeof item?.title !== 'string' || typeof item.url !== 'string') return []
      const url = normalizeUrl(item.url)
      if (!url) return []
      const id = typeof item.id === 'string' && item.id && !ids.has(item.id) ? item.id : createId()
      ids.add(id)
      const icon = typeof item.icon === 'string' && /^https?:\/\//i.test(item.icon) ? item.icon : undefined
      return [{ id, title: item.title.trim() || new URL(url).hostname, url, pinned: item.pinned === true, icon }]
    })
  },
)

/** 固定书签按数组顺序排列，顺序即用户排序 */
const pinned = computed(() => bookmarks.value.filter((bookmark) => bookmark.pinned))

function createId(): string {
  return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export type AddBookmarkResult = 'ok' | 'name-required' | 'url-invalid'

function add(title: string, rawUrl: string): AddBookmarkResult {
  const name = title.trim()
  if (!name) return 'name-required'
  const url = normalizeUrl(rawUrl)
  if (!url) return 'url-invalid'

  bookmarks.value = [
    ...bookmarks.value,
    { id: createId(), title: name.slice(0, 40), url, pinned: true },
  ]
  return 'ok'
}

function remove(id: string) {
  const index = bookmarks.value.findIndex(item => item.id === id)
  if (index < 0) return
  const [item] = bookmarks.value.splice(index, 1)
  return { index, item }
}

function restore({ index, item }: { index: number; item: Bookmark }) {
  if (bookmarks.value.some(entry => entry.id === item.id)) return
  bookmarks.value.splice(index, 0, item)
}

function togglePin(id: string) {
  const target = bookmarks.value.find((bookmark) => bookmark.id === id)
  if (target) target.pinned = !target.pinned
}

function move(id: string, delta: number) {
  const list = bookmarks.value
  const from = list.findIndex((bookmark) => bookmark.id === id)
  const to = from + delta
  if (from < 0 || to < 0 || to >= list.length) return

  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  bookmarks.value = next
}

export function useBookmarks() {
  return { bookmarks, pinned, add, remove, restore, togglePin, move }
}

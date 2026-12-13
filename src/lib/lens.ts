import { shallowReactive, type ObjectDirective } from 'vue'
import { refractSupported } from '../composables/useSettings'

// 同尺寸的玻璃共享一张位移图。仅在外形变化时生成，不跟随鼠标或时钟重绘。
interface Lens {
  id: string
  map: string
  users: number
}
export const lenses = shallowReactive(new Map<string, Lens>())
const attached = new WeakMap<HTMLElement, Lens>()

function displacement(width: number, height: number, radius: number) {
  const canvas = document.createElement('canvas')
  // 小尺寸圆弧做双倍采样，长胶囊至少保留每个 CSS 像素的细节。
  const scale = Math.min(2, 960 / width, 192 / height)
  const w = canvas.width = Math.ceil(width * scale)
  const h = canvas.height = Math.ceil(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const pixels = ctx.createImageData(w, h)
  const edge = Math.min(13, radius * 0.56)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // 到圆角矩形边缘的法线。中心区域没有位移，边缘向内采样出一圈弯曲的背景。
      const dx = ((x + 0.5) / w - 0.5) * width
      const dy = ((y + 0.5) / h - 0.5) * height
      const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) - width / 2 + radius)
      const ny = Math.sign(dy) * Math.max(0, Math.abs(dy) - height / 2 + radius)
      const distance = Math.sqrt(nx * nx + ny * ny)
      const t = Math.min(1, Math.max(0, (radius - distance) / edge))
      // 两端斜率为零，避免折射带与表面之间形成生硬的亮线。
      const offset = 92 * (1 - t) ** 2 * (1 + 2 * t) / Math.max(1, distance)
      const i = (y * w + x) * 4
      pixels.data[i] = 128 - nx * offset
      pixels.data[i + 1] = 128 - ny * offset
      pixels.data[i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}

function release(el: HTMLElement) {
  const old = attached.get(el)
  if (old && --old.users === 0) lenses.delete(old.id)
  attached.delete(el)
  el.style.removeProperty('--lens')
}

const observer = refractSupported && new ResizeObserver(entries => {
  for (const entry of entries) {
    const el = entry.target as HTMLElement
    const w = el.offsetWidth
    const h = el.offsetHeight
    if (!w || !h || !el.isConnected) continue
    const corner = getComputedStyle(el).borderTopLeftRadius
    const r = Math.min(w / 2, h / 2, corner.endsWith('%') ? h / 2 : parseFloat(corner))
    const id = `lens-${w}-${h}-${Math.round(r)}`
    if (attached.get(el)?.id === id) continue
    release(el)
    let lens = lenses.get(id)
    if (!lens) {
      const map = displacement(w, h, r)
      if (!map) continue
      lens = { id, map, users: 0 }
      lenses.set(id, lens)
    }
    lens.users++
    attached.set(el, lens)
    el.style.setProperty('--lens', `url(#${id})`)
  }
})

const hover = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)')
function highlight(event: PointerEvent) {
  if (!hover.matches || event.pointerType !== 'mouse' || document.documentElement.dataset.material !== 'liquid') return
  const el = event.currentTarget as HTMLElement
  const bounds = el.getBoundingClientRect()
  el.style.setProperty('--glint-x', `${Math.round(event.clientX - bounds.left)}px`)
  el.style.setProperty('--glint-y', `${Math.round(event.clientY - bounds.top)}px`)
}

function clearHighlight(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement
  el.style.removeProperty('--glint-x')
  el.style.removeProperty('--glint-y')
}

export const vLens: ObjectDirective<HTMLElement> = {
  mounted(el) {
    el.addEventListener('pointermove', highlight)
    el.addEventListener('pointerleave', clearHighlight)
    if (observer) observer.observe(el, { box: 'border-box' })
  },
  beforeUnmount(el) {
    el.removeEventListener('pointermove', highlight)
    el.removeEventListener('pointerleave', clearHighlight)
    if (observer) observer.unobserve(el)
    release(el)
  },
}

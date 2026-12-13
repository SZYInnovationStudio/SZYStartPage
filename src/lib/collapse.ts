import type { TransitionProps } from 'vue'

const DURATION = 280
const KEYS = ['height', 'padding-top', 'padding-bottom', 'margin-top', 'margin-bottom'] as const
type Key = (typeof KEYS)[number]

const ZERO: Record<Key, number> = {
  height: 0,
  'padding-top': 0,
  'padding-bottom': 0,
  'margin-top': 0,
  'margin-bottom': 0,
}

const ENTER = `height ${DURATION}ms var(--ease-spring), padding ${DURATION}ms var(--ease-spring), margin ${DURATION}ms var(--ease-spring), opacity ${DURATION}ms var(--ease-spring)`
const LEAVE = `height ${DURATION}ms var(--ease-in-out), padding ${DURATION}ms var(--ease-in-out), margin ${DURATION}ms var(--ease-in-out), opacity ${DURATION}ms var(--ease-in-out)`

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const measured = new WeakMap<HTMLElement, Record<Key, number>>()

function measure(el: HTMLElement): Record<Key, number> {
  const style = getComputedStyle(el)
  return {
    height: el.offsetHeight,
    'padding-top': parseFloat(style.getPropertyValue('padding-top')) || 0,
    'padding-bottom': parseFloat(style.getPropertyValue('padding-bottom')) || 0,
    'margin-top': parseFloat(style.getPropertyValue('margin-top')) || 0,
    'margin-bottom': parseFloat(style.getPropertyValue('margin-bottom')) || 0,
  }
}

function apply(el: HTMLElement, values: Record<Key, number>) {
  for (const key of KEYS) el.style.setProperty(key, `${values[key]}px`)
}

function clear(el: HTMLElement) {
  measured.delete(el)
  for (const key of KEYS) el.style.removeProperty(key)
  el.style.removeProperty('min-height')
  el.style.removeProperty('overflow')
  el.style.removeProperty('opacity')
  el.style.removeProperty('transition')
}

export const collapse: TransitionProps = {
  get duration() { return motion.matches ? 0 : DURATION },
  onEnter(el) {
    if (motion.matches) return
    const e = el as HTMLElement
    const target = measure(e)
    e.style.setProperty('overflow', 'hidden')
    e.style.setProperty('min-height', '0')
    e.style.setProperty('opacity', '0')
    apply(e, ZERO)
    e.style.setProperty('transition', ENTER)
    void e.offsetHeight
    apply(e, target)
    e.style.setProperty('opacity', '1')
  },
  onAfterEnter(el) {
    clear(el as HTMLElement)
  },
  onEnterCancelled(el) {
    clear(el as HTMLElement)
  },
  onBeforeLeave(el) {
    if (motion.matches) return
    const e = el as HTMLElement
    const values = measure(e)
    measured.set(e, values)
    e.style.setProperty('overflow', 'hidden')
    e.style.setProperty('min-height', '0')
    apply(e, values)
  },
  onLeave(el) {
    const e = el as HTMLElement
    if (!measured.has(e)) return
    e.style.setProperty('transition', LEAVE)
    void e.offsetHeight
    apply(e, ZERO)
    e.style.setProperty('opacity', '0')
  },
  onAfterLeave(el) {
    clear(el as HTMLElement)
  },
  onLeaveCancelled(el) {
    clear(el as HTMLElement)
  },
}

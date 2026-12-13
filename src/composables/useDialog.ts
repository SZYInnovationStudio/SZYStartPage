import { nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'

/**
 * 弹窗通用能力：背景滚动锁定、Esc 关闭、Tab 焦点环绕、关闭后归还焦点。
 * 引用计数是为了允许「设置 → 书签」这类弹窗叠放的场景。
 */
let lockCount = 0

function lockScroll() {
  if (lockCount++ === 0) {
    document.documentElement.classList.add('is-scroll-locked')
    document.getElementById('app')?.setAttribute('inert', '')
  }
}

function unlockScroll() {
  if (lockCount > 0 && --lockCount === 0) {
    document.documentElement.classList.remove('is-scroll-locked')
    document.getElementById('app')?.removeAttribute('inert')
  }
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function useDialog(open: Ref<boolean>, onClose: () => void) {
  const panel = ref<HTMLElement | null>(null)
  let restore: HTMLElement | null = null

  watch(open, (value) => {
    if (value) {
      restore = document.activeElement instanceof HTMLElement ? document.activeElement : null
      lockScroll()
      nextTick(() => {
        // 聚焦面板本身而不是第一个输入框：移动端不会因此弹出键盘
        const target = panel.value?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.value
        target?.focus({ preventScroll: true })
      })
    } else {
      unlockScroll()
      restore?.focus({ preventScroll: true })
      restore = null
    }
  })

  onBeforeUnmount(() => {
    if (open.value) unlockScroll()
  })

  function onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) return
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }

    if (event.key !== 'Tab' || !panel.value) return

    const nodes = Array.from(panel.value.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (node) => node.tabIndex >= 0 && node.offsetParent !== null,
    )
    if (!nodes.length) return

    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    const active = document.activeElement

    if (event.shiftKey && (active === panel.value || active === first || !panel.value.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || !panel.value.contains(active))) {
      event.preventDefault()
      first.focus()
    }
  }

  return { panel, onKeydown }
}

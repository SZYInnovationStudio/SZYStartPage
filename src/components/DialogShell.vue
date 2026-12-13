<script setup lang="ts">
import { computed, watch } from 'vue'
import Icon from '../icons/Icon.vue'
import { useDialog } from '../composables/useDialog'
import { useIsMobile } from '../composables/useMedia'
import { useI18n } from '../i18n'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ 'update:open': [boolean] }>()

const { t } = useI18n()
const isMobile = useIsMobile()

const open = computed(() => props.open)
const { panel, onKeydown } = useDialog(open, () => emit('update:open', false))

let drag: { id: number; start: number } | null = null

function beginDrag(event: PointerEvent) {
  if (!isMobile.value || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return
  const header = event.currentTarget as HTMLElement
  header.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, start: event.clientY }
  panel.value?.classList.add('is-dragging')
}

function moveDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const distance = Math.max(0, event.clientY - drag.start)
  panel.value?.style.setProperty('--drag', `${distance}px`)
}

function resetDrag() {
  drag = null
  panel.value?.classList.remove('is-dragging')
  panel.value?.style.removeProperty('--drag')
}

function endDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const threshold = Math.min(96, (panel.value?.offsetHeight ?? 400) * 0.25)
  if (event.clientY - drag.start > threshold) emit('update:open', false)
  resetDrag()
}

watch([open, isMobile], resetDrag)
</script>

<template>
  <!-- Teleport 到 body：弹窗不在 .app 里，背景层的 touch-action: none 不会影响抽屉内部滚动 -->
  <Teleport to="body">
    <Transition name="dialog-fade">
      <section
        v-if="open"
        ref="panel"
        class="dialog dialog__panel glass glass--panel glass--float"
        :class="{ 'dialog--sheet': isMobile }"
        @keydown="onKeydown"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
      >
        <header
          class="dialog__head"
          @pointerdown="beginDrag"
          @pointermove="moveDrag"
          @pointerup="endDrag"
          @pointercancel="resetDrag"
          @lostpointercapture="resetDrag"
        >
          <h2 class="dialog__title">{{ title }}</h2>
          <button
            data-autofocus
            type="button"
            class="icon-btn"
            :aria-label="t('settings.close')"
            :title="t('settings.close')"
            @click="emit('update:open', false)"
          >
            <Icon name="x" />
          </button>
        </header>

        <div class="dialog__body">
          <slot />
        </div>
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dialog__panel {
  position: fixed;
  inset: 0;
  z-index: 100;
  margin: auto;
  display: flex;
  flex-direction: column;
  width: min(560px, calc(100% - 2 * var(--space-5)));
  height: fit-content;
  max-height: min(80dvh, 720px);
  border-radius: var(--radius-panel);
  outline: none;
  overflow: hidden;
}

.dialog__head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 12px 14px 8px 24px;
}

.dialog__title {
  font-size: 1.125rem;
  font-weight: 600;
}

.dialog__body {
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  padding: 4px 24px 24px;
}

/* 移动端：底部抽屉 */
@media (max-width: 720px) {
  .dialog__panel {
    top: auto;
    margin: 0;
    width: 100%;
    max-height: 85dvh;
    border-radius: var(--radius-panel) var(--radius-panel) 0 0;
  }

  .dialog__panel::after {
    content: '';
    position: absolute;
    width: 36px;
    height: 4px;
    border-radius: 10px;
    background-color: var(--ink-3);
    opacity: 0.35;
    top: 7px;
    left: calc(50% - 18px);
  }

  .dialog__panel.is-dragging {
    transition: none;
    transform: translateY(var(--drag, 0));
  }
  .dialog__panel:not(.dialog-fade-leave-active, .dialog-fade-enter-active, .is-dragging) {
    transition: transform var(--dur-base) var(--ease-spring);
  }

  .dialog__head {
    touch-action: none;
    user-select: none;
    padding: 12px 10px 4px 20px;
  }

  .dialog__body {
    padding: 4px 20px calc(20px + env(safe-area-inset-bottom, 0px));
  }
}
</style>

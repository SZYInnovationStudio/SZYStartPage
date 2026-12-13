<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Icon from '../icons/Icon.vue'
import { useI18n } from '../i18n'
import { useMenuNavigation } from '../composables/useMenuNav'
import { ENGINES } from '../lib/engines'
import type { EngineId } from '../types'

const props = defineProps<{ active: EngineId }>()
const emit = defineEmits<{ select: [EngineId]; close: [] }>()

const { t } = useI18n()
const list = ref<HTMLElement | null>(null)
const { onKeydown, focusCurrent } = useMenuNavigation(list, () => emit('close'))

onMounted(focusCurrent)
</script>

<template>
  <div
    ref="list"
    class="menu menu--engine glass glass--panel glass--float glass--refract"
    role="listbox"
    :aria-label="t('search.engine')"
    @keydown="onKeydown"
  >
    <button
      v-for="(engine, index) in ENGINES"
      :key="engine.id"
      type="button"
      class="menu__item"
      role="option"
      data-menu-item
      :aria-selected="engine.id === props.active"
      :aria-keyshortcuts="'Alt+' + (index + 1)"
      @click="emit('select', engine.id)"
    >
      <img class="engine-icon" :src="engine.icon" width="20" height="20" alt="" draggable="false" />
      <span class="menu__label">{{ engine.name }}</span>
      <Icon v-if="engine.id === props.active" name="check" :size="16" class="menu__check" />
      <kbd>Alt+{{ index + 1 }}</kbd>
    </button>
  </div>
</template>

<style scoped>
.menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  transform-origin: top left;
  width: max-content;
  min-width: 208px;
  max-width: min(280px, calc(100vw - 2 * var(--gutter)));
  /* 高度由搜索框按下方可用空间给出（--menu-max），保证不溢出视口 */
  max-height: var(--menu-max, 380px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border-radius: var(--radius-panel);
}

.menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: var(--hit);
  padding-inline: 10px;
  border-radius: var(--radius-pill);
  color: var(--ink);
  font-size: var(--fs-ui);
  text-align: left;
  transition: background-color var(--dur-fast) var(--ease-spring);
}

.menu__item:hover,
.menu__item:focus-visible {
  background-color: var(--field);
}

.menu__label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu__check {
  color: var(--ink-2);
}

kbd {
  color: var(--ink-3);
  font: 500 0.75rem/1 var(--font-system);
  font-variant-numeric: tabular-nums;
}

@media (pointer: fine) {
  .menu { min-width: min(238px, calc(100vw - 2 * var(--gutter))); }
}

@media (pointer: coarse) {
  kbd { display: none; }
}
</style>

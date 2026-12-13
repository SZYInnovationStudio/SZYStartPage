<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import DialogShell from './DialogShell.vue'
import BookmarkIcon from './BookmarkIcon.vue'
import Icon from '../icons/Icon.vue'
import { useBookmarks } from '../composables/useBookmarks'
import { useI18n } from '../i18n'
import { useSettings } from '../composables/useSettings'
import { hostOf } from '../lib/input'
import { collapse } from '../lib/collapse'
import type { Bookmark } from '../types'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [boolean] }>()

const { bookmarks, pinned, add, remove, restore, togglePin, move } = useBookmarks()
const { settings } = useSettings()
const { t } = useI18n()

const filter = ref('')
const showAdd = ref(false)
const draftTitle = ref('')
const draftUrl = ref('')
const error = ref('')
const actions = ref('')
const deleted = ref<ReturnType<typeof remove>>()
const undoButton = ref<HTMLButtonElement>()
const nameInput = ref<HTMLInputElement>()

function deleteBookmark(id: string) {
  actions.value = ''
  deleted.value = remove(id)
  nextTick(() => undoButton.value?.focus({ preventScroll: true }))
}

function undoDelete() {
  if (!deleted.value) return
  restore(deleted.value)
  deleted.value = undefined
}

watch(showAdd, (open) => {
  if (open) nextTick(() => nameInput.value?.focus())
})

const filtered = computed(() => {
  const keyword = filter.value.trim().toLowerCase()
  if (!keyword) return bookmarks.value
  return bookmarks.value.filter(
    (bookmark) =>
      bookmark.title.toLowerCase().includes(keyword) || bookmark.url.toLowerCase().includes(keyword),
  )
})

const limitHint = computed(() =>
  pinned.value.length > settings.value.pinnedCount
    ? t('bookmarks.limitHint', { n: pinned.value.length, m: settings.value.pinnedCount })
    : '',
)

let revealId: string | null = null

function submitAdd() {
  const result = add(draftTitle.value, draftUrl.value)
  if (result === 'name-required') {
    error.value = t('bookmarks.nameRequired')
    return
  }
  if (result === 'url-invalid') {
    error.value = t('bookmarks.urlInvalid')
    return
  }
  filter.value = ''
  revealId = bookmarks.value[bookmarks.value.length - 1]?.id ?? null
  error.value = ''
  draftTitle.value = ''
  draftUrl.value = ''
  showAdd.value = false
}

function onRowEntered(el: Element) {
  const row = el as HTMLElement
  if (row.dataset.id !== revealId) return
  revealId = null
  row.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function onMove(bookmark: Bookmark, delta: number) {
  move(bookmark.id, delta)
}

watch(filter, () => {
  actions.value = ''
})

watch(
  () => props.open,
  (open) => {
    if (!open) {
      filter.value = ''
      actions.value = ''
      deleted.value = undefined
      error.value = ''
      showAdd.value = false
      revealId = null
    }
  },
)
</script>

<template>
  <DialogShell :open="props.open" :title="t('bookmarks.all')" @update:open="emit('update:open', $event)">
    <div class="bm">
      <div v-if="deleted" class="bm__undo" role="status">
        <span>{{ t('bookmarks.removed', { name: deleted.item.title }) }}</span>
        <button ref="undoButton" type="button" class="btn btn--ghost" @click="undoDelete">
          {{ t('bookmarks.undo') }}
        </button>
      </div>
      <div class="bm__toolbar">
        <label class="field bm__search">
          <Icon name="search" :size="16" />
          <input v-model="filter" type="text" :placeholder="t('bookmarks.search')" :aria-label="t('bookmarks.search')" />
        </label>
        <button
          type="button"
          class="btn btn--ghost"
          :aria-expanded="showAdd"
          @click="showAdd = !showAdd"
        >
          <Icon name="plus" :size="16" />
          <span>{{ t('bookmarks.add') }}</span>
        </button>
      </div>

      <Transition v-bind="collapse">
        <form v-if="showAdd" class="bm__add" @submit.prevent="submitAdd">
          <input
            ref="nameInput"
            v-model="draftTitle"
            class="field__input"
            type="text"
            maxlength="40"
            :placeholder="t('bookmarks.name')"
            :aria-label="t('bookmarks.name')"
          />
          <input
            v-model="draftUrl"
            class="field__input"
            type="text"
            inputmode="url"
            autocomplete="off"
            :placeholder="t('bookmarks.url')"
            :aria-label="t('bookmarks.url')"
          />
          <button type="submit" class="btn btn--solid">{{ t('bookmarks.addShort') }}</button>
          <Transition name="fade">
            <p v-if="error" class="bm__error" role="alert">{{ error }}</p>
          </Transition>
        </form>
      </Transition>

      <TransitionGroup
        v-bind="collapse"
        name="bm"
        tag="ul"
        class="bm__list"
        @after-enter="onRowEntered"
      >
        <li
          v-for="bookmark in filtered"
          :key="bookmark.id"
          class="bm__row"
          :data-id="bookmark.id"
        >
          <a class="bm__link" :href="bookmark.url" :title="bookmark.url" target="_blank" rel="noopener noreferrer">
            <BookmarkIcon :title="bookmark.title" :url="bookmark.url" :icon="bookmark.icon" />
            <span class="bm__text">
              <span class="bm__title">{{ bookmark.title }}</span>
              <span class="bm__host">{{ hostOf(bookmark.url) }}</span>
            </span>
          </a>

          <button
            type="button"
            class="icon-btn bm__more"
            :aria-label="t('bookmarks.actions') + ' · ' + bookmark.title"
            :aria-expanded="actions === bookmark.id"
            @click="actions = actions === bookmark.id ? '' : bookmark.id"
          >
            <Icon name="more" />
          </button>
          <div class="bm__actions" :class="{ 'is-open': actions === bookmark.id }">
            <button
              type="button"
              class="icon-btn"
              :class="{ 'is-active': bookmark.pinned }"
              :aria-label="bookmark.pinned ? t('bookmarks.unpin') : t('bookmarks.pin')"
              :title="bookmark.pinned ? t('bookmarks.unpin') : t('bookmarks.pin')"
              :aria-pressed="bookmark.pinned"
              @click="togglePin(bookmark.id)"
            >
              <Icon :name="bookmark.pinned ? 'pinFilled' : 'pin'" :size="18" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="t('bookmarks.moveUp')"
              :title="t('bookmarks.moveUp')"
              :disabled="Boolean(filter) || bookmarks[0]?.id === bookmark.id"
              @click="onMove(bookmark, -1)"
            >
              <Icon name="chevronUp" :size="18" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="t('bookmarks.moveDown')"
              :title="t('bookmarks.moveDown')"
              :disabled="Boolean(filter) || bookmarks[bookmarks.length - 1]?.id === bookmark.id"
              @click="onMove(bookmark, 1)"
            >
              <Icon name="chevronDown" :size="18" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="t('bookmarks.delete')"
              :title="t('bookmarks.delete')"
              @click="deleteBookmark(bookmark.id)"
            >
              <Icon name="trash" :size="18" />
            </button>
          </div>
        </li>
      </TransitionGroup>

      <Transition name="fade">
        <p v-if="!filtered.length" class="bm__empty">
          {{ filter ? t('bookmarks.noMatch') : t('bookmarks.empty') }}
        </p>
      </Transition>

      <Transition name="fade">
        <p v-if="limitHint" class="bm__note">{{ limitHint }}</p>
      </Transition>
    </div>
  </DialogShell>
</template>

<style scoped>
.bm__undo {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  padding: 4px 6px 4px 14px;
  background: var(--page-bg);
  border-radius: var(--radius-panel);
  font-size: var(--fs-small);
  box-shadow: 0 2px 12px rgb(0 0 0 / 0.08);
}
.bm__undo span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.bm__more { display: none; }

.bm__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.bm__search {
  flex: 1;
  min-width: 0;
}

.bm__add {
  display: grid;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-panel);
  background-color: var(--field);
}

.field__input {
  min-height: var(--hit);
  padding-inline: 14px;
  border-radius: var(--radius-pill);
  background-color: var(--field-hover);
  font-size: max(16px, var(--fs-ui));
  color: var(--ink);
}

.bm__error {
  padding-inline: 6px;
  color: var(--ink-2);
  font-size: var(--fs-small);
}

.bm__list {
  display: grid;
  gap: 2px;
}

.bm__row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 56px;
  padding-inline: 6px 0;
  border-radius: 18px;
}

@media (hover: hover) {
  .bm__row:hover {
    background-color: var(--field);
  }
}

.bm__link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: var(--hit);
  padding-inline: 10px;
  border-radius: var(--radius-pill);
}

.bm__text {
  display: grid;
  min-width: 0;
  line-height: 1.35;
}

.bm__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}

.bm__host {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-3);
  font-size: var(--fs-small);
}

.bm__actions {
  display: flex;
  flex: none;
  align-items: center;
}

.bm__actions .is-active {
  color: var(--ink);
}

.bm__empty,
.bm__note {
  padding: var(--space-4) 6px 0;
  color: var(--ink-3);
  font-size: var(--fs-small);
}

@media (max-width: 720px) {
  .bm__add {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 540px) {
  .bm__more { display: grid; }
  .bm__row { flex-wrap: wrap; gap: 0; padding: 4px 0; }
  .bm__actions { display: none; }
  .bm__actions.is-open {
    display: flex;
    width: 100%;
    justify-content: space-around;
    background: var(--field);
    border-radius: var(--radius-pill);
    margin-block: 5px;
  }
  .bm__actions button { flex: 1; }
  .bm__search { padding-inline: 10px; }
  .bm__toolbar .btn { padding-inline: 12px; font-size: 14px; }
}
</style>

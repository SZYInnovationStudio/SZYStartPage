<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { initialQuote, loadQuote } from '../lib/hitokoto'

const initial = initialQuote()
const quote = ref(initial.quote)
const request = new AbortController()

onMounted(async () => {
  if (initial.fresh || !navigator.onLine) return
  const timeout = window.setTimeout(() => request.abort(), 6500)
  try {
    const updated = await loadQuote(request.signal)
    if (updated && !request.signal.aborted) quote.value = updated
  } finally {
    window.clearTimeout(timeout)
  }
})
onBeforeUnmount(() => request.abort())
</script>

<template>
  <div lang="zh-CN" class="quote">
    <Transition name="verse">
      <figure :key="quote.text">
        <blockquote>
          <a
            v-if="quote.uuid"
            :href="'https://hitokoto.cn/?uuid=' + encodeURIComponent(quote.uuid)"
            target="_blank"
            rel="noopener noreferrer"
          >「 {{ quote.text }} 」</a>
          <template v-else>「 {{ quote.text }} 」</template>
        </blockquote>
        <figcaption :title="quote.source">—— {{ quote.source }}</figcaption>
      </figure>
    </Transition>
  </div>
</template>

<style scoped>
.quote {
  display: grid;
  min-width: 0;
  max-width: min(92vw, 42rem);
  margin: 16px 12px clamp(18px, 5vh, 56px);
  color: var(--ink);
  text-align: center;
  text-wrap: balance;
  font-size: clamp(0.8125rem, 4.1vw, 1.0625rem);
  font-weight: 450;
  line-height: 1.55;
  letter-spacing: 0.035em;
}
html[data-backdrop='wallpaper'] .quote { text-shadow: var(--time-shadow-strong); }
/* 新旧诗句共享同一格，网络响应不改变下方留白。 */
figure { grid-area: 1 / 1; margin: 0; min-width: 0; }
.verse-leave-active { transition: opacity 150ms ease; pointer-events: none; }
.verse-enter-active { transition: opacity 320ms ease 125ms; }
.verse-leave-to, .verse-enter-from { opacity: 0; }
blockquote { margin: 0; overflow-wrap: anywhere; }
a { color: inherit; border-radius: 5px; }
a:hover, a:focus-visible { text-decoration: underline; text-underline-offset: 4px; }
figcaption {
  margin-top: 6px;
  color: var(--ink-2);
  font-size: 0.92em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-height: 680px) {
  .quote { margin-block: 8px; line-height: 1.4; }
  figcaption { margin-top: 3px; }
}
@media (orientation: landscape) and (max-height: 500px) {
  .quote { margin-block: 6px 2px; font-size: 0.8125rem; }
}
</style>

<script setup lang="ts">
import { lenses } from '../lib/lens'
</script>

<template>
  <svg class="liquid-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <filter
        v-for="[id, lens] in lenses" :id="id" :key="id"
        x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"
      >
        <feImage :href="lens.map" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="24" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
</template>

<style scoped>
.liquid-defs { position: absolute; pointer-events: none; }
</style>

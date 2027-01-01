<template>
  <div
    :class="[
      't-skeleton rounded-lg border border-zinc-200/40 dark:border-white/[0.05]',
      heightClass,
      widthClass,
      customClass
    ]"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  height?: string
  width?: string
  customClass?: string
}>(), {
  height: 'h-6',
  width: 'w-full',
  customClass: ''
})

const heightClass = computed(() => props.height)
const widthClass = computed(() => props.width)
</script>

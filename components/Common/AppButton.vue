<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'btn t-press',
      variantClass,
      sizeClass,
      block ? 'w-full' : '',
      loading ? 'is-loading cursor-wait' : '',
      customClass
    ]"
    @click="handleClick"
  >
    <!-- Loading Spinner -->
    <Loader2
      v-if="loading"
      class="animate-spin -ml-0.5 h-4 w-4 text-current shrink-0"
      aria-hidden="true"
    />

    <!-- Start Icon Slot -->
    <span v-if="$slots.startIcon && !loading" class="inline-flex shrink-0">
      <slot name="startIcon" />
    </span>

    <!-- Button Text / Content -->
    <span><slot /></span>

    <!-- End Icon Slot -->
    <span v-if="$slots.endIcon && !loading" class="inline-flex shrink-0">
      <slot name="endIcon" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Loader2 } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'subtle'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  block?: boolean
  customClass?: string
}>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  block: false,
  customClass: ''
})

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const handleClick = (event: MouseEvent) => {
  if (!props.disabled && !props.loading) {
    emit('click', event)
  }
}

const variantClass = computed(() => {
  switch (props.variant) {
    case 'secondary': return 'btn-secondary'
    case 'danger': return 'btn-danger'
    case 'success': return 'btn-success'
    case 'warning': return 'btn-warning'
    case 'subtle': return 'btn-subtle'
    case 'primary':
    default: return 'btn-primary'
  }
})

const sizeClass = computed(() => {
  switch (props.size) {
    case 'xs': return 'px-2 py-1 text-caption'
    case 'sm': return 'px-3 py-1.5 text-caption'
    case 'lg': return 'px-6 py-3 text-body font-semibold'
    case 'md':
    default: return 'px-4 py-2 text-body'
  }
})
</script>

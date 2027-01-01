<template>
  <div class="w-full space-y-2">
    <!-- Label & Optional Header Action -->
    <div v-if="label || $slots.labelAction" class="flex items-center justify-between gap-2">
      <label :for="inputId" class="block text-caption font-medium text-zinc-700 dark:text-zinc-300">
        {{ label }}
        <span v-if="required" class="text-red-500 ml-0.5">*</span>
      </label>
      <slot name="labelAction" />
    </div>

    <!-- Input Wrapper (transitions.dev: t-error-shake on validation error) -->
    <div
      :key="shakeKey"
      :class="[
        'relative flex items-center w-full rounded-xl border backdrop-blur-sm',
        'transition-[border-color,box-shadow,background-color] duration-150',
        'bg-white/70 dark:bg-zinc-950/60',
        error
          ? 't-error-shake border-red-500/80 focus-within:ring-2 focus-within:ring-red-500/20'
          : 'border-zinc-200/90 dark:border-white/[0.1] hover:border-zinc-300 dark:hover:border-white/[0.18] focus-within:border-zinc-900 dark:focus-within:border-white/50 focus-within:ring-2 focus-within:ring-zinc-900/10 dark:focus-within:ring-white/10',
        disabled ? 'opacity-50 cursor-not-allowed bg-zinc-100/70 dark:bg-zinc-900/70' : '',
        sizeWrapperClass
      ]"
    >
      <!-- Leading Icon / Slot -->
      <div v-if="$slots.leadingIcon || leadingIcon" class="pl-3 flex items-center pointer-events-none text-zinc-400">
        <slot name="leadingIcon">
          <span v-if="leadingIcon">{{ leadingIcon }}</span>
        </slot>
      </div>

      <!-- Native Input -->
      <input
        :id="inputId"
        :type="computedType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :min="min"
        :max="max"
        :step="step"
        :autocomplete="autocomplete"
        class="w-full bg-transparent px-3 text-body text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none disabled:cursor-not-allowed"
        @input="handleInput"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
      />

      <!-- Password Visibility Toggle (transitions.dev: t-icon-swap) -->
      <div v-if="type === 'password'" class="pr-2 flex items-center">
        <button
          type="button"
          :aria-label="isPasswordVisible ? 'Hide password' : 'Show password'"
          class="t-press t-press--icon p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          @click="togglePasswordVisibility"
        >
          <span class="t-icon-swap w-4 h-4" :data-state="isPasswordVisible ? 'b' : 'a'">
            <span class="t-icon" data-icon="a">
              <Eye class="w-4 h-4" aria-hidden="true" />
            </span>
            <span class="t-icon" data-icon="b">
              <EyeOff class="w-4 h-4" aria-hidden="true" />
            </span>
          </span>
        </button>
      </div>

      <!-- Trailing Icon / Slot -->
      <div v-else-if="$slots.trailingIcon" class="pr-3 flex items-center text-zinc-400">
        <slot name="trailingIcon" />
      </div>
    </div>

    <!-- Error or Helper Message -->
    <p v-if="error" class="text-caption text-red-600 dark:text-red-400 font-medium">
      {{ error }}
    </p>
    <p v-else-if="hint" class="text-caption text-zinc-500 dark:text-zinc-400">
      {{ hint }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  modelValue?: string | number
  label?: string
  type?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string
  hint?: string
  size?: 'sm' | 'md' | 'lg'
  leadingIcon?: string
  autocomplete?: string
  id?: string
  min?: number | string
  max?: number | string
  step?: number | string
}>(), {
  modelValue: '',
  label: '',
  type: 'text',
  placeholder: '',
  disabled: false,
  required: false,
  error: '',
  hint: '',
  size: 'md',
  autocomplete: 'off',
  id: '',
  min: undefined,
  max: undefined,
  step: undefined,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'focus', event: FocusEvent): void
  (e: 'blur', event: FocusEvent): void
}>()

const isPasswordVisible = ref(false)
const shakeKey = ref(0)
const inputId = computed(() => props.id || `input-${Math.random().toString(36).substring(2, 9)}`)

watch(
  () => props.error,
  (nextError, prevError) => {
    if (nextError && nextError !== prevError) {
      shakeKey.value += 1
    }
  }
)

const computedType = computed(() => {
  if (props.type === 'password') {
    return isPasswordVisible.value ? 'text' : 'password'
  }
  return props.type
})

const sizeWrapperClass = computed(() => {
  switch (props.size) {
    case 'sm': return 'h-8 text-caption'
    case 'lg': return 'h-12 text-body'
    case 'md':
    default: return 'h-10 text-body'
  }
})

const togglePasswordVisibility = () => {
  isPasswordVisible.value = !isPasswordVisible.value
}

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>

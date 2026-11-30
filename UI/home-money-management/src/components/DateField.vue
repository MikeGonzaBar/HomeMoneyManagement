<template>
  <v-menu v-model="open" :close-on-content-click="false" location="bottom start">
    <template v-slot:activator="{ props }">
      <v-text-field v-bind="props" :id="id" :model-value="formatCalendarDate(modelValue)" :label="label"
        :density="density" :variant="variant" :rounded="rounded" :hide-details="hideDetails"
        :error-messages="errorMessages" :clearable="clearable" readonly append-inner-icon="mdi-calendar"
        class="date-field-input"
        @click:clear="$emit('update:modelValue', '')" @blur="$emit('blur')"></v-text-field>
    </template>
    <!-- The library picker speaks Date objects while the app stores calendar
         dates, so convert on the way in and out or the day can shift by one. -->
    <v-date-picker :model-value="modelValue || null" color="primary" hide-header
      class="date-field-picker"
      @update:model-value="pick"></v-date-picker>
  </v-menu>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import { formatCalendarDate, parseCalendarDate, toLocalISO } from '@/services/calendarDate'

/** A date text field backed by Vuetify's picker, emitting YYYY-MM-DD. */
export default defineComponent({
  name: 'DateField',
  props: {
    modelValue: { type: String, default: '' },
    id: { type: String, default: undefined },
    label: { type: String, default: 'Date' },
    density: { type: String as PropType<'default' | 'comfortable' | 'compact'>, default: undefined },
    variant: {
      type: String as PropType<
        'outlined' | 'plain' | 'filled' | 'solo' | 'solo-filled' | 'solo-inverted' | 'underlined'
      >,
      default: undefined,
    },
    rounded: { type: [String, Number] as PropType<string | number>, default: undefined },
    hideDetails: { type: [Boolean, String] as PropType<boolean | 'auto'>, default: undefined },
    errorMessages: { type: [String, Array] as PropType<string | readonly string[]>, default: undefined },
    clearable: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'blur'],
  data() {
    return { open: false }
  },
  methods: {
    formatCalendarDate,
    // Typed `unknown`: the picker's declaration says string, the default date
    // adapter emits a Date. Accept both so swapping the adapter cannot break it.
    pick(value: unknown) {
      const date = value instanceof Date ? value : parseCalendarDate(value as string | null)
      if (!date) return
      this.$emit('update:modelValue', toLocalISO(date))
      this.open = false
    },
  },
})
</script>

<style scoped>
.date-field-input :deep(.v-field__append-inner),
.date-field-input :deep(.v-field__append-inner .v-icon) {
  cursor: pointer;
}
</style>

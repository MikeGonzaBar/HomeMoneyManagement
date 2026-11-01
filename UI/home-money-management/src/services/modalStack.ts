/**
 * Tracks which app dialogs are open so the page behind them can be made
 * `inert`. Vuetify's focus trap keeps Tab inside a dialog but leaves the rest
 * of the page in the accessibility tree, which is how two dialogs could be
 * stacked by activating a button behind the overlay.
 *
 * Overlays are teleported to `body > .v-overlay-container`, so marking the
 * page wrapper inert does not disable the dialog itself.
 */
import { computed, ref, type ComputedRef } from 'vue'

const openModals = ref<Record<string, number>>({})

export const modalCount: ComputedRef<number> = computed(() => Object.keys(openModals.value).length)

export function isAnyModalOpen(): boolean {
  return modalCount.value > 0
}

/**
 * Register an open dialog. The returned release function is idempotent, so a
 * close handler and an unmount hook can both call it safely.
 */
export function acquireModal(id: string): () => void {
  const next = { ...openModals.value }
  next[id] = (next[id] ?? 0) + 1
  openModals.value = next

  const env = (import.meta as any).env
  if (env?.DEV) {
    const others = Object.keys(openModals.value).filter((key) => key !== id)
    if (others.length > 0) {
      console.warn(`[modalStack] "${id}" opened while "${others.join('", "')}" was already open.`)
    }
  }

  let released = false
  return () => {
    if (released) return
    released = true
    const current = openModals.value[id] ?? 0
    const updated = { ...openModals.value }
    if (current <= 1) {
      delete updated[id]
    } else {
      updated[id] = current - 1
    }
    openModals.value = updated
  }
}

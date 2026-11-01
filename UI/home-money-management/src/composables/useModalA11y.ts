/**
 * Keeps the app-level modal counter in sync with a dialog's open flag.
 *
 * The app uses the Options API in most dialogs, so this takes a getter and is
 * called from `created()`; the returned stop function goes in `beforeUnmount`.
 */
import { watch, type WatchSource } from 'vue'
import { acquireModal } from '@/services/modalStack'

export function watchModalA11y(id: string, isOpen: WatchSource<boolean>): () => void {
  let release: (() => void) | null = null

  const stop = watch(
    isOpen,
    (open) => {
      if (open) {
        if (!release) release = acquireModal(id)
      } else if (release) {
        release()
        release = null
      }
    },
    { immediate: true },
  )

  return () => {
    stop()
    release?.()
    release = null
  }
}

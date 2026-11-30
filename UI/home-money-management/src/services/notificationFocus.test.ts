import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyNotificationFocusPolicy } from './notificationFocus.ts'

test('keeps focus in an open notification panel and restores the bell after overlapping callbacks', async () => {
  let activeElement = 'refresh'
  let panelOpen = true
  let restoreTrigger = false

  const focusRefresh = () => {
    activeElement = 'refresh'
  }
  const focusTrigger = () => {
    activeElement = 'bell'
  }
  const handleFocusChange = (nextElement: string) => {
    activeElement = nextElement
    applyNotificationFocusPolicy(
      panelOpen,
      restoreTrigger,
      activeElement === 'refresh',
      activeElement === 'bell',
      focusRefresh,
      focusTrigger,
    )
  }
  const schedule = (callback: () => void) =>
    new Promise<void>((resolve) => setTimeout(() => {
      callback()
      resolve()
    }, 0))
  const pendingRouteFocus = () => handleFocusChange('main')
  const refreshCompletion = () => handleFocusChange('main')

  await Promise.all([
    schedule(pendingRouteFocus),
    schedule(refreshCompletion),
  ])
  assert.equal(activeElement, 'refresh')

  panelOpen = false
  restoreTrigger = true
  await Promise.all([
    schedule(pendingRouteFocus),
    schedule(refreshCompletion),
  ])
  assert.equal(activeElement, 'bell')

  restoreTrigger = false
  handleFocusChange('main')
  assert.equal(activeElement, 'main')
})

export function applyNotificationFocusPolicy(
  panelOpen: boolean,
  restoreTrigger: boolean,
  activeElementInsidePanel: boolean,
  activeElementIsTrigger: boolean,
  focusRefresh?: () => void,
  focusTrigger?: () => void,
): void {
  if (panelOpen && !activeElementInsidePanel) {
    focusRefresh?.()
  } else if (!panelOpen && restoreTrigger && !activeElementIsTrigger) {
    focusTrigger?.()
  }
}

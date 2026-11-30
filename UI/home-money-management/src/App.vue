<template>
  <v-app>
    <!-- Everything behind an app dialog is inert: out of the accessibility
         tree and not clickable. Vuetify teleports overlays to body, so the
         dialog itself stays interactive. Bind '' / undefined rather than a
         boolean: `inert="false"` would still activate the attribute. -->
    <div class="app-shell" :inert="(modalCount > 0 ? '' : undefined) as any">
      <div class="app-route">
        <router-view />
      </div>
      <AppFooter />
    </div>
    <v-snackbar v-for="notification in notifications" :key="notification.id" :model-value="true"
      :color="notification.status === 'failed' ? 'error' : notification.status === 'completed' ? 'success' : 'info'"
      location="bottom right" timeout="-1" multi-line>
      {{ notification.message }}
      <template #actions>
        <v-btn v-if="notification.status === 'completed' && notification.reviewBatchId" variant="text" @click="openNotification(notification.id, notification.reviewBatchId)">Review now</v-btn>
        <v-btn v-else-if="notification.status === 'failed'" variant="text" @click="openNotification(notification.id)">View status</v-btn>
        <v-btn v-else variant="text" @click="openNotification(notification.id)">View status</v-btn>
        <v-btn icon="mdi-close" variant="text" @click="dismissStatementNotification(notification.id)" />
      </template>
    </v-snackbar>
  </v-app>
</template>

<script lang="ts" setup>
import { onMounted } from 'vue'
import AppFooter from '@/components/AppFooter.vue'
import { getStoredSession } from '@/services/session'
import { applyDocumentTheme } from '@/services/theme'
import router from '@/router'
import { dismissStatementNotification, notifications, resumeRecentStatementTracking, startStatementTracking } from '@/services/bankStatementTracking'
import { modalCount } from '@/services/modalStack'

onMounted(() => {
  applyDocumentTheme(getStoredSession()?.user.theme_preference ?? 'system')
  startStatementTracking()
  void resumeRecentStatementTracking()
})

function openNotification(notificationId: number, reviewBatchId?: number | null) {
  dismissStatementNotification(notificationId)
  if (reviewBatchId) {
    void router.push({ path: `/statements/${reviewBatchId}/review` })
    return
  }
  void router.push({ path: '/profile', query: { section: 'files' } })
}
</script>

<style>
/* Global Styles for Budget Buddy */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-route,
.app-route > * {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
}

.app-route #main-content {
  flex: 1 0 auto;
}

* {
  font-family: 'Inter', sans-serif;
}

:root {
  --bb-text-strong: #1f2937;
  --bb-text-muted: #6b7280;
  --bb-surface: #ffffff;
  --bb-surface-soft: #f9fafb;
  --bb-border-soft: #f3f4f6;
  --bb-border-strong: #94a3b8;
  --bb-field-bg: #ffffff;
  --bb-row-hover: #f9fafb;
  --bb-metric-limit: #111827;
  --bb-metric-spent: #be123c;
  --bb-metric-positive: #047857;
  --bb-metric-negative: #dc2626;
  --bb-metric-card-bg: #ffffff;
}

.app-dark {
  --bb-text-strong: #f8fafc;
  --bb-text-muted: #cbd5e1;
  --bb-surface: #111827;
  --bb-surface-soft: #172033;
  --bb-border-soft: #1f2937;
  --bb-border-strong: #334155;
  --bb-field-bg: #1f2937;
  --bb-row-hover: #1f2937;
  --bb-metric-limit: #f8fafc;
  --bb-metric-spent: #fda4af;
  --bb-metric-positive: #86efac;
  --bb-metric-negative: #fca5a5;
  --bb-metric-card-bg: linear-gradient(180deg, rgba(23, 32, 51, 0.96), rgba(17, 24, 39, 0.96));
}

.v-application {
  background: #f9fafb !important;
}

.app-dark .v-application,
.app-dark body {
  background: #0f172a !important;
  color: #e5e7eb;
}

.app-dark .bg-white,
.app-dark .bg-white\/95,
.app-dark .glass-card,
.app-dark .dashboard-panel,
.app-dark .dashboard-summary-card,
.app-dark .reports-card,
.app-dark .transactions-filter-panel,
.app-dark .transactions-total-card,
.app-dark .v-card {
  background-color: #111827 !important;
  border-color: #1f2937 !important;
  color: #f8fafc !important;
}

.app-dark .bg-gray-50 {
  background-color: #0f172a !important;
}

.app-dark .border-gray-100,
.app-dark .border-gray-200 {
  border-color: #1f2937 !important;
}

.app-dark .text-gray-900,
.app-dark .text-gray-800,
.app-dark .text-gray-700 {
  color: #f8fafc !important;
}

.app-dark .text-gray-600,
.app-dark .text-gray-500,
.app-dark .text-gray-400,
.app-dark .text-grey-darken-1,
.app-dark .text-grey-darken-2 {
  color: #cbd5e1 !important;
}

.app-dark .bb-input-shell,
.app-dark .bb-button-muted,
.app-dark .bb-button-secondary,
.app-dark .bb-icon-button,
.app-dark .bb-phone-nav-button,
.app-dark .bb-phone-nav-panel,
.app-dark .bb-phone-nav-link,
.app-dark .bb-page-button,
.app-dark .v-field {
  background: #1f2937 !important;
  border-color: #334155 !important;
  color: #f8fafc !important;
}

.app-dark .bb-input-control,
.app-dark .v-field__input,
.app-dark input {
  color: #f8fafc !important;
}

.app-dark .v-overlay-container .v-list,
.app-dark .table-header,
.app-dark thead tr,
.app-dark tbody tr:hover,
.app-dark .transactions-total-footer,
.app-dark footer {
  background: #111827 !important;
  border-color: #1f2937 !important;
}

.app-dark .v-application .budget-month-shell {
  background: #1f2937;
  border-color: #334155;
}

.app-dark .v-application .budget-month-input {
  color-scheme: dark;
}

.app-dark .v-application .budget-month-input::-webkit-calendar-picker-indicator {
  filter: invert(1);
  opacity: 0.75;
}

.app-dark .v-application .metric-card {
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
}

.app-dark .v-application .reports-stacked-chart {
  background: linear-gradient(180deg, rgba(23, 32, 51, 0.96), rgba(17, 24, 39, 0.96));
  border-color: #1f2937;
}

.app-dark .v-application .forecast-month {
  background: rgba(23, 32, 51, 0.72);
  border-color: #1f2937;
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.04), 0 8px 18px rgba(0, 0, 0, 0.12);
}

.app-dark .v-application .reports-stacked-chart::before {
  background-image: linear-gradient(to top, rgba(203, 213, 225, 0.08) 1px, transparent 1px);
}

.app-dark .v-application .reports-stacked-segment {
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.18), 0 1px 0 rgba(15, 23, 42, 0.2);
}

.app-dark .v-application .reports-legend-dot {
  box-shadow: 0 0 0 1px rgba(248, 250, 252, 0.16) !important;
}

.app-dark .v-application .due-panel {
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
}

.app-dark .v-application .due-panel .empty-state,
.app-dark .v-application .due-item {
  background: rgba(23, 32, 51, 0.72);
}

.app-dark .v-application .projection-refresh-button,
.app-dark .v-application .due-refresh-button {
  background: #172033 !important;
  border-color: rgba(134, 239, 172, 0.28) !important;
  color: #86efac !important;
}

.app-dark .v-application .alert-title,
.app-dark .v-application .alert-item-title {
  color: #f8fafc;
}

.app-dark .v-application .alert-subtitle,
.app-dark .v-application .alert-item-message,
.app-dark .v-application .alert-empty {
  color: #cbd5e1;
}

.app-dark .v-application .alert-item {
  background: #111827;
  border-color: #1f2937;
}

.app-dark .v-application .v-btn.due-refresh-button.v-btn--variant-outlined {
  background: #172033 !important;
  border-color: rgba(134, 239, 172, 0.28) !important;
  color: #86efac !important;
}

.app-dark .v-application .projection-refresh-button .v-icon,
.app-dark .v-application .projection-refresh-button .v-btn__content,
.app-dark .v-application .due-refresh-button .v-icon,
.app-dark .v-application .due-refresh-button .v-btn__content {
  color: inherit !important;
}

.app-dark .v-application .account-card {
  --account-accent-blue: #93c5fd;
  --account-accent-orange: #fdba74;
  --account-accent-green: #86efac;
  --account-amount-positive: #86efac;
  --account-amount-negative: #fca5a5;
  --account-amount-warning: #fdba74;
}

.app-dark .v-application .account-card.selected {
  border-color: #86efac !important;
  box-shadow: 0 8px 30px rgba(74, 222, 128, 0.18) !important;
}

.app-dark .v-application .account-balance-label--asset,
.app-dark .v-application .account-type-chip.text-blue {
  color: #93c5fd !important;
}

.app-dark .v-application .account-balance-label--credit,
.app-dark .v-application .account-type-chip.text-orange {
  color: #fdba74 !important;
}

.app-dark .v-application .account-balance-label--cash,
.app-dark .v-application .account-type-chip.text-green,
.app-dark .v-application .account-amount-positive {
  color: #86efac !important;
}

.app-dark .v-application .account-amount-negative {
  color: #fca5a5 !important;
}

.app-dark .v-application .account-amount-warning {
  color: #fdba74 !important;
}

.app-dark .v-application .account-type-chip {
  background: rgba(15, 23, 42, 0.28) !important;
  border-color: color-mix(in srgb, currentColor 34%, transparent);
}

.app-dark .v-application .account-type-chip.text-purple {
  color: #d8b4fe !important;
}

.app-dark .v-application .account-type-chip.text-amber,
.app-dark .v-application .account-type-chip.text-brown {
  color: #fde68a !important;
}

.app-dark .v-application .account-type-chip.text-teal {
  color: #5eead4 !important;
}

.app-dark .v-application .account-type-chip.text-grey {
  color: #cbd5e1 !important;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #4CAF50;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #2E7D32;
}

/* App surfaces */
.glass-card {
  background: #ffffff;
  border: 1px solid #f3f4f6;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

/* Modern shadows */
.shadow-soft {
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.shadow-medium {
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.shadow-strong {
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.10);
}

/* Smooth transitions */
.smooth-transition {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Hover effects */
.hover-lift:hover {
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

/* Budget Buddy specific styles */
.budget-gradient {
  background: linear-gradient(135deg, #2E7D32 0%, #4CAF50 50%, #8BC34A 100%);
}

.budget-text-gradient {
  background: none;
  color: var(--bb-text-strong, #1f2937);
  -webkit-background-clip: text;
  -webkit-text-fill-color: currentColor;
  background-clip: text;
}

/* Shared native controls */
.bb-button,
.bb-icon-button,
.bb-input-shell {
  transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, color 0.2s ease;
}

.bb-button {
  align-items: center;
  border: 1px solid transparent;
  border-radius: 0.75rem;
  cursor: pointer;
  display: inline-flex;
  font-size: 0.875rem;
  font-weight: 700;
  gap: 0.5rem;
  height: 2.75rem;
  justify-content: center;
  letter-spacing: 0;
  padding: 0 1rem;
  white-space: nowrap;
}

.bb-button-primary {
  background: #2E7D32;
  color: #ffffff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.bb-button-primary:hover {
  background: #276b2b;
}

.bb-button-secondary {
  background: #ffffff;
  border-color: rgba(76, 175, 80, 0.35);
  color: #2E7D32;
}

.bb-button-secondary:hover {
  background: #f0fdf4;
  border-color: #4CAF50;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.bb-button-muted {
  background: #ffffff;
  border-color: #e5e7eb;
  color: #374151;
}

.bb-button-muted:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}

.bb-icon-button {
  align-items: center;
  background: #ffffff;
  border: 1px solid transparent;
  border-radius: 9999px;
  color: #4b5563;
  cursor: pointer;
  display: inline-flex;
  height: 2.5rem;
  justify-content: center;
  width: 2.5rem;
}

.bb-icon-button:hover {
  background: #f9fafb;
  border-color: #f3f4f6;
  color: #111827;
}

.bb-phone-nav {
  display: none;
}

@media (max-width: 1279px) {
  .bb-phone-nav {
    display: block;
  }
}

.bb-phone-nav {
  position: relative;
}

.bb-phone-nav > summary {
  list-style: none;
}

.bb-phone-nav > summary::-webkit-details-marker {
  display: none;
}

.bb-phone-nav-button {
  align-items: center;
  background: #ffffff;
  border: 1px solid #f3f4f6;
  border-radius: 9999px;
  color: #4b5563;
  cursor: pointer;
  display: inline-flex;
  height: 2.5rem;
  justify-content: center;
  width: 2.5rem;
}

.bb-phone-nav-button:hover {
  background: #f9fafb;
  color: #111827;
}

.bb-phone-nav-panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 0.875rem;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
  display: none;
  gap: 0.25rem;
  min-width: 11rem;
  padding: 0.5rem;
  position: absolute;
  right: 0;
  top: calc(100% + 0.625rem);
  z-index: 80;
}

.bb-phone-nav[open] .bb-phone-nav-panel {
  display: grid;
}

.bb-phone-nav-link {
  background: transparent;
  border: 0;
  border-radius: 0.625rem;
  color: #4b5563;
  cursor: pointer;
  display: block;
  font-size: 0.9rem;
  font-weight: 700;
  padding: 0.65rem 0.75rem;
  text-align: left;
  text-decoration: none;
  width: 100%;
}

.bb-phone-nav-link:hover,
.bb-phone-nav-link.router-link-exact-active {
  background: #f0fdf4;
  color: #2e7d32;
}

.bb-input-shell {
  align-items: center;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  display: flex;
  min-height: 2.75rem;
  overflow: hidden;
}

.bb-input-shell:focus-within {
  border-color: #4CAF50;
  box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12);
}

.bb-input-control {
  background: transparent;
  border: 0;
  color: #111827;
  flex: 1 1 auto;
  font-size: 0.875rem;
  min-width: 0;
  outline: 0;
  padding: 0 1rem 0 0.5rem;
}

.bb-input-control::placeholder {
  color: #9ca3af;
}

.bb-input-control.with-leading-icon {
  padding-left: 2rem;
}

.bb-page-button {
  align-items: center;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  color: #374151;
  display: inline-flex;
  font-size: 0.875rem;
  font-weight: 700;
  height: 2.25rem;
  justify-content: center;
  min-width: 2.25rem;
  padding: 0 0.625rem;
}

.bb-page-button:hover {
  background: #f9fafb;
  border-color: rgba(76, 175, 80, 0.35);
  color: #2E7D32;
}

.bb-page-button.active {
  background: #2E7D32;
  border-color: #2E7D32;
  color: #ffffff;
}

.bb-button:focus-visible,
.bb-icon-button:focus-visible,
.bb-page-button:focus-visible {
  outline: 3px solid rgba(76, 175, 80, 0.28);
  outline-offset: 2px;
}

/* Vuetify controls, aligned to the native controls above */
.v-application .v-btn {
  border-radius: 0.75rem !important;
  box-shadow: none !important;
  font-weight: 700 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
}

.v-application .v-card {
  border: 1px solid #f3f4f6;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05) !important;
}

.v-application .v-btn:not(.v-btn--icon) {
  min-height: 44px;
  padding-inline: 1rem;
}

.v-application .v-btn--variant-outlined:not(.text-error):not(.text-red):not([class*="text-red"]) {
  background: #ffffff;
  border-color: rgba(76, 175, 80, 0.35) !important;
  color: #2E7D32;
}

.v-application .v-btn--variant-outlined:not(.text-error):not(.text-red):not([class*="text-red"]):hover {
  background: #f0fdf4;
  border-color: #4CAF50 !important;
}

/* Every outlined button, not just the dashboard refresh buttons. */
.app-dark .v-application .v-btn--variant-outlined:not(.text-error):not(.text-red):not([class*="text-red"]) {
  background: #172033 !important;
  border-color: rgba(134, 239, 172, 0.28) !important;
  color: #86efac !important;
}

.app-dark .v-application .v-btn--variant-outlined:not(.text-error):not(.text-red):not([class*="text-red"]):hover {
  background: #1f2937 !important;
  border-color: rgba(134, 239, 172, 0.44) !important;
}

.v-application .v-btn--variant-outlined.text-error,
.v-application .v-btn--variant-outlined.text-red,
.v-application .v-btn--variant-outlined[class*="text-red"] {
  background: #ffffff;
  border-color: #fecaca !important;
}

.app-dark .v-application .v-btn--variant-outlined.text-error,
.app-dark .v-application .v-btn--variant-outlined.text-red,
.app-dark .v-application .v-btn--variant-outlined[class*="text-red"] {
  background: #172033 !important;
  border-color: rgba(248, 113, 113, 0.32) !important;
  color: #fca5a5 !important;
}

.v-application .v-btn--variant-flat.v-btn--color-primary {
  background: #2e7d32 !important;
  color: #ffffff !important;
  min-height: 44px;
}

.app-dark .v-application .v-btn--variant-flat.v-btn--color-primary {
  background: #2e7d32 !important;
  color: #ffffff !important;
}

.v-application .v-btn--variant-flat.v-btn--color-primary:disabled {
  background: #d1d5db !important;
  color: #6b7280 !important;
}

.app-dark .v-application .v-btn--variant-flat.v-btn--color-primary:disabled {
  background: #374151 !important;
  color: #94a3b8 !important;
}

.v-application .v-btn--variant-text {
  color: #374151;
}

/* Text buttons without an explicit colour (Refresh, Back, Cancel…) need
   light ink on dark surfaces. Buttons with a colour keep Vuetify's
   !important colour utility. */
.app-dark .v-application .v-btn--variant-text {
  color: #cbd5e1;
}

/* Auth-card toggle button ("Register"/"Sign In"): .text-primary is
   !important and keeps the light-theme green (#2e7d32), which fails
   contrast on the dark card. Scoped to the login/register card only so
   text buttons on colored snackbars are unaffected. */
.app-dark .login-register-container .v-btn--variant-text {
  color: #86efac !important;
}

.v-application .v-field,
.v-overlay-container .v-dialog .v-field {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem !important;
  transform: none !important;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.v-application .v-field:hover,
.v-overlay-container .v-dialog .v-field:hover {
  border-color: #d1d5db;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06) !important;
  transform: none !important;
}

.v-application .v-field--focused,
.v-overlay-container .v-dialog .v-field--focused {
  border-color: #4CAF50;
  box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12) !important;
  transform: none !important;
}

.v-application .v-field__outline,
.v-overlay-container .v-dialog .v-field__outline {
  display: none;
}

.v-application .v-field--focused .v-field__outline {
  display: none;
}

.v-application .v-field--error .v-field__outline {
  display: none;
}

.v-application .v-field--error,
.v-overlay-container .v-dialog .v-field--error {
  border-color: #ef4444;
}

.v-application .v-select .v-field-label,
.v-application .v-select .v-field-label--floating,
.v-application .v-select .v-field__outline__notch {
  display: none !important;
}

.v-application .v-select input[role="combobox"] {
  left: 0;
  opacity: 0 !important;
  pointer-events: none;
  position: absolute;
  width: 1px !important;
}

.v-application .v-field__input {
  color: #111827;
  font-size: 0.875rem;
  font-weight: 600;
  padding-inline: 12px;
}

.v-application .v-select .v-field__input {
  height: 100%;
}

.v-application .v-field__prepend-inner,
.v-application .v-field__append-inner,
.v-application .v-field__clearable {
  padding-inline: 8px;
}

.v-application .v-label.v-field-label {
  color: #6b7280 !important;
  opacity: 1 !important;
}

.v-application .v-field--focused .v-label.v-field-label {
  color: #2E7D32 !important;
}

/* Dark theme: labels must contrast against dark field/card surfaces. */
.app-dark .v-application .v-label.v-field-label {
  color: #cbd5e1 !important;
}

.app-dark .v-application .v-field--focused .v-label.v-field-label {
  color: #86efac !important;
}

.v-overlay-container .v-list {
  border: 1px solid #f3f4f6;
  border-radius: 0.875rem !important;
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.12);
}

.v-overlay-container .v-select__content .v-list,
.v-overlay-container .v-combobox__content .v-list {
  padding: 4px;
}

.v-overlay-container .v-select__content .v-list-item,
.v-overlay-container .v-combobox__content .v-list-item {
  border-radius: 8px;
  padding: 4px 12px;
}

.v-overlay-container .reports-date-range-card {
  padding: 16px;
}

.v-overlay-container .reports-date-range-card .v-field {
  min-height: 48px;
}

.v-overlay-container .reports-date-range-card .v-field__input {
  min-height: 48px;
  padding-inline: 12px;
}

.v-overlay-container .reports-date-range-card .v-field__append-inner {
  padding-inline: 8px;
}

.v-overlay-container .reports-date-range-card .v-btn {
  min-height: 36px;
  padding-inline: 12px;
}

.v-overlay-container .date-field-picker {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
}

.v-overlay-container .date-field-picker .v-date-picker-controls {
  --v-date-picker-controls-height: 48px;
  padding-inline: 12px;
}

.v-overlay-container .date-field-picker .v-date-picker-controls .v-btn {
  box-shadow: none !important;
}

.v-overlay-container .date-field-picker .v-date-picker-month {
  padding: 0 12px 8px;
}

.v-overlay-container .date-field-picker .v-date-picker-month__day {
  padding: 2px;
}

.v-overlay-container .date-field-picker .v-date-picker-month__day-btn {
  border-radius: 50%;
  box-shadow: none !important;
}

.v-overlay-container .date-field-picker .v-date-picker-month__day--selected .v-date-picker-month__day-btn {
  background-color: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.app-dark .v-overlay-container .date-field-picker {
  border-color: #334155;
}

/* Dialog and form-field layout is shared so Account, Transaction, and
   confirmation windows keep the same spacing and alignment. */
.v-overlay-container .v-dialog .modern-dialog {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 32px);
  overflow: hidden;
}

.v-overlay.transaction-entry-dialog {
  align-items: flex-start !important;
}

.v-overlay.transaction-entry-dialog > .v-overlay__content {
  margin: 16px auto;
}

.v-overlay-container .v-dialog .modern-dialog > .v-card-title {
  flex: 0 0 auto;
  min-height: 72px;
  padding: 20px 24px 8px;
}

.v-overlay-container .v-dialog .modern-dialog > .v-card-text {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 24px 16px;
}

.v-overlay-container .v-dialog .modern-dialog > .v-card-actions {
  align-items: center;
  flex: 0 0 auto;
  gap: 8px;
  min-height: 72px;
  padding: 12px 24px 20px;
}

.v-overlay-container .v-dialog .modern-dialog > .v-card-actions .v-btn {
  min-height: 44px;
}

.v-overlay-container .v-dialog .v-field {
  min-height: 48px;
}

.v-overlay-container .v-dialog .v-field__input {
  align-items: center;
  min-height: 48px;
  padding-bottom: 0;
  padding-top: 0;
}

.v-overlay-container .v-dialog .v-field__prepend-inner,
.v-overlay-container .v-dialog .v-field__append-inner,
.v-overlay-container .v-dialog .v-field__clearable {
  align-items: center;
  padding-bottom: 0;
  padding-top: 0;
}

.v-overlay-container .v-dialog .v-select .v-label.v-field-label--floating,
.v-overlay-container .v-dialog .v-select .v-field__outline__notch {
  display: none !important;
}

.v-overlay-container .v-dialog .v-select:has(.v-select__selection-text:empty) .v-label.v-field-label:not(.v-field-label--floating) {
  visibility: visible;
}

.v-overlay-container .v-dialog .v-select:has(.v-select__selection-text:not(:empty)) .v-label.v-field-label {
  display: none !important;
}

.v-overlay-container .v-dialog .v-select input[role="combobox"] {
  left: 0;
  opacity: 0 !important;
  pointer-events: none;
  position: absolute;
  width: 1px !important;
}

.v-overlay-container .v-dialog .v-select__selection {
  align-items: center;
  display: flex;
  min-height: 48px;
}

@media (max-width: 640px) {
  .v-overlay-container .v-dialog .modern-dialog {
    max-height: calc(100vh - 16px);
  }

  .v-overlay.transaction-entry-dialog > .v-overlay__content {
    margin: 8px auto;
  }

  .v-overlay-container .v-dialog .modern-dialog > .v-card-title {
    min-height: 64px;
    padding: 16px 16px 8px;
  }

  .v-overlay-container .v-dialog .modern-dialog > .v-card-text {
    padding: 8px 16px 12px;
  }

  .v-overlay-container .v-dialog .modern-dialog > .v-card-actions {
    gap: 8px;
    padding: 8px 16px 16px;
  }

}

@media (max-width: 1023px) {
  .bb-phone-header-grid {
    display: flex;
    gap: 0.5rem;
    height: 4rem;
    justify-content: space-between;
  }

  .bb-phone-brand {
    flex: 0 0 auto;
    min-width: 0;
  }

  .bb-phone-brand-text {
    display: none !important;
  }

  .bb-phone-actions {
    flex: 0 0 auto;
    gap: 0.4rem !important;
    min-width: 0;
  }

  .bb-phone-actions .bb-icon-button,
  .bb-phone-nav-button {
    height: 2.35rem;
    width: 2.35rem;
  }

  .bb-phone-nav {
    display: block;
  }

  .bb-phone-table-scroll {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .bb-phone-min-table {
    min-width: 42rem;
  }

  .bb-phone-min-table-compact {
    min-width: 36rem;
  }
}

/* Skip link: hidden off-screen until keyboard focus, so keyboard users can
   bypass the header navigation and jump straight to the main content. */
.skip-link {
  position: fixed;
  left: 0.5rem;
  top: -10000px;
  z-index: 9999;
  padding: 0.5rem 1rem;
  background: #111827;
  color: #fff;
  font-weight: 600;
  font-size: 0.875rem;
  text-decoration: none;
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: top 0.1s ease;
}
.skip-link:focus {
  top: 0.5rem;
}
</style>

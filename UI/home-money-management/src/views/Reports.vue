<template>
  <div class="bg-gray-50 text-gray-900 font-sans antialiased flex flex-col">
    <AppHeader :userData="userData" />

    <main id="main-content" tabindex="-1" class="reports-main flex-1 w-full max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-6 py-8 lg:py-10">
      <!-- Page Heading & Controls -->
      <div class="reports-page-header">
        <div class="min-w-0">
          <h1 class="text-3xl font-black tracking-tight mb-2 text-gray-900">Financial Analytics</h1>
          <p class="text-gray-500">Comprehensive overview of your financial health and performance trends.</p>
        </div>
        <div class="reports-controls">
          <v-menu v-model="showDateMenu" :close-on-content-click="false" location="bottom" offset="8">
            <template v-slot:activator="{ props }">
              <button
                v-bind="props"
                type="button"
                class="bb-button bb-button-muted"
                :aria-label="`Select dates. Current range: ${dateRangeLabel}`"
                :aria-expanded="showDateMenu">
                <svg class="h-5 w-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <span class="text-sm font-bold">{{ dateRangeLabel }}</span>
                <svg class="h-5 w-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>
            </template>
            <v-card min-width="360" class="reports-date-range-card" rounded="xl">
              <p class="text-sm font-semibold text-gray-700 mb-3">Select date range</p>
              <div class="flex flex-col gap-3 mb-4">
                <DateField v-model="dateStart" label="Start date" variant="outlined" density="compact"
                  hide-details :error-messages="dateRangeError ? [dateRangeError] : []"></DateField>
                <DateField v-model="dateEnd" label="End date" variant="outlined" density="compact"
                  hide-details :error-messages="dateRangeError ? [dateRangeError] : []"></DateField>
              </div>
              <div class="flex justify-end gap-2">
                <v-btn variant="outlined" size="small" @click="cancelDateRange">Cancel</v-btn>
                <v-btn color="primary" size="small" @click="applyDateRange">Apply</v-btn>
              </div>
            </v-card>
          </v-menu>
          <button
            class="bb-button bb-button-primary"
            :disabled="analyticsStatus !== 'success' || !analytics"
            :aria-label="analyticsStatus === 'error'
              ? 'Export CSV unavailable because the report could not load.'
              : analyticsStatus === 'success' && analytics
                ? 'Export report (CSV)'
                : 'Export report unavailable while report is loading'"
            @click="exportReport">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path>
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div v-if="analyticsLoading" class="reports-loading-state" role="status" aria-live="polite">
        Loading financial analytics…
        <span v-if="analytics" class="reports-loading-period">Showing {{ dateRangeLabel }} until the new range arrives.</span>
      </div>

      <div v-if="kpiCards.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 mb-8">
        <p class="reports-comparison-caption">
          {{ comparisonPeriodCaption }}
        </p>
        <div
          v-for="kpi in kpiCards"
          :key="kpi.key"
          class="reports-card reports-kpi-card">
          <div class="flex items-center justify-between mb-4">
            <span class="text-sm font-medium text-gray-500">{{ kpi.label }}</span>
            <span
              class="reports-comparison-badge"
              :class="kpiBadgeClass(kpi)"
              aria-hidden="true">
              <v-icon :icon="kpiBadgeIcon(kpi)" size="16" />
              <span>{{ kpiBadgeMagnitude(kpi) }}</span>
            </span>
            <span class="sr-only">{{ kpiBadgeLabel(kpi) }}</span>
          </div>
          <div class="text-3xl font-black mb-1 text-gray-900">{{ kpi.display }}</div>
          <div class="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all" :class="kpi.barClass" :style="{ width: kpi.barWidth }"></div>
          </div>
        </div>
      </div>

      <!-- Empty state when no data for selected range -->
      <div v-if="analyticsError" class="reports-empty-state" role="alert">
        <p>Could not load financial analytics.</p>
        <v-btn class="bb-button bb-button-primary mt-4" @click="fetchAnalytics">Retry</v-btn>
      </div>

      <div v-else-if="analyticsStatus === 'success' && analyticsHasNoActivity" class="reports-empty-state">
        <p>No financial data found for this period.</p>
        <p>Adjust your date range to see your financial activity.</p>
        <v-btn
          class="bb-button bb-button-primary mt-4"
          @click="showDateMenu = true"
        >
          Select Dates
        </v-btn>
      </div>

      <!-- Main Grid -->
      <div class="reports-main-grid">
        <div v-if="analyticsStatus === 'success' && spendingByCategory.length"
          class="reports-card reports-chart-card lg:col-span-3">
          <div class="reports-card-header">
            <div>
              <h2 class="text-lg font-bold text-gray-900">Cashflow Forecast</h2>
              <p class="text-sm text-gray-500">Next {{ forecast?.months || 6 }} months using recurring items, budgets, and history</p>
            </div>
          </div>
          <div class="forecast-strip">
            <article v-for="month in forecastMonths" :key="month.month" class="forecast-month">
              <p class="forecast-label">{{ formatForecastMonth(month.month) }}</p>
              <p class="forecast-net" :class="month.expected_net < 0 ? 'negative' : ''">
                {{ month.expected_net >= 0 ? `+${formatCurrency(month.expected_net)}` : formatCurrency(month.expected_net) }}
              </p>
              <p class="forecast-meta">In {{ formatCurrency(month.expected_income) }} · Out {{ formatCurrency(month.expected_expenses) }}</p>
            </article>
          </div>
          <details class="reports-data-disclosure">
            <summary>View forecast figures</summary>
            <table>
              <caption>Cashflow forecast by month</caption>
              <thead><tr><th>Month</th><th>Expected net</th><th>Income</th><th>Expenses</th></tr></thead>
              <tbody>
                <tr v-for="month in forecastMonths" :key="month.month">
                  <th scope="row">{{ formatForecastMonth(month.month) }}</th>
                  <td>{{ formatCurrency(month.expected_net) }}</td>
                  <td>{{ formatCurrency(month.expected_income) }}</td>
                  <td>{{ formatCurrency(month.expected_expenses) }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </div>

        <!-- Income vs Expenses Bar Chart -->
        <div class="reports-card reports-chart-card lg:col-span-2">
          <div class="reports-card-header">
            <div>
              <h2 class="text-lg font-bold text-gray-900">Income and spending</h2>
              <p class="text-sm text-gray-500">Overview of the last 6 months</p>
            </div>
            <div class="flex items-center gap-4 text-xs font-bold">
              <div class="flex items-center gap-1.5">
                <span class="w-3 h-3 rounded-full bg-brand-primary"></span>
                <span>Income</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="w-3 h-3 rounded-full bg-gray-300"></span>
                <span>Expenses</span>
              </div>
            </div>
          </div>
          <div class="reports-bar-chart">
            <div
              v-for="m in monthlyData"
              :key="m.month"
              class="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
              <div class="relative w-full flex justify-center gap-1 h-full items-end">
                <div
                  class="w-4 bg-gray-300 rounded-t-sm transition-all group-hover:opacity-80"
                  :style="{ height: barHeight(m.expense) }"></div>
                <div
                  class="w-4 bg-brand-primary rounded-t-sm transition-all group-hover:brightness-110"
                  :style="{ height: barHeight(m.income) }"></div>
              </div>
              <span class="text-xs font-medium text-gray-400">{{ m.label }}</span>
            </div>
          </div>
          <details class="reports-data-disclosure">
            <summary>View monthly figures</summary>
            <table>
              <caption>Monthly income and expenses</caption>
              <thead><tr><th>Month</th><th>Income</th><th>Expenses</th></tr></thead>
              <tbody>
                <tr v-for="m in monthlyData" :key="m.month">
                  <th scope="row">{{ formatChartMonth(m.month) }}</th>
                  <td>{{ formatCurrency(m.income) }}</td>
                  <td>{{ formatCurrency(m.expense) }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </div>

        <!-- Net worth -->
        <div class="reports-card reports-chart-card">
          <div class="mb-6">
            <h2 class="text-lg font-bold text-gray-900">Net worth</h2>
            <p class="text-sm text-gray-500">Cumulative performance</p>
          </div>
          <template v-if="analyticsStatus === 'success'">
            <div class="mb-8">
              <div class="text-4xl font-black text-brand-primary">${{ netWorth.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) }}</div>
              <p class="text-xs font-medium mt-1 flex items-center gap-1"
                :class="netWorthChange >= 0 ? 'text-green-500' : 'text-red-500'">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    :d="netWorthChange >= 0 ? 'M7 11l5-5m0 0l5 5m-5-5v12' : 'M7 13l5 5m0 0l5-5m-5 5V6'"></path>
                </svg>
                {{ netWorthChange >= 0 ? '+' : '' }}${{ Math.abs(netWorthChange).toLocaleString('en-US', { minimumFractionDigits: 0 }) }} this period
              </p>
            </div>
            <div class="reports-net-worth-chart">
              <svg class="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                <path :d="netWorthAreaPath" fill="currentColor" class="text-brand-primary/20"></path>
                <path :d="netWorthPath" fill="none" stroke="currentColor" stroke-width="2" class="text-brand-primary"></path>
              </svg>
            </div>
          </template>
          <p v-else-if="analyticsStatus === 'error'" class="text-sm text-gray-500" role="status">Net worth is unavailable.</p>
          <p v-else class="text-sm text-gray-500" role="status">Loading net worth…</p>
        </div>

        <!-- Spending by Category Over Time -->
        <div class="reports-card reports-chart-card lg:col-span-3">
          <div class="reports-card-header">
            <div>
              <h2 class="text-lg font-bold text-gray-900">Spending by Category Over Time</h2>
              <p class="text-sm text-gray-500">Monthly totals in USD; bar height shows total and segments show category share.</p>
            </div>
            <div class="flex flex-wrap items-center gap-4 text-xs font-bold">
              <div v-for="c in categoryLegend" :key="c" class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full reports-legend-dot" :style="{ backgroundColor: getReportCategoryColor(c) }"></span>
                <span class="reports-legend-text">{{ c }}</span>
              </div>
            </div>
          </div>
          <div class="reports-stacked-chart" aria-label="Monthly spending by category in US dollars">
            <div class="reports-stacked-plot">
              <div
                v-for="m in spendingByCategory"
                :key="m.month"
                class="reports-month-column"
                :aria-label="`${m.label}: ${formatCurrency(spendingMonthTotal(m))}`"
                :title="`${m.label}: ${formatCurrency(spendingMonthTotal(m))}`">
                <div class="reports-month-bar" :style="{ height: categoryMonthHeight(m) }">
                  <div
                    v-for="(amt, cat) in m.categories"
                    :key="cat"
                    class="w-full transition-all hover:opacity-90 reports-stacked-segment"
                    :aria-label="`${cat}: ${formatCurrency(amt)}`"
                    :style="{ height: categoryBarHeight(m, cat), backgroundColor: getReportCategoryColor(cat) }"></div>
                </div>
              </div>
            </div>
            <div class="flex px-2 pb-1 gap-1">
              <span v-for="m in spendingByCategory" :key="m.month" class="flex-1 reports-chart-month-label text-center">{{ m.label }}</span>
            </div>
          </div>
          <details class="reports-data-disclosure">
            <summary>View category figures</summary>
            <div class="reports-data-table-scroll" role="region" aria-label="Monthly category spending figures" tabindex="0">
              <table>
                <caption>Monthly spending by category in US dollars</caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th v-for="category in categoryLegend" :key="category" scope="col">{{ category }}</th>
                    <th scope="col">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="month in spendingByCategory" :key="month.month">
                    <th scope="row">{{ month.label }}</th>
                    <td v-for="category in categoryLegend" :key="category">
                      {{ formatCurrency(month.categories[category] || 0) }}
                    </td>
                    <td>{{ formatCurrency(spendingMonthTotal(month)) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>

        <!-- Top Categories -->
        <div class="reports-card lg:col-span-1">
          <h2 class="text-lg font-bold text-gray-900 mb-6">Top Categories</h2>
          <div v-if="analyticsStatus === 'success'" class="space-y-5">
            <div v-for="(tc, i) in topCategories" :key="tc.category" class="space-y-2">
              <div class="flex justify-between text-sm">
                <span class="font-medium text-gray-900">{{ tc.category }}</span>
                <span class="font-bold text-gray-900">${{ tc.amount.toLocaleString('en-US', { minimumFractionDigits: 2 }) }}</span>
              </div>
              <div class="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-all"
                  :style="{ width: topCategoryWidth(tc), backgroundColor: getReportCategoryColor(tc.category) }"></div>
              </div>
            </div>
            <p v-if="topCategories.length === 0" class="text-sm text-gray-500">No expense data for this period.</p>
          </div>
          <p v-else-if="analyticsStatus === 'error'" class="text-sm text-gray-500" role="status">Top categories are unavailable.</p>
          <p v-else class="text-sm text-gray-500" role="status">Loading top categories…</p>
          <button
            class="bb-button bb-button-secondary w-full mt-8"
            aria-label="Go to Dashboard: Spending Categories"
            @click="$router.push({ path: '/', query: { focus: 'spending-categories' } })">
            View Category Breakdown
          </button>
        </div>

        <!-- Smart Insights -->
        <div class="reports-card reports-insights-card lg:col-span-2">
          <div class="flex-shrink-0 w-32 h-32 bg-brand-primary rounded-full flex items-center justify-center text-white shadow-xl">
            <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
            </svg>
          </div>
          <div class="flex-1">
            <h2 class="text-xl font-black text-gray-900 mb-2">Smart Insights</h2>
            <p class="text-gray-600 text-sm leading-relaxed mb-4">
              {{ smartInsights.message }}
            </p>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="tag in smartInsights.tags"
                :key="tag"
                class="px-3 py-1 bg-white rounded-lg text-xs font-bold border border-gray-200">
                {{ tag }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script lang="ts">
import ReportsScript from './Reports.script'

export default {
  name: 'Reports',
  ...ReportsScript
}
</script>

<style scoped>
.reports-main {
  display: flex;
  flex-direction: column;
}

.reports-page-header {
  align-items: flex-start;
  display: flex;
  gap: 1.5rem;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.reports-page-header h1 {
  font-weight: 700;
}

.reports-controls {
  align-items: center;
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: flex-end;
}

.reports-main-grid {
  display: grid;
  gap: 2rem;
  grid-template-columns: minmax(0, 1fr);
}

.forecast-strip {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
}

.forecast-month {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  padding: 1rem;
  position: relative;
  overflow: hidden;
}

.forecast-month::before {
  background: var(--bb-metric-positive, #10b981);
  content: '';
  display: block;
  height: 100%;
  left: 0;
  opacity: 0.72;
  position: absolute;
  top: 0;
  width: 3px;
}

.forecast-month > * {
  position: relative;
}

.forecast-label,
.forecast-meta {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.8rem;
  margin: 0;
}

.forecast-net {
  color: var(--bb-metric-positive, #10b981);
  font-size: 1.2rem;
  font-weight: 900;
  margin: 0.35rem 0;
}

.forecast-net.negative {
  color: var(--bb-metric-negative, #ef4444);
}

.forecast-month:has(.forecast-net.negative)::before {
  background: var(--bb-metric-negative, #ef4444);
}

.reports-card {
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  min-width: 0;
  padding: 1.5rem;
}

.reports-kpi-card {
  border-radius: 1rem;
  padding: 1.25rem;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.reports-kpi-card:hover {
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
}

.reports-empty-state {
  padding: 1rem;
  text-align: center;
  color: var(--bb-text-muted, #6b7280);
  font-size: 1rem;
  background-color: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  margin: 1rem 0;
}

.reports-comparison-badge {
  align-items: center;
  display: inline-flex;
  gap: 0.25rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.25rem;
  padding: 0.125rem 0.5rem;
}

.reports-comparison-badge.is-positive {
  background: #dcfce7;
  color: #166534;
}

.reports-comparison-badge.is-negative {
  background: #fee2e2;
  color: #991b1b;
}

.reports-comparison-badge.is-neutral {
  background: #f3f4f6;
  color: #374151;
}

.reports-comparison-caption {
  grid-column: 1 / -1;
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.75rem;
  font-weight: 600;
  margin: -0.5rem 0 0;
}

.app-dark .reports-comparison-badge.is-positive {
  background: #14532d;
  color: #bbf7d0;
}

.app-dark .reports-comparison-badge.is-negative {
  background: #450a0a;
  color: #fecaca;
}

.app-dark .reports-comparison-badge.is-neutral {
  background: #374151;
  color: #e5e7eb;
}

.reports-loading-state {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  color: var(--bb-text-muted, #6b7280);
  margin-bottom: 1.5rem;
  padding: 1rem;
  text-align: center;
}

.reports-loading-period {
  display: block;
  font-size: 0.75rem;
  margin-top: 0.25rem;
}

.reports-data-disclosure {
  margin-top: 1rem;
}

.reports-data-disclosure summary {
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 700;
}

.reports-data-disclosure table {
  border-collapse: collapse;
  margin-top: 0.75rem;
  width: 100%;
}

.reports-data-disclosure th,
.reports-data-disclosure td {
  border-bottom: 1px solid var(--bb-border-soft, #e5e7eb);
  padding: 0.5rem;
  text-align: right;
}

.reports-data-disclosure th:first-child,
.reports-data-disclosure caption {
  text-align: left;
}

.reports-chart-card {
  display: flex;
  flex-direction: column;
}

.reports-card-header {
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.reports-bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 1rem;
  height: 18rem;
  justify-content: space-between;
  padding: 0 0.5rem;
}

.reports-net-worth-chart {
  flex: 1;
  min-height: 11rem;
  position: relative;
}

.reports-stacked-chart {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.875rem;
  display: flex;
  flex-direction: column;
  min-height: 20rem;
  overflow: hidden;
  position: relative;
  width: 100%;
}

.reports-stacked-plot {
  align-items: flex-end;
  display: flex;
  flex: 1 1 auto;
  gap: 0.25rem;
  height: 16rem;
  min-height: 16rem;
  padding: 0.5rem 0.5rem 0;
}

.reports-month-column {
  align-items: flex-end;
  display: flex;
  flex: 1 1 0;
  height: 100%;
  min-width: 0;
}

.reports-month-bar {
  display: flex;
  flex-direction: column-reverse;
  min-height: 0;
  width: 100%;
}

.reports-stacked-chart::before {
  background-image: linear-gradient(to top, rgba(148, 163, 184, 0.12) 1px, transparent 1px);
  background-size: 100% 25%;
  content: '';
  inset: 0 0 1.5rem;
  pointer-events: none;
  position: absolute;
}

.reports-stacked-segment {
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.14);
  flex: 0 0 auto;
  position: relative;
  z-index: 1;
}

.reports-data-table-scroll {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.reports-data-table-scroll table {
  min-width: max-content;
}

.reports-legend-dot {
  box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.08);
}

.reports-legend-text,
.reports-chart-month-label {
  color: var(--bb-text-muted, #9ca3af);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0;
}

.reports-chart-month-label {
  font-size: 0.625rem;
  line-height: 1rem;
}

.reports-insights-card {
  align-items: center;
  background: #f0fdf4;
  border-color: #dcfce7;
  display: flex;
  flex-direction: row;
  gap: 2rem;
}

@media (min-width: 1024px) {
  .reports-main-grid {
    gap: 2.5rem;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .reports-card {
    padding: 2rem;
  }

  .reports-kpi-card {
    padding: 1.25rem;
  }
}

@media (max-width: 768px) {
  .reports-page-header {
    flex-direction: column;
  }

  .reports-controls {
    justify-content: flex-start;
    width: 100%;
  }

  .reports-bar-chart {
    gap: 0.75rem;
    height: 16rem;
  }

  .reports-insights-card {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 640px) {
  .forecast-strip {
    grid-template-columns: minmax(0, 1fr);
  }

  .forecast-net {
    font-size: 1.15rem;
  }

  .reports-card {
    padding: 1.25rem;
  }

  .reports-card-header {
    margin-bottom: 1.5rem;
  }
}
</style>

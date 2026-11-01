<template>
  <article class="dashboard-panel dashboard-budget-panel">
    <div class="dashboard-panel-header">
      <div>
        <h2 class="dashboard-section-title">Budget Snapshot</h2>
        <p class="text-sm text-gray-500">Current month progress</p>
      </div>
      <router-link v-if="summary.overall || summary.over_budget.length" to="/budgets"
        class="bb-button bb-button-secondary">Manage</router-link>
    </div>
    <div class="budget-snapshot-body">
      <div v-if="summary.overall" class="budget-overall-summary">
        <div class="budget-widget-row">
          <div>
            <p class="text-sm font-semibold text-gray-700">Overall budget</p>
            <p class="text-xs text-gray-500">{{ summary.overall.percent_used }}% used</p>
          </div>
          <strong :class="summary.overall.remaining_amount < 0 ? 'text-expense' : 'text-income'">
            ${{ summary.overall.remaining_amount.toLocaleString('en-US', { minimumFractionDigits: 2 }) }} left
          </strong>
        </div>
        <div class="budget-progress-track" aria-hidden="true">
          <div class="budget-progress-fill"
            :class="{ warning: summary.overall.status === 'warning', exceeded: summary.overall.status === 'exceeded' }"
            :style="{ width: `${Math.min(Number(summary.overall.percent_used) || 0, 100)}%` }"></div>
        </div>
      </div>
      <div v-for="item in summary.over_budget" :key="item.id" class="budget-widget-row warning">
        <span>{{ item.category || 'Overall' }}</span>
        <strong>{{ item.percent_used }}%</strong>
      </div>
      <div v-if="!summary.overall && summary.over_budget.length === 0" class="dashboard-empty-state">
        <v-icon size="28" color="primary">mdi-chart-donut</v-icon>
        <div>
          <p class="dashboard-empty-title">No budget set for this month</p>
          <p class="dashboard-empty-text">Create an overall or category budget to track monthly spending.</p>
        </div>
        <router-link to="/budgets" class="bb-button bb-button-primary dashboard-empty-action">Create Budget</router-link>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
import type { PropType } from 'vue';

interface BudgetSummary {
  overall: any;
  over_budget: any[];
}

export default {
  name: 'DashboardBudgetSnapshot',
  props: {
    summary: {
      type: Object as PropType<BudgetSummary>,
      required: true,
    },
  },
};
</script>

<style scoped>
.dashboard-panel {
  background: var(--bb-surface, #fff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.dashboard-budget-panel {
  min-height: 12rem;
  padding: 1.5rem;
}

.dashboard-panel-header,
.budget-widget-row,
.dashboard-empty-state {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.dashboard-panel-header {
  margin-bottom: 1.25rem;
}

.dashboard-section-title {
  color: var(--bb-text-strong, #1f2937);
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

.budget-snapshot-body,
.budget-overall-summary {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.budget-widget-row {
  border-top: 1px solid var(--bb-border-soft, #f3f4f6);
  padding: 0.85rem 0;
}

.budget-widget-row:first-child {
  border-top: 0;
}

.budget-widget-row.warning {
  color: #ef4444;
}

.app-dark .budget-widget-row.warning {
  color: #fca5a5;
}

.budget-progress-track {
  background: #e5e7eb;
  border-radius: 9999px;
  height: 0.55rem;
  overflow: hidden;
}

.budget-progress-fill {
  background: #10b981;
  border-radius: inherit;
  height: 100%;
  min-width: 0.35rem;
}

.budget-progress-fill.warning { background: #f59e0b; }
.budget-progress-fill.exceeded { background: #ef4444; }

.dashboard-empty-state {
  background: linear-gradient(135deg, rgba(232, 245, 233, 0.92), rgba(240, 253, 244, 0.56));
  border: 1px solid rgba(76, 175, 80, 0.24);
  border-radius: 0.875rem;
  min-height: 7rem;
  padding: 1.25rem;
}

.dashboard-empty-title {
  color: var(--bb-text-strong, #1f2937);
  font-size: 0.95rem;
  font-weight: 700;
  margin: 0 0 0.2rem;
}

.dashboard-empty-text {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.875rem;
  margin: 0;
}

.app-dark .dashboard-empty-state {
  background: linear-gradient(135deg, rgba(20, 83, 45, 0.34), rgba(17, 24, 39, 0.92));
  border-color: rgba(74, 222, 128, 0.3);
}

.app-dark .dashboard-empty-title {
  color: #f8fafc;
}

.app-dark .dashboard-empty-text {
  color: #cbd5e1;
}

.app-dark .dashboard-empty-state :deep(.v-icon) {
  color: #86efac !important;
}

.app-dark .budget-widget-row {
  border-top-color: #1f2937;
}

.app-dark .budget-progress-track {
  background: #1f2937;
}

@media (max-width: 640px) {
  .dashboard-empty-state {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .dashboard-empty-action {
    width: 100%;
  }
}
</style>

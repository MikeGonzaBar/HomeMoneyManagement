<template>
  <article class="dashboard-panel dashboard-upcoming-panel">
    <div class="dashboard-panel-header">
      <div>
        <h2 class="dashboard-section-title">Due Soon</h2>
        <p class="text-sm text-gray-500">Recurring items awaiting confirmation</p>
      </div>
      <router-link v-if="items.length" to="/recurring" class="bb-button bb-button-secondary">Review</router-link>
    </div>
    <div class="upcoming-body">
      <div v-for="item in items.slice(0, 3)" :key="item.occurrence_id" class="upcoming-row">
        <div>
          <p class="text-sm font-semibold text-gray-700">{{ item.title }}</p>
          <p class="text-xs text-gray-500">{{ item.due_date }} · {{ item.transaction_type }}</p>
        </div>
        <strong>${{ item.total.toLocaleString('en-US', { minimumFractionDigits: 2 }) }}</strong>
      </div>
      <div v-if="items.length === 0" class="dashboard-empty-state">
        <v-icon size="28" color="primary">mdi-calendar-check-outline</v-icon>
        <div>
          <p class="dashboard-empty-title">No recurring items due</p>
          <p class="dashboard-empty-text">Upcoming bills, income, and transfers will appear here.</p>
        </div>
        <router-link to="/recurring" class="bb-button bb-button-primary dashboard-empty-action">Create Recurring</router-link>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
import type { PropType } from 'vue';

export default {
  name: 'DashboardUpcoming',
  props: {
    items: {
      type: Array as PropType<any[]>,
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

.dashboard-upcoming-panel {
  min-height: 12rem;
  padding: 1.5rem;
}

.dashboard-panel-header,
.upcoming-row,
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

.upcoming-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.upcoming-row {
  border-top: 1px solid var(--bb-border-soft, #f3f4f6);
  padding: 0.85rem 0;
}

.upcoming-row:first-child {
  border-top: 0;
}

.dashboard-empty-state {
  background: linear-gradient(135deg, rgba(239, 246, 255, 0.94), rgba(219, 234, 254, 0.58));
  border: 1px solid rgba(59, 130, 246, 0.22);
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
  background: linear-gradient(135deg, rgba(30, 64, 175, 0.34), rgba(17, 24, 39, 0.92));
  border-color: rgba(96, 165, 250, 0.32);
}

.app-dark .dashboard-empty-title {
  color: #f8fafc;
}

.app-dark .dashboard-empty-text {
  color: #cbd5e1;
}

.app-dark .dashboard-empty-state :deep(.v-icon) {
  color: #93c5fd !important;
}

.app-dark .upcoming-row {
  border-top-color: #1f2937;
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

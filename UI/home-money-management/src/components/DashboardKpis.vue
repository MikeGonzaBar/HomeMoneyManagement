<template>
  <section class="dashboard-kpis" aria-label="Financial summary">
    <article class="dashboard-kpi-card">
      <p class="dashboard-kpi-label">Net worth</p>
      <p class="dashboard-kpi-value" :class="snapshot.netWorth >= 0 ? 'text-income' : 'text-expense'">
        {{ formatMoney(snapshot.netWorth) }}
      </p>
      <p v-if="showFlow" class="dashboard-kpi-delta" :class="snapshot.flow.net >= 0 ? 'is-positive' : 'is-negative'">
        Net flow this month: {{ formatSignedMoney(snapshot.flow.net) }}
      </p>
      <p class="dashboard-kpi-hint">
        Assets minus debt. <router-link to="/accounts">View all accounts</router-link>.
      </p>
    </article>

    <article class="dashboard-kpi-card dashboard-liquidity">
      <div>
        <p class="dashboard-kpi-label">Available cash</p>
        <p class="dashboard-kpi-subvalue">{{ formatMoney(snapshot.availableCash) }}</p>
      </div>
      <div class="dashboard-liquidity-debt">
        <p class="dashboard-kpi-label">Card debt<span v-if="snapshot.card.cards"> ({{ snapshot.card.cards }})</span></p>
        <p class="dashboard-kpi-subvalue" :class="snapshot.card.used > 0 ? 'text-expense' : ''">
          {{ formatMoney(snapshot.card.used) }}
        </p>
      </div>
      <p class="dashboard-kpi-hint">Cash on hand compared with total credit-card balance.</p>
    </article>

    <article v-if="showFlow" class="dashboard-kpi-card dashboard-flow-card">
      <div class="dashboard-flow-stats">
        <div>
          <p class="dashboard-kpi-label">{{ monthLabel }} income</p>
          <p class="dashboard-flow-value text-income">{{ formatMoney(snapshot.flow.income) }}</p>
        </div>
        <div>
          <p class="dashboard-kpi-label">Spending</p>
          <p class="dashboard-flow-value text-expense">{{ formatMoney(snapshot.flow.expense) }}</p>
        </div>
      </div>
      <div class="dashboard-flow-track" role="img" :aria-label="`${spendingPercent}% of monthly income spent`">
        <span :style="{ width: `${spendingPercent}%` }"></span>
      </div>
      <div class="dashboard-flow-remaining">
        <span>Left this month</span>
        <strong :class="snapshot.flow.net >= 0 ? 'text-income' : 'text-expense'">
          {{ formatMoney(snapshot.flow.net) }}
        </strong>
      </div>
    </article>
  </section>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import type { DashboardSnapshot } from '@/services/accountGroups';

export default {
  name: 'DashboardKpis',
  props: {
    snapshot: {
      type: Object as PropType<DashboardSnapshot>,
      required: true,
    },
    monthLabel: {
      type: String,
      required: true,
    },
    /** The month-flow numbers are all zero until a transaction exists. */
    showFlow: {
      type: Boolean,
      default: true,
    },
  },
  computed: {
    spendingPercent(): number {
      const income = Number((this as any).snapshot.flow.income || 0);
      const expense = Number((this as any).snapshot.flow.expense || 0);
      if (income <= 0) return expense > 0 ? 100 : 0;
      return Math.min(Math.round((expense / income) * 100), 100);
    },
  },
  methods: {
    formatMoney(value: number): string {
      const amount = Number(value || 0);
      return `${amount < 0 ? '-' : ''}$${Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
    formatSignedMoney(value: number): string {
      const amount = Number(value || 0);
      return `${amount >= 0 ? '+' : '-'}$${Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
  },
};
</script>

<style scoped>
.dashboard-kpis {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1fr);
  margin-bottom: 2rem;
}

.dashboard-kpi-card {
  background: var(--bb-surface, #fff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 9rem;
  padding: 1.25rem;
}

.dashboard-kpi-label {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.8125rem;
  font-weight: 600;
  margin: 0 0 0.35rem;
}

.dashboard-kpi-value {
  font-size: 1.875rem;
  font-weight: 700;
  line-height: 1.2;
  margin: 0;
}

.dashboard-kpi-subvalue,
.dashboard-flow-value {
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.2;
  margin: 0;
}

.dashboard-kpi-hint {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.8125rem;
  margin: 0.5rem 0 0;
}

.dashboard-kpi-hint a {
  color: #16a34a;
  font-weight: 600;
}

.dashboard-kpi-delta {
  align-self: flex-start;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  margin: 0.65rem 0 0;
  padding: 0.25rem 0.55rem;
}

.dashboard-kpi-delta.is-positive {
  background: #ecfdf5;
  color: #047857;
}

.dashboard-kpi-delta.is-negative {
  background: #fef2f2;
  color: #b91c1c;
}

.dashboard-liquidity {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.dashboard-liquidity-debt {
  border-left: 1px solid var(--bb-border-soft, #f3f4f6);
  padding-left: 1rem;
}

.dashboard-liquidity .dashboard-kpi-hint {
  grid-column: 1 / -1;
}

.dashboard-flow-stats,
.dashboard-flow-remaining {
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.dashboard-flow-track {
  background: #dcfce7;
  border-radius: 9999px;
  height: 0.55rem;
  margin: 1rem 0;
  overflow: hidden;
}

.dashboard-flow-track span {
  background: #16a34a;
  border-radius: inherit;
  display: block;
  height: 100%;
}

.dashboard-flow-remaining {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.875rem;
}

.app-dark .dashboard-kpi-delta.is-positive {
  background: rgba(6, 78, 59, 0.72);
  color: #a7f3d0;
}

.app-dark .dashboard-kpi-delta.is-negative {
  background: rgba(127, 29, 29, 0.72);
  color: #fecaca;
}

.app-dark .dashboard-kpi-hint a {
  color: #86efac;
}

.app-dark .dashboard-flow-track {
  background: rgba(34, 197, 94, 0.18);
}

.app-dark .dashboard-flow-track span {
  background: #4ade80;
}

.app-dark .dashboard-liquidity-debt {
  border-left-color: #1f2937;
}

@media (min-width: 1024px) {
  .dashboard-kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>

<template>
  <div class="bg-gray-50 text-gray-900 font-sans antialiased">
    <AppHeader :userData="userData" />

    <main id="main-content" tabindex="-1" class="w-full px-4 sm:px-6 py-6">
      <!-- Page title + layout controls -->
      <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 class="text-gray-900 text-3xl font-bold tracking-tight">Accounts</h1>
          <p class="text-gray-500">
            {{ accounts.length }} account{{ accounts.length === 1 ? '' : 's' }}<span v-if="!loading"> · Net worth
            {{ formatMoney(netWorth) }}</span>
          </p>
        </div>
        <div class="flex items-center gap-3 flex-wrap">
          <div class="flex items-center gap-1 rounded-full border border-gray-100 bg-gray-50 p-1" role="group"
            aria-label="Account layout">
            <button type="button" class="accounts-view-button" :class="{ 'is-active': viewMode === 'list' }"
              :aria-pressed="viewMode === 'list'" aria-label="List view" @click="viewMode = 'list'">
              <v-icon size="18">mdi-format-list-bulleted</v-icon>
            </button>
            <button type="button" class="accounts-view-button" :class="{ 'is-active': viewMode === 'grid' }"
              :aria-pressed="viewMode === 'grid'" aria-label="Grid view" @click="viewMode = 'grid'">
              <v-icon size="18">mdi-view-grid-outline</v-icon>
            </button>
          </div>
          <button type="button" class="bb-button bb-button-primary accounts-primary-action" @click="openAddAccount">
            <v-icon start>mdi-plus</v-icon>Add account
          </button>
          <v-btn color="primary" variant="outlined" rounded="lg" :loading="loading" @click="loadAccounts">
            <v-icon start>mdi-refresh</v-icon>Refresh
          </v-btn>
        </div>
      </div>

      <!-- Filters -->
      <section class="grid gap-3 mb-6 sm:grid-cols-2 lg:grid-cols-4">
        <v-text-field v-model="search" prepend-inner-icon="mdi-magnify" label="Search name or institution"
          variant="outlined" density="compact" hide-details clearable />
        <v-select v-model="groupBy" :items="groupByOptions" item-title="title" item-value="value" label="Group by"
          variant="outlined" density="compact" hide-details />
        <v-select v-model="typeFilter" :items="typeOptions" item-title="title" item-value="value" label="Account group"
          variant="outlined" density="compact" hide-details />
        <v-select v-model="sortBy" :items="sortOptions" item-title="title" item-value="value" label="Sort"
          variant="outlined" density="compact" hide-details />
      </section>

      <!-- Loading -->
      <section v-if="loading && accounts.length === 0" class="accounts-empty">
        <v-progress-circular indeterminate color="primary" size="56" />
        <p class="text-gray-500 mt-4">Loading your accounts…</p>
      </section>

      <!-- Load failed -->
      <section v-else-if="loadError" class="accounts-empty">
        <v-icon size="56" color="grey-lighten-1" class="mb-3">mdi-alert-circle-outline</v-icon>
        <h2 class="text-lg font-semibold text-gray-900">We could not load your accounts</h2>
        <p class="text-gray-500 text-sm mt-1">{{ loadError }}</p>
        <v-btn color="primary" variant="flat" rounded="lg" class="mt-5" @click="loadAccounts">Try again</v-btn>
      </section>

      <!-- Nothing to show yet: add here instead of sending the user away. -->
      <section v-else-if="accounts.length === 0" class="accounts-empty">
        <v-icon size="56" color="grey-lighten-1" class="mb-3">mdi-wallet-outline</v-icon>
        <h2 class="text-lg font-semibold text-gray-900">Add your first account</h2>
        <p class="text-gray-500 text-sm mt-1">Create an account and it will show up here, grouped by type.</p>
        <v-btn color="primary" variant="flat" rounded="lg" class="mt-5" @click="openAddAccount">Add account</v-btn>
        <button type="button" class="accounts-empty__link" @click="goToDashboard">Go to dashboard</button>
      </section>

      <!-- Filters matched nothing -->
      <section v-else-if="visibleGroups.length === 0" class="accounts-empty">
        <v-icon size="56" color="grey-lighten-1" class="mb-3">mdi-filter-remove-outline</v-icon>
        <h2 class="text-lg font-semibold text-gray-900">No accounts match these filters</h2>
        <v-btn color="primary" variant="text" rounded="lg" class="mt-3" @click="clearFilters">Clear filters</v-btn>
      </section>

      <!-- Account groups. In institution mode a bank is the container and its
           accounts of any type sit inside it, each of them optional. -->
      <div v-else class="flex flex-col gap-6">
        <section v-for="group in visibleGroups" :key="group.key"
          class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <header class="accounts-group-header">
            <div class="flex items-center gap-3 min-w-0">
              <span v-if="groupBy === 'institution'" class="accounts-bank-logo accounts-bank-logo--lead">
                <BankLogo :bank="group.bank" :size="64" />
              </span>
              <span v-else class="accounts-group-icon" :class="`is-${group.key}`">
                <v-icon size="20" color="white">{{ group.icon }}</v-icon>
              </span>
              <div class="min-w-0">
                <h2 class="text-base font-bold text-gray-900 truncate">{{ group.label }}</h2>
                <p class="text-sm text-gray-500">{{ group.meta }}</p>
              </div>
            </div>
            <div class="flex items-center gap-4 shrink-0">
              <v-btn v-if="group.canAddSubaccount" size="small" variant="outlined" color="primary" rounded="lg"
                :aria-label="`Add another account at ${group.bank}`" @click="openAddSubaccount(group.bank)">
                <v-icon start size="18">mdi-plus</v-icon>Add
              </v-btn>
              <div class="text-right">
                <p class="accounts-figure-label">Net worth</p>
                <p class="font-bold" :class="group.subtotal >= 0 ? 'text-income' : 'text-expense'">
                  {{ formatMoney(group.subtotal) }}
                </p>
              </div>
            </div>
          </header>

          <div class="p-4 border-t border-gray-100" :class="viewMode === 'grid' ? 'accounts-grid' : 'accounts-list'">
            <article v-for="card in group.cards" :key="card.id" class="accounts-card">
              <div class="accounts-card__head">
                <!-- One icon per grouping: the bank when grouped by type (the
                     header is the type), the type when grouped by institution
                     (the header is the bank). -->
                <span v-if="groupBy === 'type'" class="accounts-bank-logo">
                  <BankLogo :bank="card.bank" :size="64" />
                </span>
                <span v-else class="accounts-group-icon" :class="`is-${card.groupKey}`">
                  <v-icon size="20" color="white">{{ card.icon }}</v-icon>
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <p class="font-semibold text-gray-900 truncate">{{ card.name }}</p>
                    <span v-if="card.badge" class="accounts-badge" :class="`is-${card.badge.tone}`">
                      {{ card.badge.label }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-500 truncate">
                    {{ groupBy === 'type' ? `${card.bank} · ${card.typeLabel}` : card.typeLabel }}
                  </p>
                  <template v-if="card.usage">
                    <div class="accounts-usage">
                      <span class="accounts-usage__bar" :class="`is-${card.usage.tone}`"
                        :style="{ width: card.usage.percent + '%' }"></span>
                    </div>
                    <p class="text-xs text-gray-500">
                      {{ formatMoney(card.usage.used) }} of {{ formatMoney(card.usage.limit) }} limit used
                    </p>
                  </template>
                </div>
              </div>
              <div class="accounts-card__figures">
                <div>
                  <p class="accounts-figure-label">{{ card.balanceLabel }}</p>
                  <p class="font-bold" :class="card.balance >= 0 ? 'text-income' : 'text-expense'">
                    {{ formatMoney(card.balance) }}
                  </p>
                </div>
                <!-- Only when it differs from the balance: for checking and
                     savings the two figures are the same number. -->
                <div v-if="card.netWorth !== card.balance" class="accounts-card__networth">
                  <p class="accounts-figure-label">Net worth</p>
                  <p class="font-bold" :class="card.netWorth >= 0 ? 'text-income' : 'text-expense'">
                    {{ formatMoney(card.netWorth) }}
                  </p>
                </div>
              </div>
              <v-btn icon size="small" variant="text" color="primary" class="accounts-card__edit"
                :aria-label="`Edit ${card.name}`" @click="openEditAccount(card.id)">
                <v-icon size="18">mdi-pencil</v-icon>
              </v-btn>
            </article>
          </div>
        </section>
      </div>
    </main>

    <AccountDialog ref="accountDialog" :username="userData?.user?.username || ''" @saved="handleAccountSaved"
      @deleted="handleAccountDeleted" />
  </div>
</template>

<script lang="ts">
import axios from '@/services/api';
import AppHeader from '@/components/AppHeader.vue';
import BankLogo from '@/components/BankLogo.vue';
import AccountDialog from '@/components/AccountDialog.vue';
import { getStoredSession } from '@/services/session';
import { toMoneyNumber } from '@/services/money';
import {
  ACCOUNT_GROUPS,
  accountTypeLabel,
  creditUtilization,
  filterAccounts,
  groupAccounts,
  groupByInstitution,
  groupKeyFor,
  healthBadge,
  netWorthContribution,
  NO_INSTITUTION,
  sortAccounts,
  GROUP_ICONS,
} from '@/services/accountGroups';
import type { AccountGroupKey, AccountLike, AccountSort, GroupKey, HealthTone } from '@/services/accountGroups';

interface CardModel {
  id: number;
  name: string;
  bank: string;
  typeLabel: string;
  groupKey: GroupKey;
  icon: string;
  badge: { label: string; tone: HealthTone } | null;
  usage: { percent: number; used: number; limit: number; tone: HealthTone } | null;
  balanceLabel: string;
  balance: number;
  netWorth: number;
}

interface GroupModel {
  key: string;
  label: string;
  /** Type-group icon; unused in institution mode, where the header shows a logo. */
  icon: string;
  /** Institution name for "Add", empty in type mode. */
  bank: string;
  canAddSubaccount: boolean;
  meta: string;
  subtotal: number;
  cards: CardModel[];
}

export default {
  name: 'AccountsPage',
  components: { AppHeader, BankLogo, AccountDialog },
  data() {
    return {
      userData: null as any,
      accounts: [] as AccountLike[],
      loading: true,
      loadError: '',
      search: '',
      groupBy: 'institution',
      typeFilter: 'all',
      sortBy: 'name',
      viewMode: 'list',
      groupByOptions: [
        { title: 'Account type', value: 'type' },
        { title: 'Institution', value: 'institution' },
      ],
      sortOptions: [
        { title: 'Name A–Z', value: 'name' },
        { title: 'Name Z–A', value: '-name' },
        { title: 'Net worth high–low', value: '-networth' },
        { title: 'Net worth low–high', value: 'networth' },
        { title: 'Institution A–Z', value: 'bank' },
      ],
    };
  },
  computed: {
    netWorth(): number {
      return this.accounts.reduce((total: number, account: AccountLike) => total + netWorthContribution(account), 0);
    },
    typeOptions(): Array<{ title: string; value: string }> {
      return [
        { title: 'All groups', value: 'all' },
        ...ACCOUNT_GROUPS.map((group) => ({ title: group.label, value: group.key as string })),
      ];
    },
    visibleGroups(): GroupModel[] {
      const filtered = filterAccounts(this.accounts, this.search, this.typeFilter as AccountGroupKey);
      const sorted = sortAccounts(filtered, this.sortBy as AccountSort);

      if (this.groupBy === 'institution') {
        return groupByInstitution(sorted).map((group) => ({
          key: `bank:${group.bank}`,
          label: group.bank,
          icon: 'mdi-bank',
          bank: group.bank,
          canAddSubaccount: group.bank !== NO_INSTITUTION,
          // Mixed types are the point of this view, so name them.
          meta: `${group.accounts.length} account${group.accounts.length === 1 ? '' : 's'} · ${
            [...new Set(group.accounts.map((account) => accountTypeLabel(account.account_type)))].join(' · ')}`,
          subtotal: group.subtotal,
          cards: group.accounts.map((account) => this.toCard(account)),
        }));
      }

      return groupAccounts(sorted).map((group) => ({
        key: group.key,
        label: group.label,
        icon: GROUP_ICONS[group.key],
        bank: '',
        canAddSubaccount: false,
        meta: `${group.accounts.length} account${group.accounts.length === 1 ? '' : 's'}`,
        subtotal: group.subtotal,
        cards: group.accounts.map((account) => this.toCard(account)),
      }));
    },
  },
  mounted() {
    const session = getStoredSession();
    if (session?.user?.username) {
      this.userData = session;
      this.loadAccounts();
    } else {
      this.loading = false;
    }
  },
  methods: {
    async loadAccounts(): Promise<void> {
      const username = this.userData?.user?.username;
      if (!username) return;
      this.loading = true;
      this.loadError = '';
      try {
        const response = await axios.get(`/accounts/details/${username}/0`);
        this.accounts = Array.isArray(response.data) ? response.data : [];
      } catch (error: any) {
        this.loadError = error?.response?.data?.error || 'Please check your connection and try again.';
      } finally {
        this.loading = false;
      }
    },

    clearFilters(): void {
      this.search = '';
      this.groupBy = 'institution';
      this.typeFilter = 'all';
      this.sortBy = 'name';
    },

    goToDashboard(): void {
      this.$router.push('/');
    },

    openAddAccount(): void {
      (this.$refs.accountDialog as any)?.openCreate();
    },

    /** Add another account at a bank the user already has, with it pre-filled. */
    openAddSubaccount(bank: string): void {
      (this.$refs.accountDialog as any)?.openCreate({ bank });
    },

    openEditAccount(id: number): void {
      const account = this.accounts.find((item: AccountLike) => item.id === id);
      if (account) (this.$refs.accountDialog as any)?.openEdit(account);
    },

    // Refetch instead of patching the list: the API recomputes card balances
    // when a limit changes, and deletion can remove a whole group.
    handleAccountSaved(): void {
      this.loadAccounts();
    },

    handleAccountDeleted(): void {
      this.loadAccounts();
    },

    formatMoney(value: number): string {
      return `$${toMoneyNumber(value).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },

    balanceLabel(account: AccountLike): string {
      const group = groupKeyFor(account.account_type);
      if (group === 'credit') return 'Available credit';
      if (group === 'loans') return 'Amount owed';
      return 'Balance';
    },

    toCard(account: AccountLike): CardModel {
      const groupKey = groupKeyFor(account.account_type);
      const utilization = creditUtilization(account);
      const badge = healthBadge(account);
      const limit = toMoneyNumber(account.credit_limit);
      return {
        id: account.id,
        name: account.account_name,
        // Cash has no institution, so keep whatever label it was given.
        bank: account.institution_name || account.bank || NO_INSTITUTION,
        typeLabel: accountTypeLabel(account.account_type),
        groupKey,
        icon: GROUP_ICONS[groupKey],
        badge,
        usage:
          utilization === null || limit <= 0
            ? null
            : {
                percent: Math.round(utilization * 100),
                used: limit - toMoneyNumber(account.total),
                limit,
                tone: badge?.tone ?? 'good',
              },
        balanceLabel: this.balanceLabel(account),
        balance: toMoneyNumber(account.total),
        netWorth: netWorthContribution(account),
      };
    },
  },
};
</script>

<style scoped>
.accounts-empty {
  align-items: center;
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  padding: 48px 24px;
  text-align: center;
}

.accounts-empty__link {
  background: none;
  border: 0;
  color: #2e7d32;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 600;
  margin-top: 0.75rem;
  text-decoration: underline;
}

.accounts-view-button {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 9999px;
  color: var(--bb-text-muted, #6b7280);
  cursor: pointer;
  display: inline-flex;
  height: 32px;
  justify-content: center;
  width: 32px;
}

@media (max-width: 640px) {
  .accounts-view-button {
    height: 44px;
    width: 44px;
  }
}

.accounts-view-button.is-active {
  background: var(--bb-surface, #ffffff);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.1);
  color: #2e7d32;
}

.accounts-group-header {
  align-items: center;
  background: var(--bb-surface-soft, #f9fafb);
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 16px 20px;
}

.accounts-bank-logo {
    display: block;
    flex-shrink: 0;
    height: 2rem;
    width: 2rem;
}

/* The institution header's logo is the subject of the row, so it leads. */
.accounts-bank-logo--lead {
    height: 2.5rem;
    width: 2.5rem;
}

.accounts-group-icon {
  align-items: center;
  border-radius: 12px;
  display: inline-flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  width: 40px;
}

.accounts-group-icon.is-cash { background: #2563eb; }
.accounts-group-icon.is-savings { background: #059669; }
.accounts-group-icon.is-investments { background: #7c3aed; }
.accounts-group-icon.is-credit { background: #ea580c; }
.accounts-group-icon.is-loans { background: #d97706; }
.accounts-group-icon.is-other { background: #6b7280; }

.accounts-list {
  display: flex;
  flex-direction: column;
}

.accounts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}

.accounts-card {
  align-items: center;
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 16px;
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 16px;
  margin-top: 0;
  transition: box-shadow 0.2s ease;
}

.accounts-card + .accounts-card {
  margin-top: 24px;
  border-top: 1px solid var(--bb-border-soft, #f3f4f6);
}

.accounts-card__edit {
  flex-shrink: 0;
}

.accounts-card:hover {
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.accounts-card__head {
  align-items: center;
  display: flex;
  flex: 1 1 auto;
  gap: 12px;
  min-width: 0;
}

.accounts-card__figures {
  display: flex;
  flex-shrink: 0;
  gap: 32px;
  /* Both columns right-aligned so values line up down the list. */
  text-align: right;
}

/* Fixed column width in the list view only, so values line up down the list;
   grid cards are too narrow for it. */
.accounts-list .accounts-card__figures>div {
  flex: 0 0 8rem;
}

.accounts-grid .accounts-card {
  align-items: stretch;
  flex-direction: column;
  position: relative;
}

/* In a grid card the action goes to the corner instead of a bottom row. */
.accounts-grid .accounts-card__edit {
  position: absolute;
  right: 8px;
  top: 8px;
}

.accounts-grid .accounts-card__head {
  align-items: flex-start;
  padding-right: 2.5rem;
}

.accounts-grid .accounts-card__figures {
  gap: 16px;
  justify-content: space-between;
}

.accounts-figure-label {
  color: #9ca3af;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin-bottom: 2px;
  text-transform: uppercase;
  white-space: nowrap;
}

.accounts-badge {
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  white-space: nowrap;
}

.accounts-badge.is-good { background: #dcfce7; color: #166534; }
.accounts-badge.is-warn { background: #fef3c7; color: #92400e; }
.accounts-badge.is-bad { background: #fee2e2; color: #991b1b; }

.accounts-usage {
  background: #e5e7eb;
  border-radius: 9999px;
  height: 6px;
  margin: 8px 0 4px;
  overflow: hidden;
}

.accounts-usage__bar {
  border-radius: 9999px;
  display: block;
  height: 100%;
}

.accounts-usage__bar.is-good { background: #22c55e; }
.accounts-usage__bar.is-warn { background: #f59e0b; }
.accounts-usage__bar.is-bad { background: #ef4444; }

@media (max-width: 900px) {
  .accounts-card {
    align-items: stretch;
    flex-direction: column;
  }

  .accounts-card__figures {
    justify-content: space-between;
  }
}

@media (max-width: 640px) {
  .accounts-group-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .accounts-group-header > div:first-child {
    width: 100%;
  }

  .accounts-group-header h2 {
    overflow-wrap: anywhere;
    overflow: visible;
    white-space: normal;
  }

  .accounts-group-header > div:last-child {
    justify-content: space-between;
    width: 100%;
  }
}
</style>

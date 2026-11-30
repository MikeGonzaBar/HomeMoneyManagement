<template>
  <div class="bg-gray-50 text-gray-900 font-sans antialiased">
    <AppHeader :userData="userData" />

    <main id="main-content" tabindex="-1" class="w-full">
      <h1 class="sr-only">Dashboard</h1>
      <div class="px-4 sm:px-6 py-6">
        <!-- Still loading: never flash zeros or onboarding while a fetch is in flight. -->
        <section v-if="stage === 'loading'" class="dashboard-panel dashboard-state-card" aria-live="polite">
          <v-progress-circular indeterminate color="primary" size="40" />
          <div>
            <h2 class="dashboard-section-title">Loading your dashboard</h2>
            <p class="text-sm text-gray-500">Fetching your accounts and transactions…</p>
          </div>
        </section>

        <!-- A failed accounts fetch must not look like an empty account list. -->
        <section v-else-if="stage === 'error'" class="dashboard-panel dashboard-state-card" role="alert">
          <v-icon size="40" color="error">mdi-alert-circle-outline</v-icon>
          <div>
            <h2 class="dashboard-section-title">We could not load your accounts</h2>
            <p class="text-sm text-gray-500">
              {{ accountsError || 'Please check your connection and try again.' }}
            </p>
          </div>
          <button type="button" class="bb-button bb-button-primary" @click="getAccounts(true)">Try again</button>
        </section>

        <!-- Fresh user: exactly one primary CTA. Everything else is hidden. -->
        <template v-else-if="stage === 'no-accounts'">
          <DashboardOnboarding stage="no-accounts" @addAccount="openAddAccount"
            @addTransaction="openAddTransaction" @importStatement="handleImportStatement" />
          <DashboardUploadPanel v-if="showUploadPanel" ref="uploadPanel" class="mt-6" :userData="userData"
            @statementProcessed="handleStatementProcessed" @uploadError="handleUploadError" />
        </template>

        <!-- Account exists: next step plus the summary, or the full dashboard. -->
        <template v-else>
          <DashboardOnboarding v-if="stage === 'no-transactions'" stage="no-transactions" class="mb-6"
            @addAccount="openAddAccount" @addTransaction="openAddTransaction"
            @importStatement="handleImportStatement" />

          <DashboardKpis :snapshot="snapshot" :month-label="monthLabel" :show-flow="monthFlowVisible" />

          <!-- A configured budget or recurring rule is real data: keep it visible
               in no-transactions instead of hiding a feature the user set up. -->
          <section v-if="budgetVisible || dueVisible" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <DashboardBudgetSnapshot v-if="budgetVisible" :summary="budgetSummary" />
            <DashboardUpcoming v-if="dueVisible" :items="dueSoon" />
          </section>

          <!-- Main Layout -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <!-- Left Column: Accounts and Transactions -->
            <div class="lg:col-span-8 space-y-8">
              <!-- Accounts Section -->
              <section>
                <div class="dashboard-section-header px-1">
                  <h2 class="dashboard-section-title">My Accounts</h2>
                  <div class="flex items-center gap-2">
                    <router-link to="/accounts" class="bb-button bb-button-secondary">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 6h16M4 12h16M4 18h10" stroke-linecap="round" stroke-linejoin="round"
                          stroke-width="2"></path>
                      </svg>
                      View all
                    </router-link>
                    <button v-if="accounts.length > 0" class="bb-button bb-button-secondary"
                      @click="openAddAccount">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                      </svg>
                      Add Account
                    </button>
                  </div>
                </div>
                <div class="custom-scrollbar">
                  <AccountSummary ref="accountSummary" :userData="userData" @accountSelected="handleAccountSelected"
                    @allAccountSelected="handleAllAccountSelected" @accountsModified="handleAccountsModified"
                    @requestAddAccount="openAddAccount" />
                </div>
              </section>

              <!-- Transaction History Section. Hidden until there are
                   transactions, which also removes the empty pagination footer.
                   A fetch error keeps the panel and shows an inline retry. -->
              <section v-if="tableVisible || transactionsState === 'error'"
                class="dashboard-panel overflow-hidden mt-6">
                <div class="dashboard-panel-header dashboard-history-header">
                  <h2 class="dashboard-section-title">Transaction History</h2>
                  <div class="dashboard-history-toolbar">
                      <input v-model="searchQuery"
                        aria-label="Search transaction history"
                        class="bb-input-control with-leading-icon h-11 w-40 md:w-64"
                        placeholder="Search..." type="text" />
                      <div class="dashboard-history-actions">
                      <a href="/transactions" class="bb-button bb-button-secondary">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M4 6h16M4 12h16M4 18h10" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                        </svg> View all
                      </a>
                      <button class="bb-button bb-button-secondary" @click="handleImportStatement">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                        </svg> Import Statement
                      </button>
                      <button class="bb-button bb-button-primary" @click="openAddTransaction">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                        </svg> New Transaction
                      </button>
                      </div>
                    </div>
                </div>
                <div class="p-4">
                  <div v-if="transactionsState === 'error'" class="dashboard-inline-error" role="alert">
                    <div>
                      <p class="font-semibold text-gray-900 mb-1">We could not load your transactions</p>
                      <p class="text-sm text-gray-500 mb-0">
                        {{ transactionsError || 'Please check your connection and try again.' }}
                      </p>
                    </div>
                    <button type="button" class="bb-button bb-button-secondary" @click="getTransactions(true)">
                      Try again
                    </button>
                  </div>
                  <TableData v-else :transactions="filteredTransactions" :accounts="accounts" :has-accounts="accounts.length > 0"
                    :search-query="searchQuery" @clearSearch="searchQuery = ''"
                    @create="openAddTransaction" @edit="openEditTransaction" @delete="openDeleteTransaction"
                    @createAccount="openAddAccount" />
                </div>
              </section>
            </div>

            <!-- Right Column: Analytics & Widget -->
            <aside class="lg:col-span-4 space-y-8">
              <!-- Spending Analysis Widget -->
              <section v-if="analyticsVisible" class="dashboard-panel dashboard-analysis-panel">
                <div class="dashboard-analysis-header">
                  <h2 id="spending-categories-heading" ref="spendingCategoriesHeading" tabindex="-1"
                    class="dashboard-section-title">Spending Categories</h2>
                </div>
                <div class="dashboard-analysis-body">
                  <PieChart :transactions="transactions" />
                </div>
              </section>

              <!-- Bank Statement Upload Widget -->
              <DashboardUploadPanel ref="uploadPanel" :userData="userData"
                @statementProcessed="handleStatementProcessed" @uploadError="handleUploadError" />
            </aside>
          </div>

          <!-- Financial Performance Chart -->
          <section v-if="analyticsVisible" class="dashboard-panel financial-performance-panel mt-8 w-full">
            <div class="dashboard-panel-header compact financial-performance-header">
              <div>
                <h2 class="dashboard-section-title">Income and spending</h2>
                <p class="text-sm text-gray-500">Where your money came from and where it went</p>
              </div>
              <v-select v-model="chartPeriod" :items="chartPeriodOptions" density="compact" variant="outlined"
                rounded="lg" hide-details aria-label="Chart period"
                class="chart-period-select financial-period-select shrink-0 text-sm"></v-select>
            </div>
            <Projections :transactions="transactions" :accounts="accounts" />
          </section>
        </template>
      </div>
    </main>

    <v-dialog v-model="statementImportOpen" max-width="720" aria-labelledby="statement-import-title">
      <v-card rounded="xl">
        <v-card-title class="dashboard-import-title">
          <div>
            <h2 id="statement-import-title" class="dashboard-section-title">Import bank statement</h2>
            <p class="text-sm text-gray-500 mb-0">Upload a PDF to detect transactions automatically.</p>
          </div>
          <v-btn icon="mdi-close" variant="text" aria-label="Close statement import" @click="statementImportOpen = false" />
        </v-card-title>
        <v-card-text class="pa-6 pt-2">
          <BankStatementUpload :userData="userData" @statementProcessed="handleStatementProcessed"
            @uploadError="handleUploadError" />
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Shared dialogs are owned by the page, so onboarding and the table open
         exactly the same form. -->
    <AccountDialog ref="accountDialog" :username="userData?.user?.username || ''" @saved="handleAccountSaved"
      @deleted="handleAccountDeleted" />
    <TransactionDialog ref="transactionDialog" :accounts="accounts" :username="userData?.user?.username || ''"
      @saved="handleTransactionSaved" @deleted="handleTransactionDeleted" @requestAddAccount="openAddAccount" />
  </div>
</template>

<script lang="ts">
import AccountSummary from '@/components/AccountSummary.vue'
import AccountDialog from '@/components/AccountDialog.vue'
import TransactionDialog from '@/components/TransactionDialog.vue'
import TableData from '@/components/TableData.vue'
import PieChart from '@/components/PieChart.vue'
import Projections from '@/components/Projections.vue'
import AppHeader from '@/components/AppHeader.vue'
import BankStatementUpload from '@/components/BankStatementUpload.vue'
import DashboardKpis from '@/components/DashboardKpis.vue'
import DashboardBudgetSnapshot from '@/components/DashboardBudgetSnapshot.vue'
import DashboardUpcoming from '@/components/DashboardUpcoming.vue'
import DashboardOnboarding from '@/components/DashboardOnboarding.vue'
import DashboardUploadPanel from '@/components/DashboardUploadPanel.vue'
import axios, { getAllPages } from '@/services/api'
import { trackBankStatement } from '@/services/bankStatementTracking'
import { monthLocalKey, todayLocalISO } from '@/services/calendarDate'
import { dashboardSnapshot } from '@/services/accountGroups'
import { filterAndOrderTransactions } from '@/services/transactionOrder'
import type { DashboardSnapshot, FlowTransaction, SnapshotAccount } from '@/services/accountGroups'
import {
  dashboardStage,
  showAnalytics,
  showBudgetPanel,
  showDuePanel,
  showMonthFlow,
  showTransactionTable,
} from '@/services/onboarding'
import type { DashboardStage, LoadState } from '@/services/onboarding'

interface AccountSummaryRef {
  accountTotalUpdated: () => void;
}

interface Account {
  id: number;
  account_type: string;
  bank: string;
  total: number;
  account_name: string;
}

interface Transaction {
  id: number;
  transaction_type: string;
  category: string;
  date: string;
  title: string;
  total: number;
  owner_id: string;
  account_id: string;
  from_account_id?: string;
  to_account_id?: string;
}

interface Data {
  accountSelected: null | Account;
  transactions: Transaction[];
  accounts: Account[];
  accountsState: LoadState;
  transactionsState: LoadState;
  accountsError: string;
  transactionsError: string;
  searchQuery: string;
  chartPeriod: string;
  chartPeriodOptions: Array<{ title: string; value: string }>;
  budgetSummary: any;
  dueSoon: any[];
  openedReviewBatchId: string | null;
  statementImportOpen: boolean;
  showUploadPanel: boolean;
  dashboardFocusTarget: 'spending-categories' | 'statement-upload' | '';
}

export default {
  name: 'MainPage',
  components: {
    AccountSummary,
    AccountDialog,
    TransactionDialog,
    TableData,
    PieChart,
    Projections,
    BankStatementUpload,
    AppHeader,
    DashboardKpis,
    DashboardBudgetSnapshot,
    DashboardUpcoming,
    DashboardOnboarding,
    DashboardUploadPanel,
  },
  props: {
    userData: {
      type: Object,
      required: true
    }
  },
  data(): Data {
    return {
      accountSelected: null,
      transactions: [],
      accounts: [],
      accountsState: 'loading',
      transactionsState: 'loading',
      accountsError: '',
      transactionsError: '',
      searchQuery: '',
      chartPeriod: '12',
      chartPeriodOptions: [
        { title: 'Last 12 Months', value: '12' },
        { title: 'Last 6 Months', value: '6' },
        { title: 'Year to Date', value: 'ytd' }
      ],
      budgetSummary: { overall: null, over_budget: [], warnings: [], categories: [] },
      dueSoon: [],
      openedReviewBatchId: null,
      statementImportOpen: false,
      showUploadPanel: false,
      dashboardFocusTarget: '',
    }
  },
  computed: {
    /**
     * The one stage decision. Loading, fetch error, no accounts, no
     * transactions or the full dashboard — never inferred from array length
     * alone. See services/onboarding.ts.
     */
    stage(): DashboardStage {
      return dashboardStage({
        accountsState: (this as any).accountsState,
        transactionsState: (this as any).transactionsState,
        accountCount: (this as any).accounts.length,
        transactionCount: (this as any).transactions.length,
        accountFilterActive: (this as any).accountSelected !== null,
      });
    },
    monthFlowVisible(): boolean {
      return showMonthFlow((this as any).stage);
    },
    tableVisible(): boolean {
      return showTransactionTable((this as any).stage, (this as any).transactionsState);
    },
    analyticsVisible(): boolean {
      return showAnalytics((this as any).stage);
    },
    hasBudgetData(): boolean {
      const summary = (this as any).budgetSummary;
      return Boolean(
        summary?.overall
        || summary?.over_budget?.length
        || summary?.categories?.length
      );
    },
    hasDueItems(): boolean {
      return (this as any).dueSoon.length > 0;
    },
    budgetVisible(): boolean {
      return showBudgetPanel((this as any).stage, (this as any).hasBudgetData)
        && !(this as any).userData?.user?.hide_budget_snapshot;
    },
    dueVisible(): boolean {
      return showDuePanel((this as any).stage, (this as any).hasDueItems)
        && !(this as any).userData?.user?.hide_due_soon;
    },
    /**
     * The top area's numbers. One call into the shared, tested rules so the
     * dashboard can never disagree with the Accounts page about net worth.
     */
    snapshot(): DashboardSnapshot {
      return dashboardSnapshot(
        (this as any).accounts as SnapshotAccount[],
        (this as any).transactions as FlowTransaction[],
      );
    },
    monthLabel(): string {
      return new Date().toLocaleDateString('en-US', { month: 'long' });
    },
    filteredTransactions(): Transaction[] {
      return filterAndOrderTransactions(
        (this as any).transactions as Transaction[],
        (this as any).searchQuery,
      );
    }
  },
  watch: {
    stage() {
      (this as any).$nextTick(() => (this as any).focusRequestedDashboardTarget());
    },
    showUploadPanel() {
      (this as any).$nextTick(() => (this as any).focusRequestedDashboardTarget());
    },
  },
  mounted() {
    const focusTarget = (this as any).$route.query.focus;
    if (focusTarget === 'spending-categories' || focusTarget === 'statement-upload') {
      (this as any).dashboardFocusTarget = focusTarget;
      if (focusTarget === 'statement-upload') (this as any).showUploadPanel = true;
      (this as any).$nextTick(() => (this as any).focusRequestedDashboardTarget());
    }
    (this as any).getAccounts();
    (this as any).getTransactions();
    (this as any).getBudgetSummary();
    (this as any).getDueSoon();
  },
  methods: {
    focusRequestedDashboardTarget() {
      const target = (this as any).dashboardFocusTarget;
      if (!target) return;

      if (target === 'spending-categories') {
        const heading = (this as any).$refs.spendingCategoriesHeading as HTMLElement | undefined;
        if (!heading) return;
        heading.focus();
      } else {
        const panel = (this as any).$refs.uploadPanel;
        if (!panel?.focusHeading) return;
        panel.focusHeading();
      }

      (this as any).dashboardFocusTarget = '';
    },
    // ---- Dialog hosts -----------------------------------------------------

    openAddAccount() {
      ((this as any).$refs.accountDialog as any)?.openCreate();
    },
    openAddTransaction() {
      ((this as any).$refs.transactionDialog as any)?.openCreate();
    },
    openEditTransaction(item: Transaction) {
      ((this as any).$refs.transactionDialog as any)?.openEdit(item);
    },
    openDeleteTransaction(item: Transaction) {
      ((this as any).$refs.transactionDialog as any)?.openDelete(item);
    },
    handleImportStatement() {
      // In no-accounts the upload panel is hidden until this secondary action.
      // In later stages it is already on the page, so bring it into view.
      (this as any).showUploadPanel = true;
      if ((this as any).stage === 'no-accounts') return;
      (this as any).$nextTick(() => {
        const panel = (this as any).$refs.uploadPanel;
        panel?.$el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      });
    },
    handleAccountSaved() {
      (this as any).getAccounts();
      (this as any).getTransactions();
      (this as any).refreshAccountSummary();
    },
    handleAccountDeleted() {
      (this as any).getAccounts();
      (this as any).getTransactions();
      (this as any).refreshAccountSummary();
    },
    handleTransactionSaved() {
      (this as any).getTransactions();
      (this as any).getAccounts();
      (this as any).getBudgetSummary();
      (this as any).getDueSoon();
      (this as any).refreshAccountSummary();
    },
    handleTransactionDeleted() {
      (this as any).getTransactions();
      (this as any).getAccounts();
      (this as any).getBudgetSummary();
      (this as any).refreshAccountSummary();
    },
    refreshAccountSummary() {
      ((this as any).$refs.accountSummary as AccountSummaryRef | undefined)?.accountTotalUpdated?.();
    },

    // ---- Account filter ---------------------------------------------------

    handleAllAccountSelected() {
      (this as any).accountSelected = null;
      (this as any).getTransactions();
    },
    handleAccountSelected(acc: Account) {
      (this as any).accountSelected = acc;
      (this as any).getTransactions();
    },
    handleAccountsModified(accs: Array<Account>) {
      (this as any).accounts = accs;
    },

    // ---- Data -------------------------------------------------------------

    /**
     * `showLoading` is only for the first load and explicit retries. Filter and
     * mutation refreshes keep the current stage so the page does not flash a
     * loading card on every account click.
     */
    getTransactions(showLoading = false) {
      if (showLoading) (this as any).transactionsState = 'loading';
      (this as any).transactionsError = '';
      const accountId = (this as any).accountSelected === null
        ? '0'
        : (this as any).accountSelected.id;
      getAllPages<Transaction>(
        `/transactions/retrieve/${(this as any).userData.user.username}/${accountId}/0/0`,
        (data) => data.results,
      )
        .then((transactions) => {
          (this as any).transactions = transactions;
          (this as any).transactionsState = 'ready';
        })
        .catch((error) => {
          (this as any).transactionsError = error?.response?.data?.error
            || 'Could not load your transactions.';
          (this as any).transactionsState = 'error';
        });
    },
    getAccounts(showLoading = false) {
      if (showLoading) (this as any).accountsState = 'loading';
      (this as any).accountsError = '';
      axios.get(`/accounts/details/${(this as any).userData.user.username}/0`)
        .then((response) => {
          (this as any).accounts = response.data;
          (this as any).accountsState = 'ready';
          (this as any).redirectLegacyReviewLink();
        })
        .catch((error) => {
          (this as any).accountsError = error?.response?.data?.error
            || 'Could not load your accounts.';
          (this as any).accountsState = 'error';
        });
    },
    redirectLegacyReviewLink() {
      const reviewBatch = (this as any).$route?.query?.reviewBatch;
      if (!reviewBatch || (this as any).openedReviewBatchId === reviewBatch) return;
      (this as any).openedReviewBatchId = reviewBatch;
      (this as any).$router.push({ path: `/statements/${reviewBatch}/review` });
    },
    getBudgetSummary() {
      axios.get('/budgets/summary/', { params: { month: monthLocalKey() } })
        .then((response) => {
          (this as any).budgetSummary = response.data;
        })
        .catch((error) => console.log('ERROR fetching budget summary:', error));
    },
    getDueSoon() {
      const through = new Date();
      through.setDate(through.getDate() + 3);
      axios.get('/recurring-transactions/due/', { params: { through: todayLocalISO(through) } })
        .then((response) => {
          (this as any).dueSoon = (response.data || []).filter((item: any) => item.status === 'due');
        })
        .catch((error) => console.log('ERROR fetching due recurring transactions:', error));
    },
    handleStatementProcessed(bankStatementData: any) {
      (this as any).statementImportOpen = false;
      if (bankStatementData.status === 'uploaded') {
        trackBankStatement({
          id: bankStatementData.file_details.id,
          filename: bankStatementData.file_details.filename,
        });
      } else if (bankStatementData.review_batch_id) {
        (this as any).$router.push({ path: `/statements/${bankStatementData.review_batch_id}/review` });
      }
    },
    handleUploadError(errorMessage: string) {
      console.error('Upload error:', errorMessage);
      alert(`Upload Error: ${errorMessage}`);
    }
  }
}
</script>

<style scoped>
.dashboard-panel {
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

/* Loading and fetch-error cards: one compact row, not a dashboard skeleton. */
.dashboard-state-card {
  align-items: center;
  display: flex;
  gap: 1.25rem;
  padding: 1.5rem;
}

.dashboard-state-card > div {
  flex: 1 1 auto;
  min-width: 0;
}

.dashboard-inline-error {
  align-items: center;
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px dashed var(--bb-border-strong, #e5e7eb);
  border-radius: 0.875rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
  padding: 1.25rem;
}

.dashboard-section-header,
.dashboard-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.dashboard-history-header {
  align-items: flex-start;
}

.dashboard-history-toolbar {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: flex-end;
  min-width: 0;
}

.dashboard-history-toolbar > input {
  flex: 1 1 12rem;
  min-width: 0;
}

.dashboard-history-actions {
  align-items: center;
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
}

.dashboard-panel-header {
  flex-wrap: wrap;
  border-bottom: 1px solid var(--bb-border-soft, #f3f4f6);
  margin-bottom: 0;
  padding: 1.5rem;
}

.dashboard-panel-header.compact {
  border-bottom: 0;
  margin-bottom: 1.5rem;
  padding: 0;
}

.dashboard-analysis-panel {
  padding: 1rem;
}

.dashboard-analysis-header {
  padding: 0.5rem 0.5rem 1rem;
}

.dashboard-analysis-body {
  padding: 0.25rem;
}

.dashboard-analysis-body :deep(.chart-container) {
  gap: 1rem;
}

.dashboard-analysis-body :deep(.chart-section) {
  flex: 1 1 0;
  min-width: 0;
}

.dashboard-transaction-actions,
.dashboard-import-title {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.dashboard-import-title {
  justify-content: space-between;
  padding: 1.5rem;
}

.financial-performance-panel {
  padding: 1.5rem;
}

.dashboard-panel-header.compact.financial-performance-header {
  align-items: flex-start;
  gap: 1.5rem;
  padding: 0.25rem 0.25rem 1.25rem;
}

.financial-period-select {
  margin-top: 0.125rem;
}

.financial-period-select :deep(.v-field) {
  background: var(--bb-surface, #ffffff);
  border-radius: 0.75rem;
  min-height: 2.75rem;
}

.financial-period-select :deep(.v-field__input) {
  font-size: 0.875rem;
  font-weight: 600;
  min-height: 2.75rem;
  padding-bottom: 0;
  padding-left: 1rem;
  padding-top: 0;
}

.financial-period-select :deep(.v-field__append-inner) {
  padding-top: 0.625rem;
}

@media (min-width: 1024px) {
  .dashboard-analysis-panel {
    padding: 1.25rem;
  }

  .dashboard-analysis-header {
    padding: 0.75rem 0.75rem 1.25rem;
  }

  .dashboard-analysis-body {
    padding: 0.25rem;
  }

  .financial-performance-panel {
    padding: 2rem;
  }

  .dashboard-panel-header.compact.financial-performance-header {
    padding: 0.25rem 0.5rem 1.5rem;
  }
}

.dashboard-section-title {
  color: var(--bb-text-strong, #1f2937);
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.5rem;
  margin: 0;
}

.chart-period-select {
  width: fit-content;
  max-width: 180px;
}

.chart-period-select :deep(.v-field) {
  min-width: 0;
}

@media (max-width: 640px) {
  .dashboard-history-header {
    flex-direction: column;
  }

  .dashboard-history-toolbar {
    align-items: stretch;
    width: 100%;
  }

  .dashboard-history-toolbar > input {
    flex: 1 1 100%;
    width: 100%;
  }

  .dashboard-history-actions {
    justify-content: flex-start;
    width: 100%;
  }

  .dashboard-state-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .dashboard-analysis-body :deep(.chart-container) {
    flex-direction: column;
  }

  .dashboard-analysis-body :deep(.chart-section) {
    min-width: 100%;
  }

  .financial-period-select {
    margin-top: 0;
    max-width: none;
    width: 100%;
  }
}
</style>

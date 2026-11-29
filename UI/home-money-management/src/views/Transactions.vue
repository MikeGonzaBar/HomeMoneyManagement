<template>
  <div class="bg-gray-50 text-gray-900 font-sans antialiased">
    <AppHeader :userData="userData" />

    <main id="main-content" tabindex="-1" class="w-full">
      <div class="px-4 sm:px-6 py-6">
        <!-- Page Title and Toolbar -->
        <div class="flex flex-col gap-1 mb-6">
          <div class="flex flex-wrap items-center gap-3">
            <div class="flex-1 min-w-0">
              <h1 class="text-gray-900 text-3xl font-bold tracking-tight">Transactions</h1>
              <p class="text-gray-500 text-base">Keep track of your spending and earnings across all connected accounts.</p>
            </div>
            <!-- Page toolbar: search and export live here so the shared
                 header keeps enough room for navigation at every width -->
            <div class="flex items-center gap-3 flex-wrap">
              <label class="bb-input-shell flex h-10 flex-1 min-w-56 max-w-64">
                <span class="text-gray-400 flex items-center justify-center pl-4">
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                  </svg>
                </span>
                <input v-model="searchQuery" type="text" aria-label="Search transactions"
                  class="bb-input-control flex w-full min-w-0 flex-1 resize-none overflow-hidden px-4 pl-2"
                  placeholder="Search transactions..." />
              </label>
              <button class="bb-button bb-button-primary min-w-[100px]" @click="openCreate">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                </svg>
                <span>New Transaction</span>
              </button>
              <button class="bb-button bb-button-secondary min-w-[100px]"
                aria-label="Export all matching transactions as CSV"
                @click="exportTransactions">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path>
                </svg>
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Filter Ribbon -->
        <div class="transactions-filter-panel mb-6">
          <div class="filter-heading">
            <span class="filter-heading-icon">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path>
              </svg>
            </span>
            <span class="text-sm font-semibold uppercase tracking-wider">Filters</span>
          </div>
          <div class="filter-controls">
            <v-select v-model="filterAccount" :items="accountFilterOptions" item-title="title" item-value="value" label="Account"
              density="compact" variant="outlined" rounded="lg" hide-details class="filter-select"></v-select>
            <v-select v-model="filterCategory" :items="categoryFilterOptions" item-title="title" item-value="value" label="Category"
              density="compact" variant="outlined" rounded="lg" hide-details class="filter-select"></v-select>
            <v-select v-model="filterPeriod" :items="periodOptions" item-title="title" item-value="value" label="Date range"
              density="compact" variant="outlined" rounded="lg" hide-details class="filter-select"></v-select>
          </div>
          <div v-if="statementBatch" class="filter-statement-chip" role="group"
            :aria-label="`Statement scope: ${statementBatchFilename || statementBatch}`">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            <span>Statement: {{ statementBatchFilename || `#${statementBatch}` }}</span>
            <button type="button" class="filter-chip-remove" aria-label="Remove statement filter"
              @click="clearStatementScope">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          <button v-if="statementBatch" class="bb-button bb-button-secondary filter-view-all-button"
            @click="viewAllTransactions">
            <span>View all transactions</span>
          </button>
          <button class="bb-button bb-button-secondary filter-reset-button" @click="resetFilters">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            <span>Reset Filters</span>
          </button>
        </div>

        <!-- Transactions list: cards on phones so the signed amount is visible
             without horizontal scrolling; the full table returns wider screens. -->
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-6">
          <div v-if="$vuetify.display.smAndDown" class="mobile-transaction-wrap">
            <div v-if="paginatedTransactions.length === 0" class="mobile-empty-state">
              <p class="font-semibold text-gray-700">No transactions found</p>
              <p v-if="statementBatch" class="text-sm mt-1">
                The statement scope ({{ statementBatchFilename || `#${statementBatch}` }})
                and the current filters match nothing. Remove the statement
                filter or reset filters to see more.
              </p>
              <p v-else class="text-sm mt-1">Try adjusting the active filters or search query.</p>
              <button v-if="searchQuery" type="button" class="bb-button bb-button-secondary mt-4"
                @click="searchQuery = ''">Clear search</button>
            </div>
            <article v-for="t in paginatedTransactions" :key="t.id" class="mobile-transaction-card">
              <div class="mobile-transaction-row">
                <div class="mobile-transaction-main">
                  <h2 class="mobile-transaction-title">{{ t.title }}</h2>
                  <p class="mobile-transaction-date">{{ formatDate(t.date) }}</p>
                </div>
                <div class="mobile-transaction-amount"
                  :class="t.transaction_type === 'Income' ? 'text-income' : t.transaction_type === 'Expense' ? 'text-expense' : 'text-gray-700'"
                  :aria-label="`Amount ${signedAmount(t)}`">
                  {{ tableAmount(t) }}
                </div>
              </div>
              <button type="button" class="mobile-transaction-disclosure"
                @click="expandedId = expandedId === t.id ? null : t.id"
                :aria-expanded="expandedId === t.id"
                :aria-controls="`transaction-details-${t.id}`"
                :aria-label="expandedId === t.id
                  ? `Hide details for ${transactionIdentityLabel(t)}`
                  : `Show details for ${transactionIdentityLabel(t)}`">
                {{ expandedId === t.id ? 'Hide details' : 'Show details' }}
              </button>
              <div v-show="expandedId === t.id" :id="`transaction-details-${t.id}`" class="mobile-transaction-details">
                <p class="mobile-transaction-meta">
                  <span>{{ t.category }}</span> · <span>{{ getAccountName(t) }}</span>
                </p>
                <div class="mobile-transaction-actions">
                  <button type="button" class="bb-row-action" @click="openEdit(t)"
                    :aria-label="transactionActionLabel(t, 'Edit')" :title="transactionActionLabel(t, 'Edit')">
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                  </button>
                  <button type="button" class="bb-row-action bb-row-action-danger" @click="openDelete(t)"
                    :aria-label="transactionActionLabel(t, 'Delete')" :title="transactionActionLabel(t, 'Delete')">
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          </div>
          <div v-else>
            <div class="bb-phone-table-scroll overflow-x-auto">
              <table class="bb-phone-min-table w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50 border-b border-gray-100">
                  <th
                    class="px-6 py-4 text-gray-500 text-xs font-bold uppercase tracking-widest cursor-pointer hover:text-brand-primary"
                    @click="sortBy = sortBy === 'date' ? '-date' : 'date'">Date</th>
                  <th
                    class="px-6 py-4 text-gray-500 text-xs font-bold uppercase tracking-widest cursor-pointer hover:text-brand-primary"
                    @click="sortBy = sortBy === 'title' ? '-title' : 'title'">Description</th>
                  <th class="px-6 py-4 text-gray-500 text-xs font-bold uppercase tracking-widest">Category</th>
                  <th class="px-6 py-4 text-gray-500 text-xs font-bold uppercase tracking-widest">Account</th>
                  <th
                    class="px-6 py-4 text-right text-gray-500 text-xs font-bold uppercase tracking-widest cursor-pointer hover:text-brand-primary"
                    @click="sortBy = sortBy === 'total' ? '-total' : 'total'">Amount</th>
                  <th class="px-6 py-4 text-right text-gray-500 text-xs font-bold uppercase tracking-widest">Actions
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="t in paginatedTransactions" :key="t.id"
                  class="hover:bg-gray-50 transition-colors">
                  <td class="px-6 py-5 text-sm text-gray-500">{{ formatDate(t.date) }}</td>
                  <td class="px-6 py-5">
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        :style="{ backgroundColor: getCategoryStyle(t.category).color + '20' }">
                        <v-icon :icon="getCategoryStyle(t.category).icon" size="18"
                          :style="{ color: getCategoryStyle(t.category).color }"></v-icon>
                      </div>
                      <span class="font-semibold text-gray-900">{{ t.title }}</span>
                    </div>
                  </td>
                  <td class="px-6 py-5">
                    <span class="px-3 py-1 rounded-full text-xs font-bold"
                      :style="{ backgroundColor: getCategoryStyle(t.category).color + '20', color: getCategoryStyle(t.category).color }">
                      {{ t.category }}
                    </span>
                  </td>
                  <td class="px-6 py-5 text-sm text-gray-500 italic">{{ getAccountName(t) }}</td>
                  <td class="px-6 py-5 text-right font-bold"
                    :class="t.transaction_type === 'Income' ? 'text-income' : t.transaction_type === 'Expense' ? 'text-expense' : 'text-gray-700'">
                    {{ signedAmount(t) }}
                  </td>
                  <td class="px-6 py-5 text-right whitespace-nowrap">
                    <button type="button" class="bb-row-action" @click="openEdit(t)"
                      :aria-label="transactionActionLabel(t, 'Edit')"
                      :title="transactionActionLabel(t, 'Edit')">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z">
                        </path>
                      </svg>
                    </button>
                    <button type="button" class="bb-row-action bb-row-action-danger" @click="openDelete(t)"
                      :aria-label="transactionActionLabel(t, 'Delete')"
                      :title="transactionActionLabel(t, 'Delete')">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16">
                        </path>
                      </svg>
                    </button>
                  </td>
                </tr>
                <tr v-if="paginatedTransactions.length === 0">
                  <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    <p class="font-semibold text-gray-700">No transactions found</p>
                    <p v-if="statementBatch" class="text-sm mt-1">
                      The statement scope ({{ statementBatchFilename || `#${statementBatch}` }})
                      and the current filters match nothing. Remove the statement
                      filter or reset filters to see more.
                    </p>
                    <p v-else class="text-sm mt-1">Try adjusting the active filters or search query.</p>
                    <button v-if="searchQuery" type="button" class="bb-button bb-button-secondary mt-4"
                      @click="searchQuery = ''">Clear search</button>
                  </td>
                </tr>
              </tbody>
            </table>
            </div>
          </div>
          <!-- Pagination -->
          <div
            class="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-100 gap-4">
            <div class="text-sm text-gray-500">
              Showing <span class="font-bold text-gray-900">{{ pageStart }}</span> to
              <span class="font-bold text-gray-900">{{ pageEnd }}</span> of
              <span class="font-bold text-gray-900">{{ filteredTransactions.length }}</span> results
            </div>
            <div class="flex items-center gap-2">
              <button
                class="bb-page-button disabled:opacity-50"
                aria-label="Previous page"
                :disabled="currentPage === 1" @click="currentPage = Math.max(1, currentPage - 1)">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                </svg>
              </button>
              <button v-for="p in visiblePages" :key="p"
                class="bb-page-button"
                :class="p === currentPage ? 'active' : ''"
                :aria-label="`Page ${p}`" :aria-current="p === currentPage ? 'page' : undefined"
                @click="currentPage = p">{{ p }}</button>
              <button
                class="bb-page-button disabled:opacity-50"
                aria-label="Next page"
                :disabled="currentPage >= totalPages" @click="currentPage = Math.min(totalPages, currentPage + 1)">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Totals Section -->
        <section class="transactions-total-footer" aria-label="Transaction totals">
          <article class="transactions-total-card">
            <div class="transactions-total-card-header">
              <span class="transactions-total-icon expense">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M17 13l-5 5m0 0l-5-5m5 5V6"></path>
                </svg>
              </span>
              <div>
                <p class="transactions-total-label">{{ searchQuery || filterAccount || filterCategory || statementBatch ? 'Matching expenses' : 'Expenses this period' }}</p>
                <p class="transactions-total-meta">{{ periodLabel }}{{ searchQuery ? ' · Search' : '' }}{{ filterAccount ? ' · Account' : '' }}{{ filterCategory ? ' · Category' : '' }}</p>
              </div>
            </div>
            <p class="transactions-total-value">${{ filteredExpenseTotal.toLocaleString('en-US', {
              minimumFractionDigits: 2
            }) }}</p>
          </article>

          <article class="transactions-total-card">
            <div class="transactions-total-card-header">
              <span class="transactions-total-icon income">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M7 11l5-5m0 0l5 5m-5-5v12"></path>
                </svg>
              </span>
              <div>
                <p class="transactions-total-label">{{ searchQuery || filterAccount || filterCategory || statementBatch ? 'Matching income' : 'Income this period' }}</p>
                <p class="transactions-total-meta">{{ periodLabel }}{{ searchQuery ? ' · Search' : '' }}{{ filterAccount ? ' · Account' : '' }}{{ filterCategory ? ' · Category' : '' }}</p>
              </div>
            </div>
            <p class="transactions-total-value">${{ filteredIncomeTotal.toLocaleString('en-US', {
              minimumFractionDigits: 2
            }) }}</p>
          </article>

          <article class="transactions-total-card">
            <div class="transactions-total-card-header">
              <span class="transactions-total-icon net">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                </svg>
              </span>
              <div>
                <p class="transactions-total-label">Net savings</p>
                <p class="transactions-total-meta">Income minus expenses</p>
              </div>
            </div>
            <p class="transactions-total-value net" :class="filteredNet < 0 ? 'negative' : ''">
              {{ filteredNet >= 0 ? '+' : '' }}${{ filteredNet.toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
            </p>
          </article>
        </section>
      </div>
    </main>

    <TransactionDialog ref="txDialog" :accounts="accounts" :username="userData?.user?.username || ''"
      @saved="onTxChanged" @deleted="onTxChanged" @requestAddAccount="handleTransactionRequestAddAccount" />
    <AccountDialog ref="accountDialog" :username="userData?.user?.username || ''" @saved="handleAccountSaved"
      @deleted="handleAccountDeleted" @cancelled="handleAccountCancelled" />
  </div>
</template>

<script lang="ts" src="./Transactions.script.ts"></script>

<style scoped>
.transactions-filter-panel {
  align-items: center;
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1rem 1.25rem;
}

.filter-heading {
  align-items: center;
  color: var(--bb-text-muted, #6b7280);
  display: flex;
  flex: 0 0 auto;
  gap: 0.75rem;
  min-height: 2.75rem;
}

.filter-heading-icon {
  align-items: center;
  background: #f0fdf4;
  border-radius: 0.75rem;
  color: #4CAF50;
  display: flex;
  height: 2.5rem;
  justify-content: center;
  width: 2.5rem;
}

.filter-controls {
  align-items: center;
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 0.75rem;
  min-width: min(100%, 28rem);
}

.filter-select {
  flex: 1 1 11rem;
  max-width: 14rem;
  min-width: 11rem;
}

.filter-reset-button {
  background: var(--bb-surface, #ffffff);
  border: 1px solid rgba(76, 175, 80, 0.35);
  border-radius: 0.75rem;
  color: #2E7D32;
  flex: 0 0 auto;
}

.filter-reset-button:hover {
  background: #f0fdf4;
  border-color: #4CAF50;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

/* Active statement scope: visible and removable so the
   restriction is never hidden in the URL alone. */
.filter-statement-chip {
  align-items: center;
  background: #eff6ff;
  border: 1px solid rgba(59, 130, 246, 0.4);
  border-radius: 9999px;
  color: #1d4ed8;
  display: inline-flex;
  flex: 0 0 auto;
  font-size: 0.875rem;
  font-weight: 600;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
}

.filter-chip-remove {
  align-items: center;
  border-radius: 9999px;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  justify-content: center;
  padding: 0.125rem;
}

.filter-chip-remove:hover {
  background: rgba(59, 130, 246, 0.15);
}

.filter-view-all-button {
  flex: 0 0 auto;
}

.bb-row-action {
  align-items: center;
  border-radius: 0.5rem;
  color: #4b5563;
  display: inline-flex;
  height: 2rem;
  justify-content: center;
  transition: background 0.15s ease, color 0.15s ease;
  width: 2rem;
}

.bb-row-action:hover {
  background: #f0fdf4;
  color: #2E7D32;
}

.bb-row-action-danger:hover {
  background: #fef2f2;
  color: #dc2626;
}

/* Mobile transaction cards (smAndDown): the narrow layout that replaces the
   wide table so description, signed amount and date are all visible without
   horizontal scrolling. Removed from the DOM above the sm breakpoint, so it
   contributes no focusable controls next to the table. */
.mobile-transaction-wrap {
  display: grid;
  gap: 0.75rem;
  padding: 0 1rem 1rem;
}
.mobile-empty-state {
  grid-column: 1 / -1;
  color: var(--bb-text-muted, #6b7280);
  padding: 2rem 1rem;
  text-align: center;
}
.mobile-empty-state .font-semibold {
  color: var(--bb-text-strong, #1f2937);
}
.mobile-transaction-card {
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #e5e7eb);
  border-radius: 0.875rem;
  padding: 1rem;
}
.mobile-transaction-row {
  align-items: center;
  display: flex;
  gap: 1rem;
}
.mobile-transaction-main {
  flex: 1 1 auto;
  min-width: 0;
}
.mobile-transaction-title {
  color: var(--bb-text-strong, #1f2937);
  font-size: 0.95rem;
  font-weight: 700;
  margin: 0 0 0.25rem;
  overflow-wrap: break-word;
}
.mobile-transaction-date {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.75rem;
  margin: 0;
}
.mobile-transaction-amount {
  color: var(--bb-text-strong, #1f2937);
  flex: 0 0 auto;
  font-size: 0.95rem;
  font-weight: 700;
  margin-left: auto;
  text-align: right;
  text-wrap: nowrap;
  white-space: nowrap;
}
.mobile-transaction-disclosure {
  align-items: center;
  background: none;
  border: 0;
  color: #4CAF50;
  cursor: pointer;
  display: flex;
  font-size: 0.8rem;
  font-weight: 600;
  gap: 0.5rem;
  margin: 0.65rem 0 0;
  min-height: 44px;
  min-width: fit-content;
  padding: 0.75rem 0;
  text-align: left;
  width: fit-content;
}
.mobile-transaction-disclosure:focus-visible {
  border-radius: 0.25rem;
  outline: 2px solid #4CAF50;
  outline-offset: 2px;
}
.mobile-transaction-details {
  border-top: 1px solid var(--bb-border-soft, #f3f4f6);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
}
.mobile-transaction-meta {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.8rem;
  margin: 0;
}
.mobile-transaction-actions {
  display: flex;
  gap: 0.4rem;
}

:deep(.filter-select .v-field) {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  color: var(--bb-text-muted, #374151);
  min-height: 2.5rem;
}

:deep(.filter-select .v-field__outline) {
  display: none;
}

:deep(.filter-select .v-field--focused) {
  border-color: #4CAF50;
  box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12);
}

:deep(.filter-select .v-field__input) {
  font-size: 0.875rem;
  font-weight: 600;
  min-height: 2.5rem;
  padding-bottom: 0;
  padding-top: 0;
}

.transactions-total-footer {
  background: var(--bb-surface, #ffffff);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 1rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 0.75rem;
}

.transactions-total-card {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.875rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  justify-content: space-between;
  min-width: 0;
  padding: 1rem;
}

.transactions-total-card-header {
  align-items: center;
  display: flex;
  gap: 0.75rem;
  min-width: 0;
}

.transactions-total-icon {
  align-items: center;
  border-radius: 0.75rem;
  display: flex;
  flex: 0 0 auto;
  height: 2.5rem;
  justify-content: center;
  width: 2.5rem;
}

.transactions-total-icon.expense {
  background: #fef2f2;
  color: #ef4444;
}

.transactions-total-icon.income {
  background: #f0fdf4;
  color: #22c55e;
}

.transactions-total-icon.net {
  background: #eff6ff;
  color: #3b82f6;
}

.transactions-total-label {
  color: var(--bb-text-muted, #374151);
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25rem;
  margin: 0;
}

.transactions-total-meta {
  color: #9ca3af;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
  margin: 0.125rem 0 0;
}

.transactions-total-value {
  color: var(--bb-text-strong, #111827);
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1;
  margin: 0;
  overflow-wrap: anywhere;
}

.transactions-total-value.net {
  color: #2563eb;
}

.transactions-total-value.net.negative {
  color: #dc2626;
}

@media (max-width: 900px) {
  .transactions-total-footer {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .transactions-filter-panel,
  .filter-controls,
  .filter-reset-button {
    align-items: stretch;
    width: 100%;
  }

  .filter-heading {
    width: 100%;
  }

  .filter-select {
    max-width: none;
    min-width: 100%;
  }

  .transactions-total-value {
    font-size: 1.5rem;
  }
}
</style>

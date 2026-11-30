<template>
    <div class="transactions-container">
        <!-- Phones get cards; the table is unusable below sm. -->
        <div v-if="$vuetify.display.smAndDown" class="mobile-transaction-list">
            <div v-if="!internalTransactions.length" class="mobile-empty-state">
                <template v-if="!hasAccounts">
                    <v-icon size="48" color="grey-lighten-1">mdi-wallet-outline</v-icon>
                    <h3>Add an account first</h3>
                    <p>Transactions belong to an account, so create one before recording anything.</p>
                    <button type="button" class="bb-button bb-button-primary" @click="$emit('createAccount')">
                        Add Account
                    </button>
                </template>
                <template v-else>
                    <v-icon size="48" color="grey-lighten-1">mdi-receipt</v-icon>
                    <h3>{{ searchQuery ? 'No matching transactions' : 'No transactions found' }}</h3>
                    <p v-if="searchQuery">No transaction matches "{{ searchQuery }}".</p>
                    <p v-else>Use New Transaction above to add your first one.</p>
                    <button v-if="searchQuery" type="button" class="bb-button bb-button-secondary mt-4"
                        @click="$emit('clearSearch')">Clear search</button>
                </template>
            </div>
            <article v-for="item in mobileTransactions" :key="item.id" class="mobile-transaction-card">
                <div class="mobile-transaction-head">
                    <div class="min-w-0">
                        <h3>{{ item.title }}</h3>
                        <p>{{ formatDate(item.date) }} · {{ item.category }}</p>
                    </div>
                    <strong :class="item.transaction_type === 'Income' ? 'text-success' : item.transaction_type === 'Expense' ? 'text-error' : ''">
                        {{ signedAmount(item) }}
                    </strong>
                </div>
                <div class="mobile-transaction-foot">
                    <span class="mobile-type-badge" :data-type="item.transaction_type.toLowerCase()">
                        {{ item.transaction_type }}
                    </span>
                    <div class="mobile-transaction-actions">
                        <button type="button" class="bb-button bb-button-muted mobile-action"
                            :aria-label="transactionActionLabel(item, 'Edit')"
                            :title="transactionActionLabel(item, 'Edit')"
                            @click="$emit('edit', item)">Edit</button>
                        <button type="button" class="bb-button mobile-action mobile-action-danger"
                            :aria-label="transactionActionLabel(item, 'Delete')"
                            :title="transactionActionLabel(item, 'Delete')"
                            @click="$emit('delete', item)">Delete</button>
                    </div>
                </div>
            </article>
            <v-pagination v-if="mobilePageCount > 1" v-model="mobilePage" :length="mobilePageCount"
                density="comfortable" rounded="circle" aria-label="Transaction pages" />
        </div>

        <v-data-table v-else :headers="headers" :items="internalTransactions"
            :sort-by="[{ key: 'date', order: 'desc' }, { key: 'id', order: 'desc' }]"
            class="modern-data-table elevation-0" :items-per-page="10"
            :loading="false">

            <!-- Custom row styling -->
            <template v-slot:item.transaction_type="{ item }">
                <v-chip :color="getTypeColor(asTransaction(item).transaction_type)" size="small" variant="tonal"
                    class="font-weight-medium">
                    <v-icon :icon="getTypeIcon(asTransaction(item).transaction_type)"
                        size="16" class="me-1"></v-icon>
                    {{ asTransaction(item).transaction_type }}
                </v-chip>
            </template>

            <template v-slot:item.total="{ item }">
                <span class="font-weight-bold"
                    :class="asTransaction(item).transaction_type === 'Income' ? 'text-success' : asTransaction(item).transaction_type === 'Expense' ? 'text-error' : 'text-grey-darken-1'">
                    {{ signedAmount(asTransaction(item)) }}
                </span>
            </template>

            <template v-slot:item.category="{ item }">
                <div class="d-flex align-center">
                    <v-avatar :color="getCategoryStyle(asTransaction(item).category).color" size="28" rounded class="me-2">
                        <v-icon :icon="getCategoryStyle(asTransaction(item).category).icon" size="14" color="white"></v-icon>
                    </v-avatar>
                    <span class="text-body-2">{{ asTransaction(item).category }}</span>
                </div>
            </template>

            <template v-slot:item.date="{ item }">
                <span class="text-body-2">{{ formatDate(asTransaction(item).date) }}</span>
            </template>

            <template v-slot:item.actions="{ item }">
                <div class="table-row-actions">
                    <button type="button" class="table-icon-action"
                        :aria-label="transactionActionLabel(asTransaction(item), 'Edit')"
                        :title="transactionActionLabel(asTransaction(item), 'Edit')"
                        @click="$emit('edit', asTransaction(item))"><v-icon size="18">mdi-pencil</v-icon></button>
                    <button type="button" class="table-icon-action is-danger"
                        :aria-label="transactionActionLabel(asTransaction(item), 'Delete')"
                        :title="transactionActionLabel(asTransaction(item), 'Delete')"
                        @click="$emit('delete', asTransaction(item))"><v-icon size="18">mdi-delete</v-icon></button>
                </div>
            </template>

            <!-- Empty state. The dashboard hides the table with no accounts, but
                 the component stays correct if it is reused elsewhere. -->
            <template v-slot:no-data>
                <div v-if="!hasAccounts" class="text-center pa-8">
                    <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-wallet-outline</v-icon>
                    <h3 class="text-h6 text-grey-darken-1 mb-2">Add an account first</h3>
                    <p class="text-body-2 text-grey-darken-1 mb-4">
                        Transactions belong to an account, so create one before recording anything.
                    </p>
                    <v-btn color="primary" @click="$emit('createAccount')" rounded="lg">
                        <v-icon left>mdi-plus</v-icon>
                        Add Account
                    </v-btn>
                </div>
                <div v-else class="text-center pa-8">
                    <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-receipt</v-icon>
                    <h3 class="text-h6 text-grey-darken-1 mb-2">{{ searchQuery ? 'No matching transactions' : 'No transactions found' }}</h3>
                    <p class="text-body-2 text-grey-darken-1 mb-4">
                        {{ searchQuery ? `No transaction matches "${searchQuery}".` : 'Use New Transaction to add your first transaction.' }}
                    </p>
                    <v-btn v-if="searchQuery" variant="outlined" @click="$emit('clearSearch')" rounded="lg">Clear search</v-btn>
                    <v-btn v-else color="primary" @click="$emit('create')" rounded="lg">
                        <v-icon left>mdi-plus</v-icon>
                        Add Transaction
                    </v-btn>
                </div>
            </template>
        </v-data-table>
    </div>
</template>

<script lang="ts">
import { getCategoryStyle as getCategoryStyleUtil } from '@/constants/categoryStyles';
import { toMoneyNumber } from '@/services/money';
import { formatCalendarDate } from '@/services/calendarDate';
import { transactionActionName as buildTransactionActionName } from '@/services/transactionActionName';

interface Account {
    id: number;
    account_name: string;
}

interface Transaction {
    id: number;
    transaction_type: string,
    category: string,
    date: string,
    title: string,
    total: number,
    owner_id: string,
    account_id: string,
    from_account_id?: string,
    to_account_id?: string,
}

/**
 * Presentation-only transaction table. The page owns the create/edit/delete
 * dialog and the data, so this emits intent and never mutates the list.
 */
export default {
    name: 'TableData',
    props: {
        transactions: {
            type: Array as () => Transaction[],
            required: true
        },
        accounts: {
            type: Array as () => Account[],
            default: () => []
        },
        hasAccounts: {
            type: Boolean,
            default: true
        },
        searchQuery: {
            type: String,
            default: ''
        }
    },
    data() {
        return {
            internalTransactions: [] as Transaction[],
            headers: [
                {
                    title: 'Transaction',
                    align: 'start',
                    sortable: false,
                    key: 'title',
                },
                { title: 'Type', key: 'transaction_type' },
                { title: 'Category', key: 'category' },
                { title: 'Date', key: 'date' },
                { title: 'Total', key: 'total' },
                { title: 'Actions', key: 'actions', sortable: false },
            ] as const,
            mobilePage: 1,
            mobileItemsPerPage: 6,
        }
    },

    computed: {
        mobilePageCount(): number {
            return Math.ceil((this as any).internalTransactions.length / (this as any).mobileItemsPerPage);
        },
        mobileTransactions(): Transaction[] {
            const start = ((this as any).mobilePage - 1) * (this as any).mobileItemsPerPage;
            return (this as any).internalTransactions.slice(start, start + (this as any).mobileItemsPerPage);
        },
    },
    watch: {
        transactions: {
            immediate: true,
            handler(newVal: Transaction[]) {
                (this as any).internalTransactions = [];
                (this as any).mobilePage = 1;
                newVal.forEach((transaction: Transaction) => {
                    (this as any).internalTransactions.push({
                        ...transaction,
                        total: Math.abs(toMoneyNumber(transaction.total))
                    })
                })
            }
        },
    },

    emits: ['create', 'edit', 'delete', 'createAccount', 'clearSearch'],
    methods: {
        asTransaction(item: unknown): Transaction {
            return item as Transaction;
        },
        formatDate(dateString: string): string {
            return formatCalendarDate(dateString);
        },
        formatMoney(value: number): string {
            return new Intl.NumberFormat(undefined, {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(Math.abs(toMoneyNumber(value)));
        },
        signedAmount(transaction: Transaction): string {
            const sign = transaction.transaction_type === 'Income'
                ? '+'
                : transaction.transaction_type === 'Expense' ? '-' : '';
            return `${sign}${this.formatMoney(transaction.total)}`;
        },
        getAccountName(transaction: Transaction): string {
            const accountName = (id?: string) => (this as any).accounts
                .find((account: Account) => account.id === Number(id))?.account_name;
            if (transaction.transaction_type === 'Transfer') {
                const from = accountName(transaction.from_account_id);
                const to = accountName(transaction.to_account_id);
                if (from && to) return `From ${from} to ${to}`;
                return from || to || '-';
            }
            return accountName(transaction.account_id) || '-';
        },
        transactionActionLabel(transaction: Transaction, action: 'Edit' | 'Delete'): string {
            const identify = (row: Transaction) => ({
                id: row.id,
                description: row.title,
                date: this.formatDate(row.date),
                account: this.getAccountName(row),
                amount: this.signedAmount(row),
            });
            const visibleRows = (this as any).internalTransactions.map(identify);
            return buildTransactionActionName(action, identify(transaction), visibleRows);
        },
        getCategoryStyle(category: string) {
            return getCategoryStyleUtil(category);
        },
        getTypeColor(type: string): string {
            if (type === 'Income') return 'success';
            if (type === 'Expense') return 'error';
            return 'info';
        },
        getTypeIcon(type: string): string {
            if (type === 'Income') return 'mdi-trending-up';
            if (type === 'Expense') return 'mdi-trending-down';
            return 'mdi-swap-horizontal';
        },
    }
}
</script>

<style scoped>
/* Modern Transactions Table */
.transactions-container {
    background: transparent;
}

.modern-data-table {
    background: transparent !important;
    border-radius: 16px;
    overflow: hidden;
}

/* Data table custom styling */
:deep(.v-data-table) {
    background: transparent !important;
}

:deep(.v-data-table__wrapper) {
    border-radius: 16px;
    overflow: hidden;
    box-shadow: none;
}

:deep(.v-data-table-header) {
    background: var(--bb-surface-soft, #f9fafb);
    border-bottom: 1px solid var(--bb-border-soft, #f3f4f6) !important;
}

:deep(thead),
:deep(thead tr),
:deep(.v-data-table__th) {
    background: var(--bb-surface-soft, #f9fafb) !important;
}

:deep(.v-data-table-footer) {
    border-top: 1px solid var(--bb-border-soft, #f3f4f6) !important;
    border-bottom: none !important;
}

:deep(.v-data-table) {
    border-bottom: none !important;
}

:deep(.v-data-table__wrapper) {
    border-bottom: none !important;
}

:deep(.v-data-table tbody) {
    border-bottom: none !important;
}

:deep(.v-data-table tbody tr:last-child) {
    border-bottom: none !important;
}

:deep(.v-data-table tbody tr:last-child td) {
    border-bottom: none !important;
}

:deep(.v-data-table__td:last-child) {
    border-bottom: none !important;
}

:deep(.v-data-table__tr:last-child) {
    border-bottom: none !important;
}

:deep(.v-data-table-header th) {
    font-weight: 600;
    color: var(--bb-text-muted, #6b7280);
    text-transform: uppercase;
    font-size: 0.75rem;
    letter-spacing: 0.5px;
}

:deep(.v-data-table__th) {
    border-bottom: 1px solid var(--bb-border-soft, #f3f4f6) !important;
    color: var(--bb-text-muted, #6b7280) !important;
}

:deep(.v-data-table__tr) {
    transition: all 0.2s ease;
}

:deep(.v-data-table__tr:hover) {
    background: var(--bb-row-hover, #f9fafb) !important;
    transform: none;
}

:deep(.v-data-table__tr:nth-child(even)) {
    background: var(--bb-surface, #ffffff) !important;
}

:deep(.v-data-table__tr:nth-child(odd)) {
    background: var(--bb-surface, #ffffff) !important;
}

:deep(.v-data-table__td) {
    border-bottom: 1px solid var(--bb-border-soft, #f3f4f6) !important;
    color: var(--bb-text-strong, #1f2937);
    padding: 16px 12px;
}

/* Pagination styling */
:deep(.v-data-table-footer) {
    background: var(--bb-surface, #ffffff);
    border-top: 1px solid var(--bb-border-soft, #f3f4f6);
    padding: 16px 24px;
}

:deep(.v-data-table-footer__items-per-page) {
    color: var(--bb-text-muted, #6b7280);
    font-weight: 500;
}

:deep(.v-data-table-footer__pagination) {
    color: var(--bb-text-muted, #6b7280);
    font-weight: 500;
}

/* Chip styling */
:deep(.v-chip) {
    font-weight: 500;
    border-radius: 8px;
}

/* Button styling */
:deep(.v-btn) {
    text-transform: none;
    font-weight: 500;
}

/* Form field styling */
:deep(.v-field) {
    border-radius: 12px;
}

:deep(.v-field__outline) {
    border-radius: 12px;
}

.table-row-actions,
.mobile-transaction-actions,
.mobile-transaction-head,
.mobile-transaction-foot {
    align-items: center;
    display: flex;
}

.table-row-actions {
    gap: 0.25rem;
}

.table-icon-action {
    align-items: center;
    border-radius: 0.5rem;
    color: var(--bb-brand, #16a34a);
    display: inline-flex;
    height: 2.25rem;
    justify-content: center;
    transition: background-color 0.15s ease;
    width: 2.25rem;
}

.table-icon-action:hover {
    background: var(--bb-surface-soft, #f9fafb);
}

.table-icon-action.is-danger {
    color: #dc2626;
}

.mobile-transaction-list {
    display: grid;
    gap: 0.75rem;
}

.mobile-transaction-card {
    background: var(--bb-surface, #fff);
    border: 1px solid var(--bb-border-soft, #e5e7eb);
    border-radius: 0.875rem;
    padding: 1rem;
}

.mobile-transaction-head,
.mobile-transaction-foot {
    gap: 1rem;
    justify-content: space-between;
}

.mobile-transaction-head h3 {
    color: var(--bb-text-strong, #1f2937);
    font-size: 0.95rem;
    font-weight: 700;
    margin: 0;
    overflow-wrap: anywhere;
}

.mobile-transaction-head p {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.75rem;
    margin: 0.2rem 0 0;
}

.mobile-transaction-head strong {
    margin-left: auto;
    flex-shrink: 0;
    white-space: nowrap;
}

.mobile-transaction-foot {
    border-top: 1px solid var(--bb-border-soft, #f3f4f6);
    margin-top: 0.8rem;
    padding-top: 0.8rem;
}

.mobile-type-badge {
    background: #eff6ff;
    border-radius: 9999px;
    color: #1d4ed8;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.25rem 0.55rem;
}

.mobile-type-badge[data-type="income"] {
    background: #ecfdf5;
    color: #047857;
}

.mobile-type-badge[data-type="expense"] {
    background: #fef2f2;
    color: #b91c1c;
}

.mobile-transaction-actions {
    gap: 0.4rem;
}

.mobile-action {
    min-height: 2rem;
    padding: 0.35rem 0.65rem;
}

.mobile-action-danger {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
}

.mobile-empty-state {
    color: var(--bb-text-muted, #6b7280);
    padding: 2rem 1rem;
    text-align: center;
}

.mobile-empty-state h3 {
    color: var(--bb-text-strong, #1f2937);
    font-size: 1rem;
    font-weight: 700;
    margin: 0.75rem 0 0.25rem;
}

.mobile-empty-state p {
    font-size: 0.875rem;
    margin: 0;
}

.app-dark .mobile-transaction-card {
    background: #111827;
    border-color: #334155;
}

.app-dark .mobile-transaction-head h3 {
    color: #f8fafc;
}

.app-dark .mobile-transaction-head p,
.app-dark .mobile-empty-state {
    color: #cbd5e1;
}

.app-dark .mobile-transaction-foot {
    border-top-color: #1f2937;
}

.app-dark .mobile-type-badge {
    background: rgba(30, 64, 175, 0.42);
    color: #bfdbfe;
}

.app-dark .mobile-type-badge[data-type="income"] {
    background: rgba(6, 78, 59, 0.66);
    color: #a7f3d0;
}

.app-dark .mobile-type-badge[data-type="expense"] {
    background: rgba(127, 29, 29, 0.66);
    color: #fecaca;
}

.app-dark .mobile-action-danger {
    background: rgba(127, 29, 29, 0.42);
    border-color: rgba(248, 113, 113, 0.42);
    color: #fecaca;
}

/* Loading state */
:deep(.v-data-table__loading) {
    background: var(--bb-surface, #ffffff);
}

/* Empty state styling */
:deep(.v-data-table__empty-wrapper) {
    background: var(--bb-surface, #ffffff);
    border-radius: 16px;
    margin: 16px;
}
</style>

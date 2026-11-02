<template>
    <div class="account-summary">
        <!-- Account filter and grouping. Both hidden until there is something
             to filter, so an empty dashboard does not open with pointless
             dropdowns. -->
        <div v-if="accounts.length > 0" class="account-summary__controls">
            <v-select v-model="selectedAccountId" :items="accountFilterItems" item-title="title" item-value="value"
                label="Show transactions for" density="compact" variant="outlined" rounded="lg" hide-details
                class="account-summary__filter" prepend-inner-icon="mdi-filter-variant" />
            <v-select v-model="groupBy" :items="groupByOptions" item-title="title" item-value="value" label="Group by"
                density="compact" variant="outlined" rounded="lg" hide-details class="account-summary__groupby"
                prepend-inner-icon="mdi-view-list-outline" />
            <div class="flex items-center gap-2 text-xs text-gray-500 mt-1">
                <button class="bb-button bb-button-mini bb-button-secondary"
                        @click="toggleAllGroups"
                        :class="{ 'bb-button-primary': isAllExpanded() }">
                    <template v-if="isAllExpanded()">
                        <i class="mdi mdi-minus-thick mrl-1"></i> Collapse all
                    </template>
                    <template v-else>
                        <i class="mdi mdi-plus-thick"></i> Expand all
                    </template>
                </button>
            </div>
        </div>

        <!-- Load failed: say so, and keep the retry next to the message. -->
        <div v-if="loadError" class="account-summary__empty">
            <v-icon size="40" color="error" class="mb-2">mdi-alert-circle-outline</v-icon>
            <p class="font-semibold text-gray-900 mb-1">We could not load your accounts</p>
            <p class="text-sm text-gray-500 mb-3">{{ loadError }}</p>
            <button type="button" class="bb-button bb-button-primary" @click="loadAccounts">Try again</button>
        </div>

        <!-- Nothing to show yet -->
        <div v-else-if="!loading && accounts.length === 0" class="account-summary__empty">
            <v-icon size="40" color="grey-lighten-1" class="mb-2">mdi-wallet-outline</v-icon>
            <p class="font-semibold text-gray-900 mb-1">No accounts yet</p>
            <p class="text-sm text-gray-500 mb-3">Add your first account to see it grouped here.</p>
            <v-btn color="primary" variant="flat" rounded="lg" size="small"
                @click="$emit('requestAddAccount')">Add account</v-btn>
        </div>

        <p v-else-if="loading" class="account-summary__empty text-sm text-gray-500">Loading accounts…</p>

        <!-- One row per group, expandable to the accounts inside it -->
        <div v-else class="account-summary__groups">
            <section v-for="group in groups" :key="group.key" class="account-summary__group">
                <header class="account-summary__group-head">
                    <!-- One icon per grouping, as on the Accounts page: the bank
                         when grouped by type, the type when grouped by institution. -->
                    <span v-if="groupBy === 'institution'" class="account-summary__logo account-summary__logo--lead">
                        <BankLogo :bank="group.label" :size="64" />
                    </span>
                    <v-avatar v-else size="32"
                        :color="group.key === 'credit' || group.key === 'loans' ? 'deep-orange' : 'primary'">
                        <v-icon size="18" color="white">{{ GROUP_ICONS[group.key as GroupKey] }}</v-icon>
                    </v-avatar>
                    <div class="flex-grow-1">
                        <p class="text-sm font-semibold text-gray-900 mb-0">{{ group.label }}</p>
                        <p class="text-xs text-gray-500 mb-0">
                            {{ group.accounts.length }} account{{ group.accounts.length === 1 ? '' : 's' }}
                        </p>
                    </div>
                    <p class="text-sm font-bold mb-0"
                        :class="group.subtotal >= 0 ? 'account-amount-positive' : 'account-amount-negative'">
                        {{ formatMoney(group.subtotal) }}
                    </p>
                    <button type="button" class="account-summary__icon-action" :aria-label="`Show ${group.label} accounts`"
                        @click="toggleGroup(group.key)">
                        <v-icon size="18">{{ isExpanded(group.key) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                    </button>
                </header>

                <div v-show="isExpanded(group.key)" class="account-summary__accounts">
                    <div v-for="acc in group.accounts" :key="acc.id" class="account-summary__account"
                        :class="{ 'is-selected': selectedAccountId === acc.id }">
                        <span v-if="groupBy === 'type'" class="account-summary__logo">
                            <BankLogo :bank="acc.bank" :size="64" />
                        </span>
                        <span v-else class="account-summary__type-icon">
                            <v-icon size="18">{{ getAccountTypeIcon(acc.account_type) }}</v-icon>
                        </span>
                        <button type="button" class="account-summary__account-main" @click="selectAccount(acc)">
                            <span class="account-summary__account-name">{{ acc.account_name }}</span>
                            <span class="account-summary__account-meta">
                                <template v-if="groupBy === 'type'">{{ acc.bank || 'Unknown institution' }} · </template>
                                {{ getAccountTypeChip(acc.account_type)?.text }}
                                <template v-if="acc.credit_card_statement_snapshot?.summary?.deferred_balance">
                                    · Financing {{ formatMoney(Number(acc.credit_card_statement_snapshot.summary.deferred_balance)) }}
                                </template>
                            </span>
                        </button>
                        <div class="text-right">
                            <p class="text-sm font-semibold mb-0" :class="getBalanceClass(acc.total, acc.account_type)">
                                {{ getBalanceLabel(acc.account_type, acc.total) }}: {{ formatMoney(acc.total) }}
                            </p>
                            <p v-if="isCreditCard(acc) && getCreditLimit(acc)" class="text-xs text-gray-500 mb-0">
                                {{ formatMoney(getUsedCredit(acc)) }} used of {{ formatMoney(getCreditLimit(acc)) }}
                            </p>
                        </div>
                        <button type="button" class="account-summary__icon-action" :aria-label="`Edit ${acc.account_name}`"
                            @click="editAccount(acc)">
                            <v-icon size="16">mdi-pencil</v-icon>
                        </button>

                        <!-- Statement detail, carried over from the carousel so the
                             AFORE / investment / MSI data is not lost with it. -->
                        <div v-if="hasStatementDetail(acc)" class="account-summary__detail">
                            <div v-if="acc.retirement_metadata?.breakdown">
                                <p class="account-summary__detail-title">
                                    Retirement statement{{ acc.retirement_metadata.statement_date ? ` · ${acc.retirement_metadata.statement_date}` : '' }}
                                </p>
                                <p v-if="acc.retirement_metadata.institution" class="text-xs text-gray-500 mb-1">
                                    {{ acc.retirement_metadata.institution }} · AFORE
                                </p>
                                <p v-for="(amount, name) in acc.retirement_metadata.breakdown.subaccounts || {}"
                                    :key="String(name)" class="text-xs text-gray-600">
                                    {{ name }}: {{ formatMoney(Number(amount)) }}
                                </p>
                            </div>
                            <div v-if="acc.statement_snapshot?.positions?.length">
                                <p class="account-summary__detail-title">
                                    Investment positions{{ acc.statement_snapshot.statement_date ? ` · ${acc.statement_snapshot.statement_date}` : '' }}
                                </p>
                                <p v-for="(position, index) in acc.statement_snapshot.positions" :key="index"
                                    class="text-xs text-gray-600">
                                    {{ position.investment_id || position.name || 'Investment' }} ·
                                    {{ formatMoney(Number(position.total || position.capital || 0)) }}
                                </p>
                            </div>
                            <div v-if="acc.credit_card_statement_snapshot?.deferred_purchases?.length">
                                <p class="account-summary__detail-title">
                                    Deferred purchases{{ acc.credit_card_statement_snapshot.statement_date ? ` · ${acc.credit_card_statement_snapshot.statement_date}` : '' }}
                                </p>
                                <p v-for="plan in acc.credit_card_statement_snapshot.deferred_purchases" :key="plan.source_key"
                                    class="text-xs text-gray-600">
                                    {{ plan.merchant }} · {{ formatMoney(Number(plan.remaining_balance || 0)) }} remaining
                                    <span class="text-gray-400">
                                        <template v-if="plan.installment_number && plan.installment_count">
                                            ({{ plan.installment_number }} of {{ plan.installment_count }})
                                        </template>
                                        <template v-else>(installment details unavailable)</template>
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>

    </div>

    <AccountDialog ref="accountDialog" :username="userData?.user?.username || ''" @saved="handleAccountSaved"
        @deleted="handleAccountDeleted" />
</template>

<script lang="ts">
import axios from '@/services/api';
import { GROUP_ICONS, groupAccounts, groupByInstitution } from '@/services/accountGroups';
import BankLogo from '@/components/BankLogo.vue';
import AccountDialog from '@/components/AccountDialog.vue';
import type { GroupKey, SnapshotAccount } from '@/services/accountGroups';
// import Vue from 'vue';
type Account = SnapshotAccount;

interface Data {
    selectedAccountId: number | null;
    /** Explicit open/closed choices; groups not listed fall back to isExpanded(). */
    expandedGroups: Record<string, boolean>;
    /** Institution first: a bank is the container, its accounts are optional. */
    groupBy: 'institution' | 'type';
    groupByOptions: Array<{ title: string; value: 'institution' | 'type' }>;
    loading: boolean;
    loadError: string;
    accounts: Account[];
}

interface ComponentInstance extends Data {
    userData: any;
    $emit(event: string, ...args: any[]): void;
    $router: { push(path: string): void };
    GROUP_ICONS: Record<GroupKey, string>;
    getAccountTypeIcon(accountType: string): string;
    getAccountTypeChip(accountType: string): { text: string; color: string; icon: string } | null;
    getBalanceClass(balance: number, accountType: string): string;
    getBalanceLabel(accountType: string, balance: number): string;
    getCreditLimit(account: Account): number;
    getUsedCredit(account: Account): number;
    isCreditCard(account: Account): boolean;
    hasStatementDetail(account: Account): boolean;
    isAllExpanded(): boolean;
    accountTotalUpdated(): void;
    editAccount(acc: any): void;
    handleAccountSaved(): void;
    handleAccountDeleted(): void;
    selectAccount(account: Account): void;
    isExpanded(key: string): boolean;
    toggleGroup(key: string): void;
    formatMoney(value: number): string;
    groups: Array<{ key: string; label: string; accounts: Account[]; subtotal: number }>;
    accountFilterItems: Array<{ title: string; value: number | null }>;
}

export default {
    name: 'AccountSummary',
    components: { BankLogo, AccountDialog },
    props: {
        userData: {
            type: Object,
            required: true
        }

    },
    data: (): Data => ({
        selectedAccountId: null,
        expandedGroups: {},
        groupBy: 'institution',
        groupByOptions: [
            { title: 'Institution', value: 'institution' },
            { title: 'Account type', value: 'type' },
        ],
        loading: true,
        loadError: '',
        accounts: [],
    }),
    mounted(this: ComponentInstance) {
        (this as any).loadAccounts();
    },
    methods: {
        /**
         * The single source of truth for the summary. Kept as one method so the
         * refresh button, mount and post-mutation reloads cannot drift apart.
         */
        loadAccounts(this: ComponentInstance) {
            this.loading = true;
            this.loadError = '';
            axios.get(`/accounts/details/${this.userData.user.username}/0`)
                .then((response: any) => {
                    this.accounts = Array.isArray(response.data) ? response.data : [];
                })
                .catch((error: any) => {
                    this.loadError = error?.response?.data?.error || 'Could not load your accounts.';
                })
                .finally(() => {
                    this.loading = false;
                });
        },

        selectAccount(this: ComponentInstance, account: Account) {
            this.selectedAccountId = this.selectedAccountId === account.id ? null : account.id;
        },

        /**
         * Groups start open in the institution view, because the point of it is
         * seeing what each bank holds. The type view keeps cash and savings open,
         * which are what most visits look at.
         */
        isExpanded(this: ComponentInstance, key: string): boolean {
            return this.expandedGroups[key] === true;
        },

        isAllExpanded(this: ComponentInstance): boolean {
            if (!this.groups.length) return false;
            return this.groups.every((g: any) => this.isExpanded(g.key));
        },

        toggleGroup(this: ComponentInstance, key: string) {
            this.expandedGroups = { ...this.expandedGroups, [key]: !this.isExpanded(key) };
        },

        collapseAllGroups(this: ComponentInstance) {
            this.expandedGroups = {};
        },

        expandAllGroups(this: ComponentInstance) {
            this.expandedGroups = Object.fromEntries(
                this.groups.map((g: any) => [g.key, true])
            );
        },

        toggleAllGroups(this: ComponentInstance) {
            if (this.isAllExpanded()) {
                this.expandedGroups = {};
            } else {
                this.expandedGroups = Object.fromEntries(
                    this.groups.map((g: any) => [g.key, true])
                );
            }
        },

        formatMoney(this: ComponentInstance, value: number): string {
            return `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        },

        /** Whether an account carries statement detail worth showing. */
        hasStatementDetail(this: ComponentInstance, account: Account): boolean {
            return Boolean(
                account.retirement_metadata?.breakdown
                || account.statement_snapshot?.positions?.length
                || account.credit_card_statement_snapshot?.deferred_purchases?.length
            );
        },

        getAccountTypeIcon(this: ComponentInstance, accountType: string): string {
            // Normalize account type for comparison (handle "Savings Account" -> "Savings")
            const normalizedType = accountType.replace(/\s+Account$/i, '').trim();

            switch (normalizedType) {
                case 'Débito':
                case 'Checking':
                case 'Savings':
                    return 'mdi-wallet-outline';
                case 'Crédito':
                case 'Credit Card':
                case 'Credit':
                    return 'mdi-credit-card-outline';
                case 'Efectivo':
                case 'Cash':
                    return 'mdi-cash-multiple';
                case 'Investment':
                    return 'mdi-chart-line';
                case 'Retirement':
                    return 'mdi-piggy-bank-outline';
                case 'Loan':
                case 'Mortgage':
                    return 'mdi-bank-transfer';
                case 'Business':
                    return 'mdi-briefcase';
                default:
                    return 'mdi-bank';
            }
        },

        getAccountTypeChip(this: ComponentInstance, accountType: string): { text: string; color: string; icon: string } | null {
            const normalizedType = accountType?.replace(/\s+Account$/i, '').replace(/\s+Card$/i, '').trim() || '';
            const t = normalizedType.toLowerCase();

            if (['crédito', 'credit card', 'credit'].some(x => t.includes(x) || normalizedType === x)) {
                return { text: 'Credit', color: 'orange', icon: 'mdi-credit-card' };
            }
            if (['débito', 'debit', 'checking', 'savings'].some(x => t.includes(x) || normalizedType === x)) {
                if (t.includes('savings')) return { text: 'Savings', color: 'blue', icon: 'mdi-piggy-bank' };
                if (t.includes('checking')) return { text: 'Checking', color: 'blue', icon: 'mdi-bank' };
                return { text: 'Debit', color: 'blue', icon: 'mdi-wallet-outline' };
            }
            if (['efectivo', 'cash'].some(x => t.includes(x) || normalizedType === x)) {
                return { text: 'Cash', color: 'green', icon: 'mdi-cash-multiple' };
            }
            if (t.includes('investment')) return { text: 'Investment', color: 'purple', icon: 'mdi-chart-line' };
            if (t.includes('retirement')) return { text: 'Retirement', color: 'indigo', icon: 'mdi-piggy-bank-outline' };
            if (t.includes('loan')) return { text: 'Loan', color: 'amber', icon: 'mdi-bank-transfer' };
            if (t.includes('mortgage')) return { text: 'Mortgage', color: 'brown', icon: 'mdi-home' };
            if (t.includes('business')) return { text: 'Business', color: 'teal', icon: 'mdi-briefcase' };
            return { text: 'Other', color: 'grey', icon: 'mdi-bank' };
        },

        getBalanceClass(this: ComponentInstance, balance: number, accountType: string): string {
            // Normalize account type for comparison
            const normalizedType = accountType.replace(/\s+Account$/i, '').trim();

            if (normalizedType === 'Crédito' || normalizedType === 'Credit Card' || normalizedType === 'Credit') {
                // For credit cards: positive = good (available credit), negative = bad (debt)
                if (balance >= 0) {
                    return 'account-amount-positive';
                } else {
                    return 'account-amount-negative';
                }
            } else {
                // For cash/debit: positive = good, negative = bad
                if (balance >= 0) {
                    return 'account-amount-positive';
                } else {
                    return 'account-amount-negative';
                }
            }
        },

        getBalanceLabel(this: ComponentInstance, accountType: string, balance: number): string {
            // Normalize account type for comparison
            const normalizedType = accountType.replace(/\s+Account$/i, '').trim();

            if (normalizedType === 'Crédito' || normalizedType === 'Credit Card' || normalizedType === 'Credit') {
                if (balance >= 0) {
                    return 'Available Credit';
                } else {
                    return 'Debt';
                }
            } else if (normalizedType === 'Débito' || normalizedType === 'Checking' || normalizedType === 'Savings') {
                return 'Balance';
            } else if (normalizedType === 'Efectivo' || normalizedType === 'Cash') {
                return 'Cash on Hand';
            } else if (normalizedType === 'Retirement') {
                return 'Retirement balance';
            }
            return 'Balance';
        },

        /**
         * The card's real limit, or 0 when none was recorded. The old carousel
         * invented one (1.5x available credit) to fill the card; a made-up limit
         * is worse than an honest blank, and the Accounts page shows the same.
         */
        getCreditLimit(this: ComponentInstance, account: Account): number {
            return Number(account.credit_limit) || 0;
        },

        getUsedCredit(this: ComponentInstance, account: Account): number {
            // Used credit = Credit Limit - Available Credit
            return this.getCreditLimit(account) - Number(account.total || 0);
        },
        isCreditCard(this: ComponentInstance, account: Account): boolean {
            return ['Crédito', 'Credit Card', 'Credit'].includes(account.account_type.replace(/\s+Account$/i, '').trim());
        },

        accountTotalUpdated(this: ComponentInstance) {
            (this as any).loadAccounts();
        },

        /** Open the shared dialog in edit mode; it owns the form and the API call. */
        editAccount(this: ComponentInstance, acc: any) {
            ((this as any).$refs.accountDialog as any)?.openEdit(acc);
        },
        handleAccountSaved(this: ComponentInstance) {
            // Refetch rather than patching the local list: the API recomputes
            // card balances when the limit changes.
            (this as any).loadAccounts();
        },
        handleAccountDeleted(this: ComponentInstance) {
            (this as any).loadAccounts();
        },
    },
    computed: {
        /** Exposed so the template can pick a group's icon without importing. */
        GROUP_ICONS(this: ComponentInstance) {
            return GROUP_ICONS;
        },
        /** The same two groupings the Accounts page offers. */
        groups(this: ComponentInstance) {
            if (this.groupBy === 'institution') {
                return groupByInstitution(this.accounts).map((group) => ({
                    key: `bank:${group.bank}`,
                    label: group.bank,
                    accounts: group.accounts as Account[],
                    subtotal: group.subtotal,
                }));
            }
            return groupAccounts(this.accounts).map((group) => ({
                key: group.key,
                label: group.label,
                accounts: group.accounts as Account[],
                subtotal: group.subtotal,
            }));
        },
        /** "All accounts" plus one entry per account, in group order. */
        accountFilterItems(this: ComponentInstance): Array<{ title: string; value: number | null }> {
            const items: Array<{ title: string; value: number | null }> = [{ title: 'All accounts', value: null }];
            for (const group of (this as any).groups) {
                for (const account of group.accounts) {
                    items.push({ title: `${group.label} · ${account.account_name}`, value: account.id });
                }
            }
            return items;
        },
    },
    emits: ['accountSelected', 'allAccountSelected', 'accountsModified', 'requestAddAccount'],
    watch: {
        accounts: {
            handler(this: ComponentInstance) {
                this.$emit('accountsModified', this.accounts);
            },
            deep: true
        },
        // The carousel used a slide index; the summary drives the same filter
        // from an id, so the parent contract (accountSelected/allAccountSelected)
        // is unchanged.
        selectedAccountId: {
            handler(this: ComponentInstance, val: number | null) {
                if (val === null) {
                    this.$emit('allAccountSelected');
                }
                else {
                    const account = this.accounts.find((item: Account) => item.id === val);
                    if (account) this.$emit('accountSelected', account);
                }
            }
        }
    }
}
</script>

<style scoped>
/* Account group summary. Replaces the carousel's per-account cards: a net
   worth header, an account filter, and one collapsible row per group. */
.account-summary {
    --account-amount-positive: #15803d;
    --account-amount-negative: #dc2626;
    color: var(--bb-text-strong, #1f2937);
}

.account-amount-positive {
    color: var(--account-amount-positive, #15803d);
}

.account-amount-negative {
    color: var(--account-amount-negative, #dc2626);
}

.account-summary__controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1rem;
}

.account-summary__filter {
    flex: 1 1 16rem;
    max-width: 22rem;
}

.account-summary__groupby {
    flex: 0 1 12rem;
}

/* Row icon when the header already shows the bank. */
.account-summary__type-icon {
    align-items: center;
    color: var(--bb-text-muted, #6b7280);
    display: flex;
    flex-shrink: 0;
    height: 1.75rem;
    justify-content: center;
    width: 1.75rem;
}

.account-summary__empty {
    align-items: center;
    background: var(--bb-surface-soft, #f9fafb);
    border: 1px dashed var(--bb-border-soft, #e5e7eb);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    padding: 2rem 1rem;
    text-align: center;
}

.account-summary__groups {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.account-summary__group {
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    border-radius: 12px;
    overflow: hidden;
}

.account-summary__group-head {
    align-items: center;
    display: flex;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
}

.account-summary__icon-action {
    align-items: center;
    border-radius: 0.5rem;
    color: var(--bb-text-muted, #6b7280);
    display: inline-flex;
    flex-shrink: 0;
    height: 2rem;
    justify-content: center;
    transition: background-color 0.15s ease, color 0.15s ease;
    width: 2rem;
}

.account-summary__icon-action:hover {
    background: var(--bb-surface-soft, #f9fafb);
    color: var(--bb-text-strong, #1f2937);
}

.account-delete-button {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
}

.app-dark .account-summary__icon-action:hover {
    background: #1f2937;
    color: #f8fafc;
}

.app-dark .account-delete-button {
    background: rgba(127, 29, 29, 0.42);
    border-color: rgba(248, 113, 113, 0.42);
    color: #fecaca;
}

.account-summary__logo {
    display: block;
    flex-shrink: 0;
    height: 1.75rem;
    width: 1.75rem;
}

/* The group header's logo is the subject of the row, so it leads. */
.account-summary__logo--lead {
    height: 2rem;
    width: 2rem;
}

.account-summary__accounts {
    border-top: 1px solid var(--bb-border-soft, #f3f4f6);
}

.account-summary__account {
    align-items: center;
    border-bottom: 1px solid var(--bb-border-soft, #f9fafb);
    display: grid;
    gap: 0.75rem;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    padding: 0.625rem 1rem;
}

.account-summary__account:last-child {
    border-bottom: 0;
}

.account-summary__account.is-selected {
    background: var(--bb-brand-tint, #f0fdf4);
}

.app-dark .account-summary__account.is-selected {
    background: rgba(34, 197, 94, 0.16);
}

/* The row is a filter control, so it must read as one to a screen reader. */
.account-summary__account-main {
    background: none;
    border: 0;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
    padding: 0;
    text-align: left;
}

.account-summary__account-name {
    color: var(--bb-text-strong, #1f2937);
    font-size: 0.875rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.account-summary__account-meta {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.75rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.account-summary__detail {
    grid-column: 1 / -1;
    padding: 0.5rem 0 0.25rem;
}

.account-summary__detail-title {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.75rem;
    font-weight: 600;
    margin: 0 0 0.25rem;
    text-transform: uppercase;
}

@media (max-width: 640px) {
    .account-summary__account {
        grid-template-columns: auto minmax(0, 1fr) auto;
    }

    /* The edit button drops to its own row rather than squeezing the balance. */
    .account-summary__account > .account-summary__icon-action {
        grid-column: 3;
        grid-row: 1;
    }
}

.budget-gradient {
    background: linear-gradient(135deg, #4CAF50 0%, #2E7D32 100%);
}

.budget-text-gradient {
    background: linear-gradient(135deg, #4CAF50 0%, #2E7D32 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
}

/* Modern dialog styling */
.modern-dialog {
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    box-shadow: 0 18px 44px rgba(15, 23, 42, 0.14);
    color: var(--bb-text-strong, #1f2937);
}

/* Form field styling */
:deep(.v-field) {
    border-radius: 12px;
    transition: all 0.3s ease;
}

/* Tint the segmented outline (it paints with currentColor). Setting border-*
   on the outline container instead would draw a full rectangle, because
   Tailwind's reset gives every element `border-style: solid`, and its top
   edge slices through the floating label. The colour is applied to the
   segments rather than the container so the label inside the notch keeps
   its own colour. */
:deep(.v-field--focused .v-field__outline__start),
:deep(.v-field--focused .v-field__outline__end) {
    color: #4CAF50;
}

:deep(.v-field--focused .v-field__outline__notch::before),
:deep(.v-field--focused .v-field__outline__notch::after) {
    color: #4CAF50;
}

:deep(.v-field:hover) {
    transform: none;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

:deep(.v-field--focused) {
    transform: none;
    box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12);
}
</style>

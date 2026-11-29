<template>
    <div>
        <!-- Create / edit transaction -->
        <v-dialog v-model="dialog" :max-width="$vuetify.display.mobile ? '95%' : '600px'"
            class="transaction-entry-dialog" persistent
            aria-labelledby="transaction-dialog-title" aria-describedby="transaction-dialog-subtitle">
            <v-card class="modern-dialog" rounded="xl">
                <v-card-title class="pa-6 pb-2">
                    <div class="d-flex align-center">
                        <v-avatar size="40" class="me-3 budget-gradient">
                            <v-icon color="white">{{ editedItem.id ? 'mdi-pencil' : repeatActive ? 'mdi-repeat' : 'mdi-plus' }}</v-icon>
                        </v-avatar>
                        <div class="min-w-0">
                            <h3 id="transaction-dialog-title" class="text-h5 font-weight-bold budget-text-gradient mb-0">
                                {{ formTitle }}
                            </h3>
                            <p id="transaction-dialog-subtitle" class="text-caption text-grey-darken-1 mb-0">
                                {{ repeatActive
                                    ? 'Confirm each scheduled repeat.'
                                    : 'Enter transaction details' }}
                            </p>
                        </div>
                        <v-btn icon="mdi-close" variant="text" class="ms-auto"
                            aria-label="Close transaction dialog" @click="attemptClose" />
                    </div>
                </v-card-title>
                <v-card-text class="pa-6 pt-2">
                    <v-container class="pa-0">
                        <v-row dense>
                            <v-col cols="12" md="6">
                                <v-select v-model="editedItem.transaction_type" label="Transaction type"
                                    :items="transactionTypes" variant="outlined" rounded="lg" required
                                    class="transaction-dialog-field"
                                    :error-messages="fieldError('transaction_type')"
                                    @update:model-value="touched.transaction_type = true">
                                    <template #selection="{ item }">
                                        <div class="d-flex align-center">
                                            <v-icon :icon="getTransactionTypeStyle(item.value).icon"
                                                :color="getTransactionTypeStyle(item.value).color" size="18" class="me-2" />
                                            <span>{{ item.title }}</span>
                                        </div>
                                    </template>
                                    <template #item="{ props, item }">
                                        <v-list-item v-bind="props">
                                            <template #prepend>
                                                <v-icon :icon="getTransactionTypeStyle(item.value).icon"
                                                    :color="getTransactionTypeStyle(item.value).color" />
                                            </template>
                                        </v-list-item>
                                    </template>
                                </v-select>
                            </v-col>
                            <v-col cols="12" md="6">
                                <DateField v-model="editedItem.date" :label="repeatActive ? 'Start date' : 'Date'"
                                    class="transaction-dialog-field"
                                    :error-messages="fieldError('date')"
                                    @blur="touched.date = true"></DateField>
                            </v-col>
                        </v-row>
                        <v-row dense>
                            <v-col cols="12" md="8">
                                <v-text-field v-model="editedItem.title" label="Transaction title" variant="outlined"
                                    rounded="lg" required class="transaction-dialog-field" :error-messages="fieldError('title')"
                                    @blur="touched.title = true"></v-text-field>
                            </v-col>
                            <v-col cols="12" md="4">
                                <v-text-field v-model="editedItem.total" label="Amount" type="number" min="0.01"
                                    step="0.01" inputmode="decimal" variant="outlined" rounded="lg"
                                    prepend-inner-icon="mdi-currency-usd" required class="transaction-dialog-field"
                                    :error-messages="fieldError('total')" @blur="touched.total = true"></v-text-field>
                            </v-col>
                        </v-row>
                        <v-alert v-if="transferNeedsSecondAccount" type="info" variant="tonal" density="compact"
                            class="mb-4">
                            A transfer needs two accounts. Add another account before recording this transfer.
                        </v-alert>
                        <v-row v-if="editedItem.transaction_type === 'Transfer'" dense>
                            <v-col cols="12" md="6">
                                <v-select v-model="editedItem.from_account_id" label="From account"
                                    :items="internalAccounts" item-title="title" item-value="value"
                                    variant="outlined" rounded="lg" required
                                    class="transaction-dialog-field"
                                    prepend-inner-icon="mdi-bank-transfer-out"
                                    :error-messages="fieldError('from_account_id')"
                                    @update:model-value="touched.from_account_id = true"></v-select>
                            </v-col>
                            <v-col cols="12" md="6">
                                <v-select v-model="editedItem.to_account_id" label="To account"
                                    :items="internalAccounts" item-title="title" item-value="value"
                                    variant="outlined" rounded="lg" required
                                    class="transaction-dialog-field"
                                    prepend-inner-icon="mdi-bank-transfer-in"
                                    :error-messages="fieldError('to_account_id')"
                                    @update:model-value="touched.to_account_id = true"></v-select>
                            </v-col>
                        </v-row>
                        <v-row v-else dense>
                            <v-col cols="12" md="6">
                                <v-select v-model="editedItem.account_id" label="Account" :items="internalAccounts"
                                    item-title="title" item-value="value" variant="outlined" rounded="lg" required
                                    class="transaction-dialog-field"
                                    prepend-inner-icon="mdi-bank" :error-messages="fieldError('account_id')"
                                    @update:model-value="touched.account_id = true"></v-select>
                            </v-col>
                            <v-col cols="12" md="6">
                                <v-select v-model="editedItem.category" label="Category" :items="categories"
                                    item-title="title" item-value="value"
                                    variant="outlined" rounded="lg" required
                                    class="transaction-dialog-field"
                                    :error-messages="fieldError('category')"
                                    @update:model-value="touched.category = true">
                                    <template #selection="{ item }">
                                        <div class="d-flex align-center">
                                            <v-icon :icon="getCategoryStyle(item.title).icon"
                                                :color="getCategoryStyle(item.title).color" size="18" class="me-2" />
                                            <span>{{ item.title }}</span>
                                        </div>
                                    </template>
                                    <template #item="{ props, item }">
                                        <v-list-item v-bind="props">
                                            <template #prepend>
                                                <v-icon :icon="getCategoryStyle(item.title).icon"
                                                    :color="getCategoryStyle(item.title).color" />
                                            </template>
                                        </v-list-item>
                                    </template>
                                </v-select>
                            </v-col>
                        </v-row>
                        <template v-if="canRepeat">
                            <v-switch v-model="repeat.enabled" color="primary" density="compact" hide-details
                                label="Repeat this transaction" class="mt-2 mb-1"></v-switch>
                            <template v-if="repeatActive">
                                <v-row dense class="transaction-repeat-fields">
                                    <v-col cols="12" md="4">
                                        <v-select v-model="repeat.frequency" :items="frequencyOptions"
                                            label="Frequency" variant="outlined" rounded="lg"
                                            class="transaction-dialog-field"></v-select>
                                    </v-col>
                                    <v-col cols="12" md="3">
                                        <v-text-field v-model="repeat.interval" label="Every" type="number"
                                            min="1" step="1" inputmode="numeric" variant="outlined" rounded="lg"
                                            class="transaction-dialog-field"
                                            :error-messages="repeatIntervalValid ? [] : ['Enter a whole number of 1 or more.']"></v-text-field>
                                    </v-col>
                                    <v-col cols="12" md="5">
                                        <DateField v-model="repeat.end_date" label="Repeat until (optional)"
                                            variant="outlined" rounded="lg" clearable class="transaction-dialog-field"
                                            :error-messages="repeatRangeValid ? [] : ['Choose a date on or after the start date.']"></DateField>
                                    </v-col>
                                </v-row>
                                <p class="repeat-summary">{{ repeatSummary }}</p>
                            </template>
                        </template>
                    </v-container>

                    <v-alert v-if="saveError" type="error" variant="tonal" density="compact" class="mt-2">
                        {{ saveError }}
                    </v-alert>
                </v-card-text>
                <v-card-actions class="pa-6 pt-0 flex-wrap">
                    <span v-if="missingSummary" id="transaction-missing"
                        class="transaction-dialog__missing text-caption text-grey-darken-1" aria-live="polite">
                        {{ missingSummary }}
                    </span>
                    <v-spacer></v-spacer>
                    <v-btn variant="outlined" @click="attemptClose" class="me-2" rounded="lg" :disabled="saving">
                        Cancel
                    </v-btn>
                    <v-btn color="primary" @click="save" :disabled="!isFormValid || saving" :loading="saving"
                        rounded="lg" class="smooth-transition"
                        :aria-describedby="missingSummary ? 'transaction-missing' : undefined">
                        {{ editedItem.id ? 'Update' : repeatActive ? 'Schedule' : 'Create' }}
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <!-- Discard draft confirmation: only shown when a dirty form is dismissed. -->
        <v-dialog v-model="discardConfirm" max-width="500px" persistent
            aria-labelledby="discard-draft-title" aria-describedby="discard-draft-body">
            <v-card class="modern-dialog" rounded="xl">
                <v-card-title class="pa-6 pb-2">
                    <div class="d-flex align-center">
                        <v-avatar size="40" class="me-3" color="warning">
                            <v-icon color="white">mdi-alert-outline</v-icon>
                        </v-avatar>
                        <div class="min-w-0">
                            <h3 id="discard-draft-title" class="text-h5 font-weight-bold mb-0">
                                Discard draft?
                            </h3>
                            <p id="discard-draft-body"
                                class="discard-draft-description text-caption text-grey-darken-1 mb-0">
                                Discard your unsaved changes?
                            </p>
                        </div>
                        <v-btn icon="mdi-close" variant="text" class="ms-auto"
                            aria-label="Close discard confirmation" @click="keepEditing" />
                    </div>
                </v-card-title>
                <v-card-actions class="pa-6 pt-0">
                    <v-spacer></v-spacer>
                    <v-btn variant="outlined" @click="keepEditing" class="me-2" rounded="lg">
                        Keep editing
                    </v-btn>
                    <v-btn color="error" @click="discardDraft" rounded="lg">
                        Discard draft
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <!-- Delete confirmation -->
        <v-dialog v-model="dialogDelete" max-width="500px" persistent aria-labelledby="transaction-delete-title">
            <v-card class="modern-dialog" rounded="xl">
                <v-card-title class="pa-6 pb-2">
                    <div class="d-flex align-center">
                        <v-avatar size="40" class="me-3 bg-error">
                            <v-icon color="white">mdi-delete</v-icon>
                        </v-avatar>
                        <div class="min-w-0">
                            <h3 id="transaction-delete-title" class="text-h5 font-weight-bold text-error mb-0">
                                Delete Transaction
                            </h3>
                            <p class="text-caption text-grey-darken-1 mb-0">This action cannot be undone</p>
                        </div>
                        <v-btn icon="mdi-close" variant="text" class="ms-auto"
                            aria-label="Close delete confirmation" @click="closeDelete" />
                    </div>
                </v-card-title>
                <v-card-text class="pa-6 pt-2">
                    <p class="text-body-1">Are you sure you want to delete this transaction?</p>
                    <v-alert v-if="deleteError" type="error" variant="tonal" density="compact" class="mt-3">
                        {{ deleteError }}
                    </v-alert>
                </v-card-text>
                <v-card-actions class="pa-6 pt-0">
                    <v-spacer></v-spacer>
                    <v-btn variant="outlined" @click="closeDelete" class="me-2" rounded="lg" :disabled="deleting">
                        Cancel
                    </v-btn>
                    <v-btn color="error" @click="confirmDelete" :loading="deleting" rounded="lg">
                        Delete
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </div>
</template>

<script lang="ts">
import axios from '@/services/api';
import { CATEGORIES, RECURRING_TRANSACTION_TYPES, TRANSACTION_TYPES } from '@/constants/taxonomy';
import { getCategoryStyle as getCategoryStyleUtil } from '@/constants/categoryStyles';
import { todayLocalISO } from '@/services/calendarDate';
import { isRecurrenceRangeValid, schedulePreview } from '@/services/recurringSchedule';
import DateField from '@/components/DateField.vue';
import {
    blankTransactionDraft,
    isTransactionFormValid,
    missingTransactionFields,
    missingTransactionSummary,
    newTransactionDraft,
} from '@/services/transactionForm';
import type { TransactionDraft } from '@/services/transactionForm';
import { watchModalA11y } from '@/composables/useModalA11y';

interface Transaction extends TransactionDraft { }

interface Account {
    id: number;
    account_name: string;
}

interface TouchedFields {
    transaction_type: boolean;
    date: boolean;
    title: boolean;
    total: boolean;
    account_id: boolean;
    category: boolean;
    from_account_id: boolean;
    to_account_id: boolean;
}

const blankTouched = (): TouchedFields => ({
    transaction_type: false,
    date: false,
    title: false,
    total: false,
    account_id: false,
    category: false,
    from_account_id: false,
    to_account_id: false,
});

/** Repeat settings stay out of the shared TransactionDraft: they only apply to new entries. */
const blankRepeat = () => ({
    enabled: false,
    frequency: 'monthly',
    interval: 1,
    end_date: '',
});

/**
 * Shared create / edit / delete dialog for transactions.
 *
 * Owned by the pages that need it (the dashboard and the Transactions page) so
 * the form, validation and API calls live in exactly one place.
 * Call `openCreate()`, `openEdit(item)` or `openDelete(item)` through a template
 * ref. Emits `saved` (`{ transaction, isNew }`), `deleted` (`{ id }`) and
 * `requestAddAccount` when there is no account to record against.
 */
export default {
    name: 'TransactionDialog',
    components: { DateField },
    props: {
        accounts: {
            type: Array as () => Account[],
            required: true,
        },
        username: {
            type: String,
            default: '',
        },
    },
    emits: ['saved', 'deleted', 'requestAddAccount'],
    data() {
        return {
            dialog: false,
            dialogDelete: false,
            saving: false,
            deleting: false,
            saveError: '',
            deleteError: '',
            touched: blankTouched(),
            editedItem: blankTransactionDraft() as Transaction,
            repeat: blankRepeat(),
            // True while the "discard draft?" confirmation is open.
            discardConfirm: false,
            // Snapshot of the form values when the dialog was opened, used to
            // detect meaningful (unsaved) changes before a dismissal.
            initial: null as { item: any; repeat: any } | null,
            // Sorted copy so the in-place sort never touches the shared list.
            categories: [...CATEGORIES].sort().map((category) => ({
                title: category,
                value: category,
            })),
            transactionTypes: TRANSACTION_TYPES,
            frequencyOptions: [
                { title: 'Daily', value: 'daily' },
                { title: 'Weekly', value: 'weekly' },
                { title: 'Monthly', value: 'monthly' },
                { title: 'Yearly', value: 'yearly' },
            ],
        };
    },
    computed: {
        formTitle(): string {
            if ((this as any).editedItem.id) return 'Edit Transaction';
            return (this as any).repeatActive ? 'New Recurring Transaction' : 'New Transaction';
        },
        // Recurring rules only exist for income, expenses and transfers.
        canRepeat(): boolean {
            return !(this as any).editedItem.id
                && RECURRING_TRANSACTION_TYPES.includes((this as any).editedItem.transaction_type);
        },
        repeatActive(): boolean {
            return (this as any).canRepeat && (this as any).repeat.enabled;
        },
        repeatIntervalValid(): boolean {
            const interval = Number((this as any).repeat.interval);
            return Number.isInteger(interval) && interval >= 1;
        },
        repeatRangeValid(): boolean {
            return isRecurrenceRangeValid(
                (this as any).editedItem.date,
                (this as any).repeat.end_date,
            );
        },
        // Same schedule semantics as the Recurring page: start_date (the entry's
        // date) is the first occurrence, each following occurrence advances by
        // one interval.
        repeatSummary(): string {
            return schedulePreview(
                (this as any).editedItem.date,
                (this as any).repeat.frequency,
                Number((this as any).repeat.interval) || 1,
                (this as any).repeat.end_date,
            );
        },
        internalAccounts(): Array<{ title: string; value: string }> {
            return ((this as any).accounts as Account[]).map((account) => ({
                title: account.account_name,
                value: String(account.id),
            }));
        },
        isFormValid(): boolean {
            const base = isTransactionFormValid((this as any).editedItem, (this as any).accounts);
            if (!(this as any).repeatActive) return base;
            return base && (this as any).repeatIntervalValid && (this as any).repeatRangeValid;
        },
        missingSummary(): string {
            return missingTransactionSummary((this as any).editedItem, (this as any).accounts);
        },
        transferNeedsSecondAccount(): boolean {
            return (this as any).editedItem.transaction_type === 'Transfer'
                && ((this as any).accounts as Account[]).length < 2;
        },
        // Meaningful changes against the values captured when the form opened,
        // including prefilled defaults in edit mode and repetition choices.
        dirty(): boolean {
            const i = (this as any).initial;
            if (!i) return false;
            const e = (this as any).editedItem;
            const r = (this as any).repeat;
            const sameTotal = Number(e.total || 0) === Number(i.item.total || 0);
            return (
                String(e.title || '') !== String(i.item.title || '')
                || e.date !== i.item.date
                || e.transaction_type !== i.item.transaction_type
                || String(e.account_id || '') !== String(i.item.account_id || '')
                || String(e.category || '') !== String(i.item.category || '')
                || String(e.from_account_id || '') !== String(i.item.from_account_id || '')
                || String(e.to_account_id || '') !== String(i.item.to_account_id || '')
                || !sameTotal
                || r.enabled !== i.repeat.enabled
                || r.frequency !== i.repeat.frequency
                || Number(r.interval || 0) !== Number(i.repeat.interval || 0)
                || r.end_date !== i.repeat.end_date
            );
        },
    },
    created() {
        (this as any).__stopModalA11y = watchModalA11y(
            'transaction-dialog',
            () => Boolean((this as any).dialog || (this as any).dialogDelete),
        );
    },
    beforeUnmount() {
        (this as any).__stopModalA11y?.();
        (this as any).__stopDialogKeydown?.();
    },
    watch: {
        dialog(open: boolean) {
            if (open) {
                (this as any).__dialogKeydown = (event: KeyboardEvent) => {
                    if (event.key === 'Escape') (this as any).attemptClose();
                };
                document.addEventListener('keydown', (this as any).__dialogKeydown);
                (this as any).__stopDialogKeydown = () => {
                    document.removeEventListener('keydown', (this as any).__dialogKeydown);
                    (this as any).__dialogKeydown = null;
                };
            } else if ((this as any).__stopDialogKeydown) {
                (this as any).__stopDialogKeydown();
            }
        },
    },
    methods: {
        getCategoryStyle(category: string) {
            return getCategoryStyleUtil(category);
        },
        getTransactionTypeStyle(type: string): { icon: string; color: string } {
            switch (type) {
                case 'Income': return { icon: 'mdi-trending-up', color: 'success' };
                case 'Expense': return { icon: 'mdi-trending-down', color: 'error' };
                case 'Transfer': return { icon: 'mdi-swap-horizontal', color: 'info' };
                case 'External Deposit': return { icon: 'mdi-cash-plus', color: 'success' };
                case 'External Withdrawal': return { icon: 'mdi-cash-minus', color: 'error' };
                default: return { icon: 'mdi-swap-horizontal', color: 'info' };
            }
        },
        /**
         * `preferredAccountId` lets the host reopen the form with the account
         * that was just created from the zero-account intercept preselected,
         * even when there is more than one account.
         */
        openCreate(preferredAccountId?: number | string | null) {
            // Never open a blank, permanently-disabled form. Ask the host to
            // collect an account first; it can reopen this dialog afterwards.
            if (!(this as any).accounts || (this as any).accounts.length === 0) {
                (this as any).$emit('requestAddAccount');
                return;
            }
            const draft = newTransactionDraft((this as any).accounts, todayLocalISO());
            if (preferredAccountId !== undefined && preferredAccountId !== null && preferredAccountId !== '') {
                const match = ((this as any).accounts as Account[])
                    .find((account) => String(account.id) === String(preferredAccountId));
                if (match) draft.account_id = String(match.id);
            }
            (this as any).editedItem = draft;
            (this as any).touched = blankTouched();
            (this as any).repeat = blankRepeat();
            (this as any).saveError = '';
            (this as any).captureInitial();
            (this as any).dialog = true;
        },
        openEdit(item: Transaction) {
            const copy: any = { ...item };
            const total = Number(copy.total);
            if (total < 0) copy.total = Math.abs(total);
            (this as any).editedItem = copy;
            (this as any).touched = blankTouched();
            (this as any).captureInitial();
            (this as any).saveError = '';
            (this as any).dialog = true;
        },
        openDelete(item: Transaction) {
            (this as any).editedItem = { ...item };
            (this as any).deleteError = '';
            (this as any).dialogDelete = true;
        },
        /** Record the values the form started from so dismissals can detect drift. */
        captureInitial() {
            (this as any).initial = {
                item: { ...(this as any).editedItem },
                repeat: { ...(this as any).repeat },
            };
        },
        /** Single dismissal handler for Cancel, the close icon and Escape. */
        attemptClose() {
            if ((this as any).discardConfirm) return;
            if (!(this as any).dirty) return (this as any).closeNow();
            (this as any).discardConfirm = true;
        },
        /** Actually close the form and drop the draft. */
        closeNow() {
            (this as any).dialog = false;
            (this as any).$nextTick(() => {
                (this as any).editedItem = blankTransactionDraft();
                (this as any).touched = blankTouched();
                (this as any).repeat = blankRepeat();
                (this as any).initial = null;
                (this as any).saveError = '';
            });
        },
        /** Stay open: dismiss the confirmation and leave values + focus untouched. */
        keepEditing() {
            (this as any).discardConfirm = false;
        },
        /** Discard the draft and close. */
        discardDraft() {
            (this as any).discardConfirm = false;
            (this as any).closeNow();
        },
        closeDelete() {
            (this as any).dialogDelete = false;
            (this as any).$nextTick(() => {
                (this as any).editedItem = blankTransactionDraft();
                (this as any).deleteError = '';
            });
        },
        fieldError(field: keyof TouchedFields): string[] {
            if (!(this as any).touched[field]) return [];
            const missing = missingTransactionFields((this as any).editedItem, (this as any).accounts);

            if (field === 'from_account_id') {
                if (missing.includes('a second account to record a transfer')) {
                    return ['Add a second account to record a transfer.'];
                }
                if (missing.includes('two different accounts')) return ['Choose two different accounts.'];
                return missing.includes('a from account') ? ['Choose a from account.'] : [];
            }
            if (field === 'to_account_id') {
                if (missing.includes('a second account to record a transfer')) return [];
                if (missing.includes('two different accounts')) return ['Choose two different accounts.'];
                return missing.includes('a to account') ? ['Choose a to account.'] : [];
            }

            const labels: Record<string, string> = {
                transaction_type: 'a transaction type',
                date: 'a date',
                title: 'a title',
                total: 'an amount greater than zero',
                account_id: 'an account',
                category: 'a category',
            };
            const messages: Record<string, string> = {
                transaction_type: 'Choose a transaction type.',
                date: 'Choose a date.',
                title: 'Enter a title.',
                total: 'Enter an amount greater than zero.',
                account_id: 'Choose an account.',
                category: 'Choose a category.',
            };
            const label = labels[field];
            const message = messages[field];
            return label && message && missing.includes(label) ? [message] : [];
        },
        save() {
            if (!(this as any).isFormValid || (this as any).saving) return;
            const item: any = { ...(this as any).editedItem };
            item.owner_id = (this as any).username;
            if (item.transaction_type === 'Transfer') {
                item.account_id = null;
                item.category = 'Account Transfer';
            } else {
                item.from_account_id = null;
                item.to_account_id = null;
            }
            const isNew = !item.id;
            const recurring = (this as any).repeatActive;
            let request: any;
            if (recurring) {
                // A rule is not a posted transaction: its occurrences stay due
                // until the user confirms them on the Recurring page.
                request = axios.post('/recurring-transactions/', {
                    title: item.title,
                    transaction_type: item.transaction_type,
                    category: item.transaction_type === 'Transfer' ? 'Transfer' : item.category,
                    total: Number(item.total),
                    frequency: (this as any).repeat.frequency,
                    interval: Number((this as any).repeat.interval),
                    start_date: item.date,
                    end_date: (this as any).repeat.end_date || null,
                    active: true,
                    ...(item.transaction_type === 'Transfer'
                        ? { from_account_id: item.from_account_id, to_account_id: item.to_account_id }
                        : { account_id: item.account_id }),
                });
            } else {
                request = isNew
                    ? axios.post('/transactions/create/', item)
                    : axios.patch(`/transactions/update/${item.id}/`, item);
            }
            (this as any).saving = true;
            (this as any).saveError = '';
            request
                .then((response: any) => {
                    const transaction = isNew
                        ? response.data
                        : (response.data.updated_transaction ?? response.data);
                    (this as any).$emit('saved', { transaction, isNew, recurring });
                    (this as any).closeNow();
                })
                .catch((error: any) => {
                    // Keep the dialog and the typed values so the user can retry.
                    (this as any).saveError = error?.response?.data?.error
                        || error?.response?.data?.details
                        || 'Could not save that transaction.';
                })
                .finally(() => {
                    (this as any).saving = false;
                });
        },
        confirmDelete() {
            const id = (this as any).editedItem.id;
            (this as any).deleting = true;
            (this as any).deleteError = '';
            axios.delete(`/transactions/delete/${id}/`)
                .then(() => {
                    (this as any).$emit('deleted', { id });
                    (this as any).closeDelete();
                })
                .catch((error: any) => {
                    (this as any).deleteError = error?.response?.data?.error || 'Could not delete that transaction.';
                })
                .finally(() => {
                    (this as any).deleting = false;
                });
        },
    },
};
</script>

<style scoped>
.modern-dialog {
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    box-shadow: 0 18px 44px rgba(15, 23, 42, 0.14);
}

.transaction-dialog__missing {
    flex: 1 1 auto;
    min-width: 12rem;
}

.repeat-summary {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.8125rem;
    margin: 0 0 0.5rem;
}

.discard-draft-description {
    overflow-wrap: anywhere;
    white-space: normal;
}

:deep(.v-switch .v-selection-control__input input) {
    opacity: 0;
}

:deep(.v-switch .v-selection-control) {
    gap: 12px;
}

:deep(.v-field) {
    border-radius: 12px;
}

:deep(.transaction-dialog-field .v-field) {
    background: var(--bb-surface, #ffffff);
    border: 1px solid #d1d5db;
    border-radius: 12px;
    min-height: 52px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

:deep(.transaction-dialog-field .v-field__input) {
    min-height: 52px;
    padding-inline: 12px;
}

:deep(.transaction-dialog-field .v-field__prepend-inner) {
    padding-inline-start: 10px;
}

:deep(.transaction-dialog-field .v-field__append-inner),
:deep(.transaction-dialog-field .v-field__clearable) {
    padding-inline-end: 10px;
}

:deep(.transaction-dialog-field .v-field__outline) {
    display: none;
}

:deep(.transaction-dialog-field .v-field--focused) {
    border-color: #4CAF50;
    box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12);
}

:deep(.transaction-dialog-field .v-field--error) {
    border-color: #ef4444;
}

:deep(.transaction-dialog-field .v-field-label--floating) {
    background: var(--bb-surface, #ffffff);
    padding: 0 6px;
}
</style>

<template>
    <!-- Create / edit account. One dialog for both modes so the two forms
         cannot drift apart again. Opened through a template ref:
         openCreate() or openEdit(account). -->
    <v-dialog v-model="dialog" max-width="520px" persistent aria-labelledby="account-dialog-title"
        aria-describedby="account-dialog-subtitle">
        <v-card class="modern-dialog" rounded="xl">
            <v-card-title class="pa-6 pb-2">
                <div class="d-flex align-center">
                    <v-avatar size="40" class="me-3 budget-gradient">
                        <v-icon color="white">{{ isEdit ? 'mdi-pencil' : 'mdi-plus' }}</v-icon>
                    </v-avatar>
                    <div class="min-w-0">
                        <h3 id="account-dialog-title" class="text-h5 font-weight-bold budget-text-gradient mb-0">
                            {{ isEdit ? 'Edit Account' : 'New Account' }}
                        </h3>
                        <p id="account-dialog-subtitle" class="text-caption text-grey-darken-1 mb-0">
                            {{ isEdit ? 'Update the account details' : 'Add an account to start tracking' }}
                        </p>
                    </div>
                    <v-btn icon="mdi-close" variant="text" class="ms-auto" aria-label="Close account dialog"
                        @click="cancel" />
                </div>
            </v-card-title>

            <v-card-text class="pa-6 pt-2">
                <v-container class="pa-0">
                    <v-row dense>
                        <v-col cols="12">
                            <v-select v-model="form.account_type" :items="accountTypeOptions" label="Account type"
                                variant="outlined" rounded="lg"
                                :prepend-inner-icon="getAccountTypeIcon(form.account_type)" required
                                :error-messages="fieldError('account_type')"
                                @update:model-value="touched.account_type = true" />
                        </v-col>
                        <v-col cols="12">
                            <v-text-field v-model="form.account_name" label="Account name" variant="outlined"
                                rounded="lg" prepend-inner-icon="mdi-account" required
                                :error-messages="fieldError('account_name')"
                                @blur="touched.account_name = true" />
                        </v-col>
                        <v-col v-if="showInstitution" cols="12">
                            <v-combobox v-model="form.bank" :items="institutions" label="Bank or institution"
                                variant="outlined" rounded="lg" prepend-inner-icon="mdi-bank"
                                :required="institutionRequired" :hint="institutionHelper" persistent-hint
                                :error-messages="fieldError('bank')"
                                @update:model-value="touched.bank = true" />
                        </v-col>

                        <template v-if="isCredit">
                            <v-col cols="12" sm="6">
                                <v-text-field v-model.number="form.credit_limit" label="Credit limit" type="number"
                                    min="0" step="0.01" variant="outlined" rounded="lg"
                                    prepend-inner-icon="mdi-credit-card-lock" hint="The card's total limit."
                                    persistent-hint />
                            </v-col>
                            <v-col cols="12" sm="6">
                                <v-text-field v-model.number="form.total" label="Available credit" type="number"
                                    step="0.01" variant="outlined" rounded="lg"
                                    prepend-inner-icon="mdi-currency-usd" hint="Limit minus what is already used."
                                    persistent-hint />
                            </v-col>
                            <v-col cols="12">
                                <v-alert type="info" variant="tonal" density="compact">
                                    <div class="d-flex justify-space-between align-center">
                                        <span class="text-caption">Used credit</span>
                                        <span class="font-weight-bold">{{ formatMoney(usedCredit) }}</span>
                                    </div>
                                </v-alert>
                                <v-alert type="warning" variant="tonal" density="compact" class="mt-2">
                                    <small>Card purchases are recorded as <strong>expenses</strong>. Card payments
                                        are <strong>transfers</strong> from a bank account, not income.</small>
                                </v-alert>
                            </v-col>
                        </template>
                        <v-col v-else cols="12">
                            <v-text-field v-model.number="form.total"
                                :label="isEdit ? 'Current balance' : 'Opening balance'" type="number" step="0.01"
                                variant="outlined" rounded="lg" prepend-inner-icon="mdi-currency-usd"
                                hint="Optional — leave at $0.00 when the account has no balance yet."
                                persistent-hint />
                        </v-col>
                    </v-row>
                </v-container>

                <v-alert v-if="saveError" type="error" variant="tonal" density="compact" class="mt-4">
                    {{ saveError }}
                </v-alert>
            </v-card-text>

            <v-card-actions class="pa-6 pt-0 flex-wrap">
                <v-btn v-if="isEdit" color="error" variant="outlined" rounded="lg" :disabled="saving"
                    @click="remove">
                    <v-icon start>mdi-delete</v-icon>
                    Delete
                </v-btn>
                <span v-if="missingSummary" class="account-dialog__missing text-caption text-grey-darken-1"
                    aria-live="polite">
                    {{ missingSummary }}
                </span>
                <v-spacer></v-spacer>
                <v-btn variant="outlined" rounded="lg" :disabled="saving" @click="cancel">
                    Cancel
                </v-btn>
                <v-btn color="primary" rounded="lg" class="px-4" :disabled="!isValid" :loading="saving"
                    @click="save">
                    {{ isEdit ? 'Update Account' : 'Create' }}
                </v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script lang="ts">
import axios from '@/services/api';
import { ACCOUNT_TYPES, accountTypeIcon } from '@/constants/taxonomy';
import { toMoneyNumber } from '@/services/money';
import {
    accountPayload,
    institutionHelperText,
    institutionRequiredFor,
    isAccountFormValid,
    isCreditAccount,
    missingAccountFields,
    missingAccountSummary,
    showsInstitutionField,
} from '@/services/accountForm';
import { watchModalA11y } from '@/composables/useModalA11y';

interface AccountLike {
    id: number;
    account_type: string;
    account_name: string;
    bank?: string;
    total?: number;
    credit_limit?: number | null;
}

type TouchedField = 'account_type' | 'account_name' | 'bank';

interface Data {
    dialog: boolean;
    mode: 'create' | 'edit';
    editingId: number;
    saving: boolean;
    saveError: string;
    touched: Record<TouchedField, boolean>;
    /** Existing institution names, so the user picks one instead of retyping it. */
    institutions: string[];
    form: {
        account_type: string;
        account_name: string;
        bank: string;
        total: number | string;
        credit_limit: number | string | null;
    };
}

const blankForm = () => ({
    account_type: '',
    account_name: '',
    bank: '',
    total: 0,
    credit_limit: null as number | string | null,
});

export default {
    name: 'AccountDialog',
    props: {
        username: {
            type: String,
            required: true,
        },
    },
    emits: ['saved', 'deleted', 'cancelled'],
    data(): Data {
        return {
            dialog: false,
            mode: 'create',
            editingId: 0,
            saving: false,
            saveError: '',
            touched: { account_type: false, account_name: false, bank: false },
            institutions: [],
            form: blankForm(),
        };
    },
    computed: {
        isEdit(): boolean {
            return (this as any).mode === 'edit';
        },
        isCredit(): boolean {
            return isCreditAccount((this as any).form.account_type);
        },
        showInstitution(): boolean {
            return showsInstitutionField((this as any).form.account_type);
        },
        institutionRequired(): boolean {
            return institutionRequiredFor((this as any).form.account_type);
        },
        institutionHelper(): string {
            return institutionHelperText((this as any).form.account_type);
        },
        isValid(): boolean {
            return isAccountFormValid((this as any).form);
        },
        missingSummary(): string {
            return missingAccountSummary((this as any).form);
        },
        usedCredit(): number {
            const limit = toMoneyNumber((this as any).form.credit_limit);
            const available = toMoneyNumber((this as any).form.total);
            return Math.max(0, limit - available);
        },
        accountTypeOptions() {
            // Shared canonical list; see @/constants/taxonomy.
            return ACCOUNT_TYPES.map(({ title, value }) => ({
                title,
                value,
                props: { prependIcon: accountTypeIcon(value) },
            }));
        },
    },
    created() {
        (this as any).__stopModalA11y = watchModalA11y(
            'account-dialog',
            () => Boolean((this as any).dialog),
        );
    },
    beforeUnmount() {
        (this as any).__stopModalA11y?.();
    },
    methods: {
        getAccountTypeIcon(accountType: string): string {
            return accountTypeIcon(accountType);
        },
        /** `preset.bank` pre-fills the institution for a subaccount of that bank. */
        openCreate(preset?: { bank?: string }) {
            this.resetForm();
            (this as any).mode = 'create';
            if (preset?.bank) (this as any).form.bank = preset.bank;
            (this as any).loadInstitutions();
            (this as any).dialog = true;
        },
        openEdit(account: AccountLike) {
            this.resetForm();
            (this as any).mode = 'edit';
            (this as any).editingId = account.id;
            (this as any).form = {
                account_type: account.account_type || '',
                account_name: account.account_name || '',
                bank: account.bank || '',
                total: toMoneyNumber(account.total),
                credit_limit: account.credit_limit ?? null,
            };
            (this as any).loadInstitutions();
            (this as any).dialog = true;
        },
        /**
         * Existing banks for the picker. A failed fetch is not worth blocking on:
         * the field stays free text and the API still resolves the name.
         */
        loadInstitutions() {
            axios.get(`/accounts/institutions/${(this as any).username}/`)
                .then((response: any) => {
                    (this as any).institutions = (response.data || []).map((row: any) => row.name);
                })
                .catch(() => {
                    (this as any).institutions = [];
                });
        },
        resetForm() {
            (this as any).form = blankForm();
            (this as any).touched = { account_type: false, account_name: false, bank: false };
            (this as any).saveError = '';
            (this as any).saving = false;
            (this as any).editingId = 0;
        },
        cancel() {
            (this as any).dialog = false;
            this.resetForm();
            (this as any).$emit('cancelled');
        },
        fieldError(field: TouchedField): string[] {
            if (!(this as any).touched[field]) return [];
            const missing = missingAccountFields((this as any).form);
            if (field === 'account_type' && missing.includes('an account type')) {
                return ['Choose an account type.'];
            }
            if (field === 'account_name' && missing.includes('an account name')) {
                return ['Enter an account name.'];
            }
            if (field === 'bank' && missing.includes('a bank or institution')) {
                return ['Enter a bank or institution.'];
            }
            return [];
        },
        save() {
            if (!(this as any).isValid || (this as any).saving) return;
            const payload = accountPayload((this as any).form);
            const request = (this as any).isEdit
                ? axios.patch(`/accounts/details/${(this as any).username}/${(this as any).editingId}/`, payload)
                : axios.post('/accounts/', payload);
            (this as any).saving = true;
            (this as any).saveError = '';
            request
                .then((response: any) => {
                    const account = (this as any).isEdit
                        ? (response.data?.updated_account ?? response.data)
                        : response.data;
                    (this as any).$emit('saved', account);
                    (this as any).dialog = false;
                    this.resetForm();
                })
                .catch((error: any) => {
                    // Keep the dialog and the typed values so the user can fix it.
                    (this as any).saveError = error?.response?.data?.error
                        || ((this as any).isEdit
                            ? 'Could not update that account.'
                            : 'Could not create that account.');
                })
                .finally(() => {
                    (this as any).saving = false;
                });
        },
        remove() {
            if (!(this as any).isEdit || (this as any).saving) return;
            (this as any).saving = true;
            (this as any).saveError = '';
            axios.delete(`/accounts/delete/${(this as any).username}/${(this as any).editingId}/`)
                .then(() => {
                    (this as any).$emit('deleted', (this as any).editingId);
                    (this as any).dialog = false;
                    this.resetForm();
                })
                .catch((error: any) => {
                    (this as any).saveError = error?.response?.data?.error || 'Could not delete that account.';
                })
                .finally(() => {
                    (this as any).saving = false;
                });
        },
        formatMoney(value: number): string {
            return `$${toMoneyNumber(value).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            })}`;
        },
    },
};
</script>

<style scoped>
.modern-dialog {
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    box-shadow: 0 18px 44px rgba(15, 23, 42, 0.14);
    color: var(--bb-text-strong, #1f2937);
}

.account-dialog__missing {
    flex: 1 1 auto;
    min-width: 12rem;
}

:deep(.v-field) {
    border-radius: 12px;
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
</style>

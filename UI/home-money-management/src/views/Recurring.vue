<template>
  <div class="bg-gray-50 text-gray-900 font-sans antialiased">
    <AppHeader :userData="userData" />

    <main id="main-content" tabindex="-1" class="w-full px-4 sm:px-6 py-6">
      <div class="page-heading">
        <div>
          <h1 class="text-gray-900 text-3xl font-bold tracking-tight">Recurring Transactions</h1>
          <p class="text-gray-500">Confirm due bills, income, transfers, and subscriptions before they affect balances.</p>
        </div>
        <button type="button" class="bb-button bb-button-primary" @click="openNew">New Rule</button>
      </div>

      <section class="due-panel">
        <div class="panel-header">
          <div>
            <h2>Due Soon</h2>
            <p>Generated through {{ formatDate(throughDate) }}</p>
          </div>
          <v-btn class="due-refresh-button" variant="outlined" :loading="loadingDue" @click="loadDue">Refresh</v-btn>
        </div>
        <div v-if="dueItems.length" class="due-list">
          <article v-for="item in dueItems" :key="item.occurrence_id" class="due-item">
            <div>
              <p class="due-title">{{ item.title }}</p>
              <p class="due-meta">{{ item.due_date }} · {{ item.transaction_type }} · ${{ item.total.toLocaleString('en-US', { minimumFractionDigits: 2 }) }}</p>
            </div>
            <div class="due-actions">
              <v-btn color="primary" size="small" :disabled="item.status !== 'due'" @click="postDue(item)">Post</v-btn>
              <v-btn variant="outlined" size="small" :disabled="item.status !== 'due'" @click="skipDue(item)">Skip</v-btn>
            </div>
          </article>
        </div>
        <div v-else class="empty-state">
          <p class="empty-title">Nothing due</p>
          <p class="empty-text">Nothing due in the next few days.</p>
        </div>
      </section>

      <section class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-6">
        <div v-if="rules.length === 0" class="table-empty-state">
          No recurring rules yet.
        </div>
        <template v-else>
        <div class="bb-phone-table-scroll">
        <table class="bb-phone-min-table-compact w-full text-left border-collapse">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-100">
              <th class="px-5 py-4 text-xs font-bold uppercase text-gray-500">Rule</th>
              <th class="px-5 py-4 text-xs font-bold uppercase text-gray-500">Schedule</th>
              <th class="px-5 py-4 text-xs font-bold uppercase text-gray-500">Next Due</th>
              <th class="px-5 py-4 text-xs font-bold uppercase text-gray-500 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="rule in rules" :key="rule.id">
              <td class="px-5 py-4">
                <p class="font-semibold">{{ rule.title }}</p>
                <p class="text-sm text-gray-500">{{ rule.transaction_type }} · {{ rule.category }} · ${{ rule.total.toLocaleString('en-US', { minimumFractionDigits: 2 }) }}</p>
              </td>
              <td class="px-5 py-4">{{ scheduleLabel(rule.frequency, rule.interval, rule.end_date) }}</td>
              <td class="px-5 py-4">{{ rule.next_due_date }}</td>
              <td class="px-5 py-4 text-right">
                <v-btn icon="mdi-pencil" size="small" variant="text" :aria-label="`Edit ${rule.title}`" title="Edit" @click="editRule(rule)"></v-btn>
                <v-btn icon="mdi-delete" size="small" variant="text" color="error" :aria-label="`Delete ${rule.title}`" title="Delete" @click="deleteRule(rule)"></v-btn>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
        </template>
      </section>
    </main>

    <v-dialog v-model="dialog" max-width="660" persistent aria-labelledby="recurring-dialog-title"
      aria-describedby="recurring-dialog-subtitle">
      <v-card rounded="lg">
        <v-card-title class="pa-5">
          <div class="recurring-dialog-header d-flex">
            <div class="recurring-dialog-copy min-w-0">
              <h2 id="recurring-dialog-title" class="text-h6 font-weight-bold mb-0">
                {{ editingId ? 'Edit Rule' : 'New Rule' }}
              </h2>
              <p id="recurring-dialog-subtitle" class="recurring-dialog-subtitle text-caption text-grey-darken-1 mb-0">
                Schedule a recurring income, expense or transfer.
              </p>
            </div>
            <v-btn icon="mdi-close" variant="text" class="recurring-dialog-close" aria-label="Close recurring rule dialog"
              @click="closeDialog" />
          </div>
        </v-card-title>
        <v-card-text class="pa-5 pt-0 recurring-rule-form">
          <v-row>
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-type">Type</label>
              <v-select id="recurring-type" v-model="form.transaction_type" :items="transactionTypes" label="Type"></v-select>
            </v-col>
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-start-date">Start date</label>
              <DateField id="recurring-start-date" v-model="form.start_date" label="Start date"></DateField>
            </v-col>
          </v-row>
          <v-row>
            <v-col cols="12" md="8">
              <label class="form-visible-label" for="recurring-title">Title</label>
              <v-text-field id="recurring-title" v-model="form.title" label="Title"></v-text-field>
            </v-col>
            <v-col cols="12" md="4">
              <label class="form-visible-label" for="recurring-amount">Amount</label>
              <v-text-field id="recurring-amount" v-model="form.total" type="number" step="0.01" label="Amount"></v-text-field>
            </v-col>
          </v-row>
          <v-row>
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-category">Category</label>
              <v-select id="recurring-category" v-model="form.category" :items="categories" label="Category"></v-select>
            </v-col>
            <v-col cols="12" md="3">
              <label class="form-visible-label" for="recurring-frequency">Frequency</label>
              <v-select id="recurring-frequency" v-model="form.frequency" :items="frequencies" label="Frequency"></v-select>
            </v-col>
            <v-col cols="12" md="3">
              <label class="form-visible-label" for="recurring-interval">Interval</label>
              <v-text-field id="recurring-interval" v-model="form.interval" type="number" min="1" label="Interval"></v-text-field>
            </v-col>
          </v-row>
          <v-row v-if="form.transaction_type === 'Transfer'">
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-from-account">From account</label>
              <v-select id="recurring-from-account" v-model="form.from_account_id" :items="accountOptions" item-title="title" item-value="value" label="From account"></v-select>
            </v-col>
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-to-account">To account</label>
              <v-select id="recurring-to-account" v-model="form.to_account_id" :items="accountOptions" item-title="title" item-value="value" label="To account"></v-select>
            </v-col>
          </v-row>
          <template v-else>
            <label class="form-visible-label" for="recurring-account">Account</label>
            <v-select id="recurring-account" v-model="form.account_id" :items="accountOptions" item-title="title" item-value="value" label="Account"></v-select>
          </template>
          <v-row>
            <v-col cols="12" md="6">
              <label class="form-visible-label" for="recurring-end-date">Repeat until (optional)</label>
              <DateField id="recurring-end-date" v-model="form.end_date" label="Repeat until (optional)" clearable
                :error-messages="rangeValid ? [] : ['Choose a date on or after the start date.']"></DateField>
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <p class="schedule-preview">{{ schedulePreview }}</p>
            </v-col>
          </v-row>
          <v-alert v-if="saveError" type="error" variant="tonal" density="compact" class="mt-2">
            {{ saveError }}
          </v-alert>
        </v-card-text>
        <v-card-actions class="pa-5 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="outlined" size="large" rounded="lg" @click="closeDialog">Cancel</v-btn>
          <v-btn color="primary" variant="flat" size="large" rounded="lg" :disabled="!isFormValid"
            @click="saveRule">{{ editingId ? 'Save changes' : 'Save' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="discardConfirm" max-width="500" persistent aria-labelledby="discard-recurring-title">
      <v-card rounded="xl">
        <v-card-title class="pa-5 pb-2">
          <h3 id="discard-recurring-title" class="text-h5 font-weight-bold">Discard draft?</h3>
        </v-card-title>
        <v-card-text>Discard your unsaved recurring rule?</v-card-text>
        <v-card-actions class="pa-5 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="outlined" @click="keepEditing">Keep editing</v-btn>
          <v-btn color="error" @click="discardDraft">Discard draft</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import axios from '@/services/api'
import { getStoredSession } from '@/services/session'
import { formatCalendarDate, todayLocalISO } from '@/services/calendarDate'
import { isRecurrenceRangeValid, scheduleLabel, schedulePreview } from '@/services/recurringSchedule'
import AppHeader from '@/components/AppHeader.vue'
import DateField from '@/components/DateField.vue'
import { watchModalA11y } from '@/composables/useModalA11y'
import { RECURRING_CATEGORIES, RECURRING_TRANSACTION_TYPES } from '@/constants/taxonomy'

interface Account {
  id: number
  account_name: string
}

interface RecurringRule {
  id: number
  title: string
  transaction_type: string
  category: string
  total: number
  account_id?: string | null
  from_account_id?: string | null
  to_account_id?: string | null
  frequency: string
  interval: number
  start_date: string
  next_due_date: string
  end_date?: string | null
  active: boolean
}

interface DueItem extends RecurringRule {
  occurrence_id: number
  due_date: string
  status: string
}

const blankForm = () => ({
  title: '',
  transaction_type: 'Expense',
  category: 'Bills and utilities',
  total: 0,
  account_id: '',
  from_account_id: '',
  to_account_id: '',
  frequency: 'monthly',
  interval: 1,
  start_date: todayLocalISO(),
  end_date: '',
  active: true,
})

export default defineComponent({
  name: 'Recurring',
  components: { AppHeader, DateField },
  data() {
    const through = new Date()
    through.setDate(through.getDate() + 3)
    return {
      userData: { user: {} } as any,
      accounts: [] as Account[],
      rules: [] as RecurringRule[],
      dueItems: [] as DueItem[],
      throughDate: todayLocalISO(through),
      loadingDue: false,
      dialog: false,
      editingId: null as number | null,
      saveError: '',
      form: blankForm(),
      initialForm: null as ReturnType<typeof blankForm> | null,
      discardConfirm: false,
      transactionTypes: [...RECURRING_TRANSACTION_TYPES],
      frequencies: ['daily', 'weekly', 'monthly', 'yearly'],
      categories: [...RECURRING_CATEGORIES],
    }
  },
  computed: {
    accountOptions(): Array<{ title: string; value: string }> {
      return this.accounts.map((account) => ({ title: account.account_name, value: String(account.id) }))
    },
    intervalValid(): boolean {
      const interval = Number(this.form.interval)
      return Number.isInteger(interval) && interval >= 1
    },
    rangeValid(): boolean {
      return isRecurrenceRangeValid(this.form.start_date, this.form.end_date)
    },
    schedulePreview(): string {
      return schedulePreview(
        this.form.start_date,
        this.form.frequency,
        Number(this.form.interval) || 1,
        this.form.end_date,
      )
    },
    isFormValid(): boolean {
      const base = !!this.form.title && !!this.form.category && Number(this.form.total) > 0 && !!this.form.start_date
        && this.intervalValid && this.rangeValid
      if (this.form.transaction_type === 'Transfer') {
        return base && !!this.form.from_account_id && !!this.form.to_account_id && this.form.from_account_id !== this.form.to_account_id
      }
      return base && !!this.form.account_id
    },
  },
  created() {
    (this as any).__stopModalA11y = watchModalA11y('recurring-dialog', () => Boolean((this as any).dialog));
    (this as any).__recurringKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (this as any).dialog) (this as any).closeDialog();
    };
    document.addEventListener('keydown', (this as any).__recurringKeydown);
  },
  beforeUnmount() {
    (this as any).__stopModalA11y?.();
    document.removeEventListener('keydown', (this as any).__recurringKeydown);
  },
  mounted() {
    const session = getStoredSession()
    if (session) this.userData.user = session.user
    if (!this.userData.user?.username) {
      this.$router.replace('/')
      return
    }
    this.loadAccounts()
    this.loadRules()
    this.loadDue()
  },
  methods: {
    scheduleLabel,
    formatDate(date: string): string {
      return formatCalendarDate(date)
    },
    openNew() {
      this.editingId = null
      this.form = blankForm()
      this.initialForm = { ...this.form }
      this.saveError = ''
      this.discardConfirm = false
      this.dialog = true
    },
    async loadAccounts() {
      const username = this.userData.user.username
      const response = await axios.get(`/accounts/details/${username}/0`)
      this.accounts = response.data || []
    },
    async loadRules() {
      const response = await axios.get('/recurring-transactions/')
      this.rules = response.data || []
    },
    async loadDue() {
      this.loadingDue = true
      try {
        const response = await axios.get('/recurring-transactions/due/', { params: { through: this.throughDate } })
        this.dueItems = (response.data || []).filter((item: DueItem) => item.status === 'due')
      } finally {
        this.loadingDue = false
      }
    },
    editRule(rule: RecurringRule) {
      this.editingId = rule.id
      this.form = {
        title: rule.title,
        transaction_type: rule.transaction_type,
        category: rule.category,
        total: rule.total,
        account_id: rule.account_id || '',
        from_account_id: rule.from_account_id || '',
        to_account_id: rule.to_account_id || '',
        frequency: rule.frequency,
        interval: rule.interval,
        start_date: rule.start_date,
        end_date: rule.end_date || '',
        active: rule.active,
      }
      this.initialForm = { ...this.form }
      this.saveError = ''
      this.dialog = true
    },
    closeDialog() {
      if (this.discardConfirm) return
      if (this.initialForm) {
        const dirty = JSON.stringify(this.form) !== JSON.stringify(this.initialForm)
        if (dirty) {
          this.discardConfirm = true
          return
        }
      }
      this.closeNow()
    },
    keepEditing() {
      this.discardConfirm = false
      this.$nextTick(() => {
        document.querySelector<HTMLInputElement>('#recurring-dialog-title')?.closest('.v-dialog')?.querySelector<HTMLInputElement>('input')?.focus()
      })
    },
    discardDraft() {
      this.discardConfirm = false
      this.closeNow()
    },
    closeNow() {
      this.dialog = false
      this.editingId = null
      this.saveError = ''
      this.form = blankForm()
      this.initialForm = null
    },
    rulePayload() {
      const payload: any = {
        ...this.form,
        total: Number(this.form.total),
        interval: Number(this.form.interval) || 1,
        end_date: this.form.end_date || null,
      }
      if (payload.transaction_type === 'Transfer') {
        delete payload.account_id
      } else {
        delete payload.from_account_id
        delete payload.to_account_id
      }
      return payload
    },
    async saveRule() {
      this.saveError = ''
      try {
        if (this.editingId) {
          await axios.patch(`/recurring-transactions/${this.editingId}/`, this.rulePayload())
        } else {
          await axios.post('/recurring-transactions/', this.rulePayload())
        }
      } catch (error: any) {
        this.saveError = error?.response?.data?.error || 'Could not save that recurring rule.'
        return
      }
      this.closeNow()
      this.loadRules()
      this.loadDue()
    },
    async deleteRule(rule: RecurringRule) {
      await axios.delete(`/recurring-transactions/${rule.id}/`)
      this.loadRules()
      this.loadDue()
    },
    async postDue(item: DueItem) {
      await axios.post(`/recurring-transactions/due/${item.occurrence_id}/post/`)
      this.loadDue()
    },
    async skipDue(item: DueItem) {
      await axios.post(`/recurring-transactions/due/${item.occurrence_id}/skip/`)
      this.loadDue()
    },
  },
})
</script>

<style scoped>
.page-heading,
.panel-header,
.due-item,
.due-actions {
  align-items: center;
  display: flex;
}

.recurring-dialog-header {
  align-items: flex-start;
  gap: 0.75rem;
  width: 100%;
}

.recurring-dialog-copy {
  flex: 1 1 auto;
}

.recurring-dialog-subtitle {
  overflow-wrap: anywhere;
  white-space: normal;
}

.recurring-dialog-close {
  flex: 0 0 auto;
  margin-inline-start: 0;
}

.form-visible-label {
  color: var(--bb-text-muted, #6b7280);
  display: block;
  font-size: 0.875rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
}

.recurring-rule-form :deep(.v-field-label) {
  display: none !important;
}

.table-empty-state {
  color: var(--bb-text-muted, #6b7280);
  overflow-wrap: anywhere;
  padding: 3rem 1rem;
  text-align: center;
}

.page-heading,
.panel-header {
  gap: 1rem;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.due-panel {
  background: var(--bb-metric-card-bg, var(--bb-surface, #ffffff));
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  padding: 1.25rem;
  position: relative;
  overflow: hidden;
}

.due-panel::before {
  background: #60a5fa;
  content: '';
  display: block;
  height: 100%;
  left: 0;
  opacity: 0.72;
  position: absolute;
  top: 0;
  width: 4px;
}

.panel-header,
.due-list,
.empty-state {
  position: relative;
}

.panel-header h2,
.due-title {
  color: var(--bb-text-strong, #111827);
  font-weight: 800;
  margin: 0;
}

.schedule-preview {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.875rem;
  margin: 0;
}

.panel-header p,
.due-meta,
.empty-text {
  color: var(--bb-text-muted, #6b7280);
  font-size: 0.875rem;
  margin: 0;
}

.due-list {
  display: grid;
  gap: 0.75rem;
}

.due-item {
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  justify-content: space-between;
  padding: 1rem;
}

.due-actions {
  gap: 0.5rem;
}

.due-refresh-button {
  background: var(--bb-surface, #ffffff) !important;
  border-color: rgba(76, 175, 80, 0.35) !important;
  color: #2e7d32 !important;
}

.due-refresh-button :deep(.v-btn__content),
.due-refresh-button :deep(.v-icon) {
  color: inherit !important;
}

.empty-state {
  align-items: center;
  background: var(--bb-surface-soft, #f9fafb);
  border: 1px solid var(--bb-border-soft, #f3f4f6);
  border-radius: 0.75rem;
  display: flex;
  justify-content: space-between;
  padding: 1rem;
}

.empty-title {
  color: var(--bb-text-strong, #111827);
  font-size: 0.95rem;
  font-weight: 800;
  margin: 0;
}

@media (max-width: 768px) {
  .page-heading,
  .panel-header,
  .due-item {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>

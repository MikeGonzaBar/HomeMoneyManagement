<template>
    <!-- One card for the two pre-data stages. The dashboard used to show the
         full analytics layout with zeros; this keeps the first run linear:
         add an account, add a transaction, then the insights appear. -->
    <section class="dashboard-onboarding" :class="`is-${stage}`" :aria-labelledby="titleId">
        <div class="dashboard-onboarding__copy">
            <p class="dashboard-onboarding__eyebrow">{{ stage === 'no-accounts' ? 'Get started' : 'Next step' }}</p>
            <h1 :id="titleId" class="dashboard-onboarding__title">
                {{ stage === 'no-accounts' ? 'Add your first account' : 'Your account is ready' }}
            </h1>
            <p class="dashboard-onboarding__text">
                <template v-if="stage === 'no-accounts'">
                    Add the account you want to track, then record your first transaction. Budgets and
                    charts appear as soon as there is data to show.
                </template>
                <template v-else>
                    Record your first transaction to unlock the full dashboard.
                </template>
            </p>

            <ol v-if="stage === 'no-accounts'" class="dashboard-onboarding__steps">
                <li class="is-active">
                    <span class="dashboard-onboarding__step-number">1</span>
                    <span>Add account</span>
                </li>
                <li>
                    <span class="dashboard-onboarding__step-number">2</span>
                    <span>Add a transaction</span>
                </li>
                <li>
                    <span class="dashboard-onboarding__step-number">3</span>
                    <span>See your insights</span>
                </li>
            </ol>
            <p v-else class="dashboard-onboarding__hint">
                Budgets, spending charts and recurring bills appear once you have transactions.
            </p>

            <div class="dashboard-onboarding__actions">
                <button v-if="stage === 'no-accounts'" type="button" class="bb-button bb-button-primary"
                    @click="$emit('addAccount')">
                    Add your first account
                </button>
                <button v-else type="button" class="bb-button bb-button-primary" @click="$emit('addTransaction')">
                    Add transaction
                </button>
                <button type="button" class="bb-button bb-button-secondary" @click="$emit('importStatement')">
                    Import a bank statement instead
                </button>
            </div>
        </div>

        <div class="dashboard-onboarding__art" aria-hidden="true">
            <svg v-if="stage === 'no-accounts'" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M3 8a2 2 0 012-2h12a2 2 0 012 2v1" stroke-linecap="round" stroke-linejoin="round"
                    stroke-width="1.6"></path>
                <path d="M3 8v9a2 2 0 002 2h14a2 2 0 002-2v-6a2 2 0 00-2-2H5" stroke-linecap="round"
                    stroke-linejoin="round" stroke-width="1.6"></path>
                <path d="M16 14h.01" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"></path>
            </svg>
            <svg v-else fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M4 7h16M4 12h10M4 17h7" stroke-linecap="round" stroke-linejoin="round"
                    stroke-width="1.6"></path>
                <path d="M17 13v6m3-3h-6" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"></path>
            </svg>
        </div>
    </section>
</template>

<script lang="ts">
export default {
    name: 'DashboardOnboarding',
    props: {
        stage: {
            type: String as () => 'no-accounts' | 'no-transactions',
            required: true,
        },
    },
    emits: ['addAccount', 'addTransaction', 'importStatement'],
    computed: {
        titleId(): string {
            return `dashboard-onboarding-${(this as any).stage}`;
        },
    },
};
</script>

<style scoped>
.dashboard-onboarding {
    align-items: center;
    background: linear-gradient(135deg, rgba(240, 253, 244, 0.96), rgba(255, 255, 255, 0.98));
    border: 1px solid rgba(76, 175, 80, 0.28);
    border-radius: 1.25rem;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
    display: grid;
    gap: 2rem;
    grid-template-columns: minmax(0, 1fr);
    padding: 2rem;
}

.dashboard-onboarding.is-no-transactions {
    background: linear-gradient(135deg, rgba(239, 246, 255, 0.96), rgba(255, 255, 255, 0.98));
    border-color: rgba(59, 130, 246, 0.26);
    padding: 1.5rem 2rem;
}

.dashboard-onboarding__eyebrow {
    color: #2e7d32;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin: 0 0 0.5rem;
    text-transform: uppercase;
}

.is-no-transactions .dashboard-onboarding__eyebrow {
    color: #1d4ed8;
}

.dashboard-onboarding__title {
    color: var(--bb-text-strong, #1f2937);
    font-size: 1.625rem;
    font-weight: 700;
    line-height: 1.2;
    margin: 0 0 0.5rem;
}

.dashboard-onboarding__text {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.95rem;
    line-height: 1.5rem;
    margin: 0;
    max-width: 42rem;
}

.dashboard-onboarding__steps {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.5rem;
    list-style: none;
    margin: 1.5rem 0 0;
    padding: 0;
}

.dashboard-onboarding__steps li {
    align-items: center;
    color: var(--bb-text-muted, #9ca3af);
    display: inline-flex;
    font-size: 0.875rem;
    font-weight: 600;
    gap: 0.5rem;
}

.dashboard-onboarding__steps li.is-active {
    color: var(--bb-text-strong, #1f2937);
}

.dashboard-onboarding__step-number {
    align-items: center;
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #e5e7eb);
    border-radius: 9999px;
    display: inline-flex;
    font-size: 0.75rem;
    font-weight: 700;
    height: 1.5rem;
    justify-content: center;
    width: 1.5rem;
}

.dashboard-onboarding__steps li.is-active .dashboard-onboarding__step-number {
    background: #2e7d32;
    border-color: #2e7d32;
    color: #ffffff;
}

.dashboard-onboarding__hint {
    color: var(--bb-text-muted, #6b7280);
    font-size: 0.875rem;
    margin: 0.75rem 0 0;
}

.dashboard-onboarding__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 1.5rem;
}

.dashboard-onboarding__art {
    color: rgba(46, 125, 50, 0.28);
    display: none;
    justify-self: center;
    width: 9rem;
}

.is-no-transactions .dashboard-onboarding__art {
    color: rgba(37, 99, 235, 0.24);
    width: 6.5rem;
}

.dashboard-onboarding__art svg {
    height: auto;
    width: 100%;
}

@media (min-width: 768px) {
    .dashboard-onboarding {
        grid-template-columns: minmax(0, 1fr) auto;
    }

    .dashboard-onboarding__art {
        display: block;
    }
}

@media (max-width: 640px) {
    .dashboard-onboarding {
        padding: 1.5rem;
    }

    .dashboard-onboarding__actions {
        flex-direction: column;
    }

    .dashboard-onboarding__actions .bb-button {
        width: 100%;
    }
}

.app-dark .dashboard-onboarding {
    background: linear-gradient(135deg, rgba(20, 83, 45, 0.3), rgba(17, 24, 39, 0.96));
    border-color: rgba(74, 222, 128, 0.22);
}

.app-dark .dashboard-onboarding.is-no-transactions {
    background: linear-gradient(135deg, rgba(30, 64, 175, 0.28), rgba(17, 24, 39, 0.96));
    border-color: rgba(96, 165, 250, 0.24);
}

.app-dark .dashboard-onboarding__steps li.is-active .dashboard-onboarding__step-number {
    background: #4caf50;
    border-color: #4caf50;
}
</style>

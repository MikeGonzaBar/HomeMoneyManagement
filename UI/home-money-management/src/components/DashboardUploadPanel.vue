<template>
    <!-- Secondary first-run path: a statement can create/attach accounts on its
         own, so this is a valid alternative to adding an account by hand. -->
    <section class="dashboard-panel dashboard-upload-panel">
        <div class="dashboard-upload-header">
            <div class="dashboard-widget-header">
                <div class="w-12 h-12 bg-brand-light rounded-xl flex items-center justify-center text-brand-primary shrink-0">
                    <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                            stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
                    </svg>
                </div>
                <div>
                    <h3 id="dashboard-upload-heading" ref="heading" tabindex="-1"
                        class="text-base font-semibold text-gray-800">Bank Statement Upload</h3>
                    <p class="text-sm text-gray-500">Automatically detect transactions from your PDF files</p>
                    <p class="text-xs text-gray-400 mt-1">Sent to Google Gemini for AI extraction. Review extracted transactions before saving.</p>
                </div>
            </div>
        </div>
        <div class="dashboard-upload-body">
            <BankStatementUpload :userData="userData" @statementProcessed="$emit('statementProcessed', $event)"
                @uploadError="$emit('uploadError', $event)" />
        </div>
    </section>
</template>

<script lang="ts">
import BankStatementUpload from '@/components/BankStatementUpload.vue';

export default {
    name: 'DashboardUploadPanel',
    components: { BankStatementUpload },
    props: {
        userData: {
            type: Object,
            required: true,
        },
    },
    emits: ['statementProcessed', 'uploadError'],
    methods: {
        focusHeading() {
            (this as any).$refs.heading?.focus();
        },
    },
};
</script>

<style scoped>
.dashboard-panel {
    background: var(--bb-surface, #ffffff);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    border-radius: 1rem;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.dashboard-upload-panel {
    border-color: #dcfce7;
    padding: 1rem;
}

.dashboard-widget-header {
    align-items: center;
    display: flex;
    gap: 1rem;
    justify-content: flex-start;
}

.dashboard-upload-header {
    padding: 0.5rem 0.5rem 1rem;
}

.dashboard-upload-header .dashboard-widget-header {
    margin-bottom: 0;
}

.dashboard-upload-body {
    background: var(--bb-surface-soft, #f9fafb);
    border: 1px solid var(--bb-border-soft, #f3f4f6);
    border-radius: 0.875rem;
    padding: 0.75rem;
}

@media (min-width: 1024px) {
    .dashboard-upload-panel {
        padding: 1.25rem;
    }

    .dashboard-upload-header {
        padding: 0.75rem 0.75rem 1.25rem;
    }

    .dashboard-upload-body {
        padding: 1rem;
    }
}
</style>

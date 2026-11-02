from django.contrib import admin
from .models import Account, Institution


@admin.register(Institution)
class InstitutionAdmin(admin.ModelAdmin):
    """Django admin configuration for banks and other institutions."""

    list_display = ('id', 'name', 'owner_user', 'created_at')
    list_filter = ('owner_user',)
    search_fields = ('name', 'owner_user__username')
    ordering = ('owner_user', 'name')
    readonly_fields = ('id', 'created_at')


@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):
    """Django admin configuration for financial accounts."""

    list_display = ('id', 'account_name', 'account_type', 'bank', 'total', 'owner')
    list_filter = ('account_type', 'bank', 'owner')
    search_fields = ('account_name', 'owner', 'bank')
    ordering = ('owner', 'account_name')
    readonly_fields = ('id',)
    
    fieldsets = (
        ('Account Information', {
            'fields': ('account_name', 'account_type', 'bank')
        }),
        ('Financial Information', {
            'fields': ('total',)
        }),
        ('Ownership', {
            'fields': ('owner',)
        }),
    )

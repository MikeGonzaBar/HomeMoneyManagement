from decimal import Decimal
from typing import Any

from django.db import models
from django.db.models.functions import Lower

# Cash on hand is not held at an institution. Mirrored by the data migration
# and by the UI's `showsInstitutionField`.
CASH_TYPES = {"efectivo", "cash"}


class Institution(models.Model):
    """
    A bank or other financial institution the user holds accounts with.

    `Account.bank` stays as the human-readable label; this row is the identity
    behind it, so "Banamex" and "BANAMEX" cannot become two institutions.
    """

    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=80)
    owner_user = models.ForeignKey(
        "users.User",
        related_name="institutions",
        on_delete=models.CASCADE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                "owner_user",
                name="account_institution_owner_name_ci",
            ),
        ]

    def __str__(self) -> str:
        """Return the institution name for admin displays."""
        return self.name

    @classmethod
    def for_name(cls, owner_user: Any, name: str) -> "Institution":
        """Get or create this user's institution for `name`, ignoring case."""
        cleaned = " ".join(str(name or "").split())[:80]
        institution, _ = cls.objects.get_or_create(
            owner_user=owner_user,
            name__iexact=cleaned,
            defaults={"name": cleaned},
        )
        return institution


def resolve_institution(owner_user: Any, bank: object, account_type: object) -> Institution | None:
    """Resolve the institution for an account being written; None when it has none."""
    normalized_type = str(account_type or "").replace(" Account", "").strip().lower()
    if normalized_type in CASH_TYPES:
        return None
    if not str(bank or "").strip():
        return None
    return Institution.for_name(owner_user, str(bank))


class Account(models.Model):
    """
    Represents an account in the system.
    Enhanced to support credit card limits.
    """
    
    id = models.AutoField(primary_key=True)
    account_type = models.CharField(max_length=50)
    bank = models.CharField(max_length=80)
    total = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    account_name = models.CharField(max_length=120)
    owner = models.CharField(max_length=150)
    owner_user = models.ForeignKey(
        "users.User",
        related_name="accounts",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )
    
    # Credit card specific fields
    credit_limit = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Credit limit for credit card accounts",
    )
    # Provider-specific data that does not change the generic account balance
    # contract.  Retirement imports use this for the latest verified AFORE
    # statement breakdown.
    retirement_metadata = models.JSONField(default=dict, blank=True)
    # Latest verified card-statement facts.  `total` remains available credit;
    # this metadata makes deferred-payment debt visible without changing that
    # long-standing accounting contract.
    credit_card_metadata = models.JSONField(default=dict, blank=True)

    # The institution behind `bank`. SET_NULL, never CASCADE: deleting a bank
    # must not take the accounts (and their transactions) with it.
    institution = models.ForeignKey(
        Institution,
        related_name="accounts",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )

    class Meta:
        indexes = [
            models.Index(fields=["owner_user", "account_name"]),
            models.Index(fields=["owner"]),
        ]
    
    def __str__(self) -> str:
        """Return a readable account label for admin displays."""
        return f"{self.account_name} ({self.bank})"

    def save(self, *args: Any, **kwargs: Any) -> None:
        """Keep the legacy owner and bank strings aligned with their links."""
        if self.owner_user_id:
            self.owner = self.owner_user.username
        if self.institution_id:
            self.bank = self.institution.name
        super().save(*args, **kwargs)
    
    @property
    def is_credit_card(self) -> bool:
        """Check if this is a credit card account."""
        normalized_type = self.account_type.replace(' Account', '').strip()
        return normalized_type in ['Crédito', 'Credit Card', 'Credit']

    @property
    def is_cash(self) -> bool:
        """Check if this account is cash on hand, which has no institution."""
        return self.account_type.replace(' Account', '').strip().lower() in CASH_TYPES
    
    @property
    def is_liability(self) -> bool:
        """Check if this account represents a liability (debt)."""
        normalized_type = self.account_type.replace(' Account', '').strip()
        return normalized_type in ['Crédito', 'Credit Card', 'Credit', 'Loan', 'Mortgage']
    
    @property
    def net_worth_value(self) -> Decimal:
        """
        Get the value this account contributes to net worth.
        For assets: returns positive balance
        For liabilities: returns negative debt amount
        """
        if self.is_credit_card and self.credit_limit:
            # Credit card: debt = credit_limit - available_credit
            debt = self.credit_limit - self.total
            return -debt  # Negative because it's debt
        elif self.is_liability:
            # Loans/Mortgages: subtract what you owe
            return -self.total
        else:
            # Assets: add what you have
            return self.total
    
    @property
    def available_credit(self) -> Decimal | None:
        """Get available credit for credit cards."""
        if self.is_credit_card and self.credit_limit:
            return self.total  # For credit cards, total represents available credit
        return None
    
    @property
    def used_credit(self) -> Decimal | None:
        """Get used credit amount for credit cards."""
        if self.is_credit_card and self.credit_limit:
            return self.credit_limit - self.total
        return None

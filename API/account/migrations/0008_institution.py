# Generated manually for the institution (bank identity) integration.
from django.db import migrations, models
import django.db.models.deletion
from django.db.models.functions import Lower

# Mirrors CASH_TYPES in account/models.py. Inlined so this migration keeps its
# meaning if that set ever changes.
CASH_TYPES = {"efectivo", "cash"}


def _is_cash(account_type: str) -> bool:
    """Cash on hand is not held at an institution."""
    return account_type.replace(" Account", "").strip().lower() in CASH_TYPES


def backfill_institutions(apps, schema_editor):
    """
    Give every account its institution, folding case variants together.

    The spelling used by the most accounts wins, so a single "BANAMEX" row
    joins the existing "Banamex" institution instead of creating a second one.
    """
    Account = apps.get_model("account", "Account")
    Institution = apps.get_model("account", "Institution")

    accounts = list(
        Account.objects.exclude(owner_user=None).exclude(bank="").order_by("id")
    )

    # (owner_id, casefolded name) -> {spelling: count}, insertion-ordered so a
    # tie keeps the spelling the user entered first.
    spellings: dict[tuple[int, str], dict[str, int]] = {}
    for account in accounts:
        if _is_cash(account.account_type):
            continue
        key = (account.owner_user_id, account.bank.strip().casefold())
        counts = spellings.setdefault(key, {})
        label = account.bank.strip()
        counts[label] = counts.get(label, 0) + 1

    institutions = {}
    for key, counts in spellings.items():
        name = max(counts.items(), key=lambda item: item[1])[0][:80]
        institutions[key] = Institution.objects.create(owner_user_id=key[0], name=name)

    for account in accounts:
        if _is_cash(account.account_type):
            continue
        institution = institutions[(account.owner_user_id, account.bank.strip().casefold())]
        account.institution_id = institution.id
        account.bank = institution.name
        account.save(update_fields=["institution", "bank"])


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0006_rename_users_autht_user_id_7e0a7e_idx_users_autht_user_id_c1eeb0_idx_and_more"),
        ("account", "0007_rename_account_acc_owner__0a182f_idx_account_acc_owner_u_012189_idx_and_more"),
    ]

    operations = [
        migrations.CreateModel(
            name="Institution",
            fields=[
                ("id", models.AutoField(primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=80)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "owner_user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="institutions",
                        to="users.user",
                    ),
                ),
            ],
            options={
                "ordering": ["name"],
                "constraints": [
                    models.UniqueConstraint(
                        Lower("name"),
                        models.F("owner_user"),
                        name="account_institution_owner_name_ci",
                    ),
                ],
            },
        ),
        migrations.AddField(
            model_name="account",
            name="institution",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="accounts",
                to="account.institution",
            ),
        ),
        migrations.RunPython(backfill_institutions, migrations.RunPython.noop),
    ]

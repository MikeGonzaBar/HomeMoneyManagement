from decimal import Decimal

from rest_framework.test import APITestCase

from users.models import AuthToken, User
from .models import Account, Institution


class AccountOwnershipTests(APITestCase):
    """Ownership tests for account endpoints."""

    def setUp(self) -> None:
        """Create two users and one authenticated token."""
        self.alice = User.objects.create(username="alice", first_name="Alice", last_name="User")
        self.alice.set_password("password123")
        self.alice.save()
        self.bob = User.objects.create(username="bob", first_name="Bob", last_name="User")
        self.bob.set_password("password123")
        self.bob.save()
        self.alice_token = AuthToken.issue_for_user(self.alice)

    def auth_as_alice(self) -> None:
        """Authenticate the API test client as Alice."""
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.alice_token.key}")

    def test_create_account_uses_token_owner_not_body_owner(self) -> None:
        self.auth_as_alice()
        response = self.client.post(
            "/accounts/",
            {
                "account_name": "Checking",
                "account_type": "Checking",
                "bank": "Bank",
                "total": "100.00",
                "owner": "bob",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        account = Account.objects.get(id=response.data["id"])
        self.assertEqual(account.owner_user, self.alice)
        self.assertEqual(account.owner, "alice")

    def test_route_username_mismatch_is_forbidden(self) -> None:
        self.auth_as_alice()
        response = self.client.get("/accounts/details/bob/0/")
        self.assertEqual(response.status_code, 403)

    def test_cannot_update_another_users_account(self) -> None:
        bob_account = Account.objects.create(
            owner_user=self.bob,
            account_name="Bob Checking",
            account_type="Checking",
            bank="Bank",
            total="50.00",
        )

        self.auth_as_alice()
        response = self.client.patch(
            f"/accounts/details/alice/{bob_account.id}/",
            {"total": "999.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)
        bob_account.refresh_from_db()
        self.assertEqual(str(bob_account.total), "50.00")


class AccountCreditLimitTests(APITestCase):
    """Adding or changing a credit-card limit recomputes available credit."""

    def setUp(self) -> None:
        self.user = User.objects.create(username="cards", first_name="Card", last_name="Holder")
        self.user.set_password("password123")
        self.user.save()
        self.token = AuthToken.issue_for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

    def test_adding_first_limit_to_card_with_debt_keeps_available_credit_positive(self):
        # Transactions were made before any limit existed, leaving a negative
        # balance (debt). Adding a limit for the first time must treat that debt
        # as used credit, not drive available credit below zero.
        account = Account.objects.create(
            owner_user=self.user,
            account_name="Tarjeta",
            account_type="Credit Card",
            bank="Banamex",
            total="-2228.64",
            credit_limit=None,
        )
        response = self.client.patch(
            f"/accounts/details/cards/{account.id}/",
            {"credit_limit": "49000.00"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        account.refresh_from_db()
        self.assertEqual(account.credit_limit, Decimal("49000.00"))
        # Available credit = limit - prior debt; used credit = the debt only.
        self.assertEqual(str(account.total), "46771.36")


class InstitutionTests(APITestCase):
    """The institution behind `bank` is one row per user, ignoring case."""

    def setUp(self) -> None:
        self.alice = User.objects.create(username="alice", first_name="Alice", last_name="User")
        self.alice.set_password("password123")
        self.alice.save()
        self.bob = User.objects.create(username="bob", first_name="Bob", last_name="User")
        self.bob.set_password("password123")
        self.bob.save()
        self.alice_token = AuthToken.issue_for_user(self.alice)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.alice_token.key}")

    def create_account(self, name: str, bank: str, account_type: str = "Checking") -> dict:
        response = self.client.post(
            "/accounts/",
            {"account_name": name, "account_type": account_type, "bank": bank, "total": "0.00"},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        return response.data

    def test_case_variants_share_one_institution(self) -> None:
        first = self.create_account("Nomina", "Banamex")
        second = self.create_account("Ahorro", "BANAMEX")

        self.assertEqual(Institution.objects.count(), 1)
        self.assertEqual(first["institution"], second["institution"])
        # The stored label follows the institution, so the UI cannot show two.
        self.assertEqual(second["bank"], "Banamex")

    def test_cash_accounts_get_no_institution(self) -> None:
        payload = self.create_account("Efectivo", "Efectivo", account_type="Cash")

        self.assertIsNone(payload["institution"])
        self.assertEqual(Institution.objects.count(), 0)

    def test_institution_list_is_scoped_to_the_token_user(self) -> None:
        self.create_account("Nomina", "Banamex")
        Institution.objects.create(owner_user=self.bob, name="BBVA")

        response = self.client.get("/accounts/institutions/alice/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual([row["name"] for row in response.data], ["Banamex"])
        self.assertEqual(response.data[0]["account_count"], 1)

    def test_institution_without_accounts_is_not_suggested(self) -> None:
        """Deleting the last account must not leave a stale bank in the picker."""
        created = self.create_account("Nomina", "Banamex")
        Institution.objects.create(owner_user=self.alice, name="BBVA")

        self.client.delete(f"/accounts/delete/alice/{created['id']}/")

        response = self.client.get("/accounts/institutions/alice/")
        self.assertEqual([row["name"] for row in response.data], [])
        # The row survives, so retyping the name reuses it instead of duplicating.
        self.assertEqual(Institution.objects.filter(owner_user=self.alice, name="Banamex").count(), 1)

    def test_patch_bank_moves_the_account_to_the_new_institution(self) -> None:
        created = self.create_account("Nomina", "Banamex")

        response = self.client.patch(
            f"/accounts/details/alice/{created['id']}/",
            {"bank": "BBVA"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        account = Account.objects.get(id=created["id"])
        self.assertEqual(account.bank, "BBVA")
        self.assertEqual(account.institution.name, "BBVA")
        self.assertEqual(Institution.objects.filter(owner_user=self.alice).count(), 2)


from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Count, ProtectedError
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response

from .models import Account, Institution, resolve_institution
from .serializers import AccountSerializer, InstitutionSerializer


def _decimal_value(value: object, field_name: str, required: bool = False) -> Decimal | None:
    """Parse and quantize an optional decimal request value."""
    if value in (None, ""):
        if required:
            raise ValueError(f"{field_name} is required")
        return None
    try:
        return Decimal(str(value)).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"{field_name} must be a valid decimal number") from exc


def _account_payload(account: Account) -> dict[str, object]:
    """Return the public API representation for an account."""
    latest_snapshot = account.product_statement_snapshots.order_by("-statement_date", "-id").first()
    latest_card_snapshot = account.credit_card_statement_snapshots.order_by("-statement_date", "-id").first()
    return {
        "id": account.id,
        "account_name": account.account_name,
        "account_type": account.account_type,
        "bank": account.bank,
        "institution": account.institution_id,
        "institution_name": account.institution.name if account.institution_id else "",
        "total": float(account.total),
        "owner": account.owner,
        "credit_limit": float(account.credit_limit) if account.credit_limit is not None else None,
        "retirement_metadata": account.retirement_metadata if account.account_type == "Retirement" else {},
        "credit_card_metadata": account.credit_card_metadata if account.is_credit_card else {},
        "credit_card_statement_snapshot": (
            {"statement_date": latest_card_snapshot.statement_date.isoformat(), "summary": latest_card_snapshot.summary,
             "deferred_purchases": latest_card_snapshot.deferred_purchases}
            if latest_card_snapshot else None
        ),
        "statement_snapshot": (
            {"statement_date": latest_snapshot.statement_date.isoformat(), "closing_balance": float(latest_snapshot.closing_balance), "positions": latest_snapshot.positions}
            if latest_snapshot else None
        ),
    }


def _route_user_matches(request: Request, route_user: str) -> Response | None:
    """Reject legacy username routes that do not match the token user."""
    if route_user != request.user.username:
        return Response({"error": "Cannot access another user's accounts"}, status=status.HTTP_403_FORBIDDEN)
    return None


class AccountCreate(generics.CreateAPIView):
    """Create an account owned by the authenticated token user."""

    queryset = Account.objects.all()
    serializer_class = AccountSerializer

    def post(self, request: Request) -> Response:
        """Create an account while deriving ownership from the token."""
        try:
            # One transaction so a rejected account cannot leave an institution
            # behind in the user's bank list.
            with transaction.atomic():
                total = _decimal_value(request.data.get("total", 0), "total") or Decimal("0.00")
                credit_limit = _decimal_value(request.data.get("credit_limit"), "credit_limit")
                if credit_limit is not None and credit_limit < 0:
                    raise ValueError("credit_limit must be greater than or equal to 0")

                account = Account.objects.create(
                    account_name=request.data.get("account_name"),
                    account_type=request.data.get("account_type"),
                    bank=request.data.get("bank"),
                    institution=resolve_institution(
                        request.user,
                        request.data.get("bank"),
                        request.data.get("account_type"),
                    ),
                    total=total,
                    owner_user=request.user,
                    credit_limit=credit_limit,
                    retirement_metadata=request.data.get("retirement_metadata") or {},
                )
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            return Response(
                {"error": "Failed to create account", "details": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        response = _account_payload(account)
        response["status"] = "Account saved"
        return Response(response, status=status.HTTP_201_CREATED)


class AccountOps(generics.RetrieveUpdateAPIView):
    """List or update accounts scoped to the authenticated owner."""

    queryset = Account.objects.all()
    serializer_class = AccountSerializer

    def get(self, request: Request, user: str, id: str) -> Response:
        """Return all accounts for the authenticated user."""
        mismatch = _route_user_matches(request, user)
        if mismatch:
            return mismatch

        accounts = Account.objects.filter(owner_user=request.user).select_related("institution").order_by("id")
        return Response([_account_payload(account) for account in accounts], status=status.HTTP_200_OK)

    def patch(self, request: Request, user: str, id: str) -> Response:
        """Partially update an account owned by the authenticated user."""
        mismatch = _route_user_matches(request, user)
        if mismatch:
            return mismatch

        try:
            account = Account.objects.get(owner_user=request.user, id=id)
        except Account.DoesNotExist:
            return Response({"error": "Account not found"}, status=status.HTTP_404_NOT_FOUND)

        data = request.data.copy()
        try:
            if "total" in data:
                data["total"] = _decimal_value(data.get("total"), "total", required=True)
            if "credit_limit" in data:
                data["credit_limit"] = _decimal_value(data.get("credit_limit"), "credit_limit")
                if data["credit_limit"] is not None and data["credit_limit"] < 0:
                    raise ValueError("credit_limit must be greater than or equal to 0")
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        is_credit_card = account.is_credit_card
        old_credit_limit = account.credit_limit or Decimal("0")
        new_credit_limit = data.get("credit_limit")
        if is_credit_card and new_credit_limit is not None and old_credit_limit != new_credit_limit:
            used_credit = old_credit_limit - account.total
            data["total"] = max(Decimal("0.00"), new_credit_limit - used_credit)

        allowed_fields = {"account_name", "account_type", "bank", "total", "credit_limit", "retirement_metadata", "credit_card_metadata"}
        for key, value in data.items():
            if key in allowed_fields:
                setattr(account, key, value)
        # Re-resolve after `bank` moved, otherwise Account.save() copies the
        # previous institution's name back over the new one.
        if "bank" in data or "account_type" in data:
            account.institution = resolve_institution(
                request.user,
                account.bank,
                account.account_type,
            )
        account.owner_user = request.user
        account.save()

        return Response(
            {"success": "Account updated successfully", "updated_account": _account_payload(account)},
            status=status.HTTP_200_OK,
        )


class InstitutionList(generics.ListAPIView):
    """List the institutions the authenticated user holds accounts with."""

    serializer_class = InstitutionSerializer

    def get_queryset(self):
        """Only this user's institutions; empty while unauthenticated."""
        if not self.request.user.is_authenticated:
            return Institution.objects.none()
        # A bank whose last account was deleted is not worth suggesting; the
        # row stays so retyping its name reuses it instead of duplicating.
        return (
            Institution.objects.filter(owner_user=self.request.user)
            .annotate(account_count=Count("accounts"))
            .filter(account_count__gt=0)
            .order_by("name")
        )

    def get(self, request: Request, user: str) -> Response:
        """Return this user's institutions with their account counts."""
        mismatch = _route_user_matches(request, user)
        if mismatch:
            return mismatch

        serializer = self.get_serializer(self.get_queryset(), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AccountDelete(generics.DestroyAPIView):
    """Delete an account owned by the authenticated user."""

    queryset = Account.objects.all()
    serializer_class = AccountSerializer

    def delete(self, request: Request, user: str, id: str) -> Response:
        """Delete one account unless protected transactions reference it."""
        mismatch = _route_user_matches(request, user)
        if mismatch:
            return mismatch

        try:
            account = Account.objects.get(owner_user=request.user, id=id)
        except Account.DoesNotExist:
            return Response({"error": "Account not found"}, status=status.HTTP_404_NOT_FOUND)

        try:
            account.delete()
        except ProtectedError:
            return Response(
                {"error": "Account cannot be deleted while transactions reference it"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"success": "Account deleted successfully"}, status=status.HTTP_200_OK)

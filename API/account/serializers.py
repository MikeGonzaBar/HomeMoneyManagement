from rest_framework import serializers
from .models import Account, Institution


class AccountSerializer(serializers.ModelSerializer):
    """
    Serializes the Account model for API responses.

    Attributes:
        model (Account): The Account model to serialize.
        fields (tuple): The fields to include in the serialized representation.
    """

    class Meta:
        """
        Specifies the metadata for the AccountSerializer class.

        Attributes:
            model (Account): The Account model to serialize.
            fields (tuple): The fields to include in the serialized representation.
        """
        model = Account
        fields = (
            "id",
            "account_type",
            "bank",
            "total",
            "account_name",
            "owner",
            "owner_user",
            "institution",
            "credit_limit",
            "retirement_metadata",
            "credit_card_metadata",
        )
        read_only_fields = ("id", "owner", "owner_user")


class InstitutionSerializer(serializers.ModelSerializer):
    """A bank the user holds accounts with, and how many it holds."""

    account_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Institution
        fields = ("id", "name", "account_count")

from rest_framework import serializers

from .models import Account, Card, Transaction


class AccountSerializer(serializers.ModelSerializer):
    account_number = serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ["id", "name", "account_type", "account_number", "balance", "currency"]

    def get_account_number(self, account):
        return f"•••• {account.account_number[-4:]}"


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ["id", "counterparty", "description", "amount", "direction", "reference", "created_at"]


class CardSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source="account.name", read_only=True)

    class Meta:
        model = Card
        fields = ["id", "account_name", "cardholder", "last_four", "card_type", "is_frozen"]
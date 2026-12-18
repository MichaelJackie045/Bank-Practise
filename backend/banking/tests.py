from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from .models import Account, Customer, Transaction
from .services import create_transfer


class TransferServiceTests(TestCase):
    def setUp(self):
        self.customer = Customer.objects.create(name="Test User", email="test@example.test")
        self.source = Account.objects.create(
            customer=self.customer,
            name="Checking",
            account_type=Account.AccountType.CHECKING,
            account_number="1000000001",
            balance=Decimal("100.00"),
        )
        self.destination = Account.objects.create(
            customer=self.customer,
            name="Savings",
            account_type=Account.AccountType.SAVINGS,
            account_number="1000000002",
            balance=Decimal("25.00"),
        )

    def test_transfer_updates_both_balances_and_creates_paired_ledger_entries(self):
        result = create_transfer(
            source_id=self.source.id,
            destination_id=self.destination.id,
            amount=Decimal("30.00"),
            description="Monthly savings",
        )

        self.source.refresh_from_db()
        self.destination.refresh_from_db()
        self.assertEqual(self.source.balance, Decimal("70.00"))
        self.assertEqual(self.destination.balance, Decimal("55.00"))
        self.assertEqual(Transaction.objects.count(), 2)
        self.assertEqual(result.direction, Transaction.Direction.IN)
        self.assertEqual(Transaction.objects.get(account=self.source).direction, Transaction.Direction.OUT)

    def test_insufficient_funds_do_not_change_either_account(self):
        from rest_framework.exceptions import ValidationError

        with self.assertRaises(ValidationError):
            create_transfer(
                source_id=self.source.id,
                destination_id=self.destination.id,
                amount=Decimal("101.00"),
                description="Too much",
            )

        self.source.refresh_from_db()
        self.destination.refresh_from_db()
        self.assertEqual(self.source.balance, Decimal("100.00"))
        self.assertEqual(self.destination.balance, Decimal("25.00"))
        self.assertEqual(Transaction.objects.count(), 0)

    def test_transfer_rejects_same_account_and_fractional_cents(self):
        from rest_framework.exceptions import ValidationError

        for amount, destination_id in [
            (Decimal("1.00"), self.source.id),
            (Decimal("1.001"), self.destination.id),
            (Decimal("NaN"), self.destination.id),
        ]:
            with self.subTest(amount=amount, destination_id=destination_id):
                with self.assertRaises(ValidationError):
                    create_transfer(
                        source_id=self.source.id,
                        destination_id=destination_id,
                        amount=amount,
                        description="Invalid",
                    )

    def test_transfer_cannot_move_money_between_customers(self):
        from rest_framework.exceptions import ValidationError

        other_customer = Customer.objects.create(name="Other User", email="other@example.test")
        other_account = Account.objects.create(
            customer=other_customer,
            name="Other Checking",
            account_type=Account.AccountType.CHECKING,
            account_number="2000000001",
            balance=Decimal("10.00"),
        )

        with self.assertRaises(ValidationError):
            create_transfer(
                source_id=self.source.id,
                destination_id=other_account.id,
                amount=Decimal("1.00"),
                description="Cross-customer attempt",
            )
        self.assertEqual(Transaction.objects.count(), 0)


class BankingApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = Customer.objects.create(name="Alex Morgan", email="alex.morgan@example.test")
        self.checking = Account.objects.create(
            customer=self.customer,
            name="Everyday Checking",
            account_type=Account.AccountType.CHECKING,
            account_number="8842107601",
            balance=Decimal("100.00"),
        )
        self.savings = Account.objects.create(
            customer=self.customer,
            name="Rainy Day Savings",
            account_type=Account.AccountType.SAVINGS,
            account_number="8842107602",
            balance=Decimal("50.00"),
        )

    def test_dashboard_returns_demo_accounts(self):
        response = self.client.get("/api/dashboard/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["accounts"]), 2)
        self.assertTrue(response.data["accounts"][0]["account_number"].startswith("•••• "))

    def test_transfer_endpoint_reports_validation_failure(self):
        response = self.client.post("/api/transfers/", {
            "source_id": self.checking.id,
            "destination_id": self.savings.id,
            "amount": "150.00",
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Transaction.objects.count(), 0)
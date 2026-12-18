from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.utils import timezone

from banking.models import Account, Card, Customer, Transaction


class Command(BaseCommand):
    help = "Create or refresh the Ledgerline local demo account and sample activity."

    def handle(self, *args, **options):
        customer, _ = Customer.objects.get_or_create(
            email="alex.morgan@example.test",
            defaults={"name": "Alex Morgan"},
        )
        checking, _ = Account.objects.get_or_create(
            account_number="8842107601",
            defaults={
                "customer": customer,
                "name": "Everyday Checking",
                "account_type": Account.AccountType.CHECKING,
                "balance": Decimal("4280.65"),
            },
        )
        savings, _ = Account.objects.get_or_create(
            account_number="8842107602",
            defaults={
                "customer": customer,
                "name": "Rainy Day Savings",
                "account_type": Account.AccountType.SAVINGS,
                "balance": Decimal("12750.00"),
            },
        )
        Card.objects.get_or_create(
            last_four="2048",
            defaults={"customer": customer, "account": checking, "cardholder": customer.name},
        )
        Card.objects.get_or_create(
            last_four="7319",
            defaults={"customer": customer, "account": savings, "cardholder": customer.name, "card_type": Card.CardType.CREDIT},
        )

        if not Transaction.objects.filter(account__customer=customer).exists():
            samples = [
                ("Northstar Payroll", "Direct deposit", "3650.00", "in", 0),
                ("Juniper Coffee", "Card purchase", "8.40", "out", 1),
                ("Hearth & Field Market", "Card purchase", "64.28", "out", 2),
                ("Rainy Day Savings", "Automatic transfer", "250.00", "out", 3),
                ("City Electric", "Monthly utility bill", "92.16", "out", 4),
                ("Northstar Payroll", "Direct deposit", "3650.00", "in", 6),
                ("Little Finch Books", "Card purchase", "27.50", "out", 7),
                ("Rainy Day Savings", "Monthly interest", "12.64", "in", 8),
                ("Harbor Internet", "Monthly internet bill", "68.00", "out", 10),
                ("Maple Street Cafe", "Card purchase", "18.75", "out", 11),
                ("Northstar Payroll", "Direct deposit", "3650.00", "in", 13),
                ("Transfer from savings", "Emergency fund return", "100.00", "in", 15),
            ]
            now = timezone.now()
            for counterparty, description, amount, direction, days_ago in samples:
                account = savings if direction == "in" and counterparty == "Rainy Day Savings" else checking
                record = Transaction.objects.create(
                    account=account,
                    counterparty=counterparty,
                    description=description,
                    amount=Decimal(amount),
                    direction=direction,
                )
                Transaction.objects.filter(pk=record.pk).update(created_at=now - timedelta(days=days_ago))

        self.stdout.write(self.style.SUCCESS("Ledgerline demo data is ready. Sign in is not required."))
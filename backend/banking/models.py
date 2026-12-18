import uuid

from django.core.validators import MinValueValidator
from django.db import models


class Customer(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Account(models.Model):
    class AccountType(models.TextChoices):
        CHECKING = "checking", "Checking"
        SAVINGS = "savings", "Savings"

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="accounts")
    name = models.CharField(max_length=80)
    account_type = models.CharField(max_length=16, choices=AccountType.choices)
    account_number = models.CharField(max_length=16, unique=True)
    balance = models.DecimalField(max_digits=14, decimal_places=2, validators=[MinValueValidator(0)])
    currency = models.CharField(max_length=3, default="USD")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} •••• {self.account_number[-4:]}"


class Transaction(models.Model):
    class Direction(models.TextChoices):
        IN = "in", "Incoming"
        OUT = "out", "Outgoing"

    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="transactions")
    counterparty = models.CharField(max_length=120)
    description = models.CharField(max_length=180)
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0.01)])
    direction = models.CharField(max_length=3, choices=Direction.choices)
    reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.direction} {self.amount} {self.account.currency}"


class Card(models.Model):
    class CardType(models.TextChoices):
        DEBIT = "debit", "Debit"
        CREDIT = "credit", "Credit"

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="cards")
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="cards")
    cardholder = models.CharField(max_length=120)
    last_four = models.CharField(max_length=4)
    card_type = models.CharField(max_length=8, choices=CardType.choices, default=CardType.DEBIT)
    is_frozen = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.get_card_type_display()} •••• {self.last_four}"
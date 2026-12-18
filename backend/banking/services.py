from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from .models import Account, Transaction


@transaction.atomic
def create_transfer(*, source_id: int, destination_id: int, amount: Decimal, description: str) -> Transaction:
    digits = list(amount.as_tuple().digits) if amount.is_finite() else []
    exponent = amount.as_tuple().exponent if amount.is_finite() else 0
    while digits and digits[-1] == 0:
        digits.pop()
        exponent += 1
    if not amount.is_finite() or amount <= 0 or exponent < -2:
        raise ValidationError({"amount": "Enter an amount greater than zero with no more than two decimal places."})
    if source_id == destination_id:
        raise ValidationError({"destination_id": "Choose a different destination account."})

    accounts = {
        account.id: account
        for account in Account.objects.select_for_update().filter(id__in=[source_id, destination_id], is_active=True)
    }
    if len(accounts) != 2:
        raise ValidationError({"account": "One or both accounts are unavailable."})
    source = accounts[source_id]
    destination = accounts[destination_id]
    if source.customer_id != destination.customer_id:
        raise ValidationError({"destination_id": "Transfers are only available between your own accounts."})
    if source.currency != destination.currency:
        raise ValidationError({"destination_id": "Transfers between different currencies are not supported."})
    if source.balance < amount:
        raise ValidationError({"amount": "This transfer is higher than your available balance."})

    source.balance -= amount
    destination.balance += amount
    source.save(update_fields=["balance"])
    destination.save(update_fields=["balance"])
    Transaction.objects.create(
        account=source,
        counterparty=destination.name,
        description=description or f"Transfer to {destination.name}",
        amount=amount,
        direction=Transaction.Direction.OUT,
    )
    return Transaction.objects.create(
        account=destination,
        counterparty=source.name,
        description=description or f"Transfer from {source.name}",
        amount=amount,
        direction=Transaction.Direction.IN,
    )
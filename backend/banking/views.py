from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Account, Card, Customer, Transaction
from .serializers import AccountSerializer, CardSerializer, TransactionSerializer
from .services import create_transfer


@api_view(["GET"])
def health(request):
    return Response({"status": "ok", "service": "Ledgerline demo API"})


@api_view(["GET"])
def dashboard(request):
    customer = get_object_or_404(Customer, email="alex.morgan@example.test")
    accounts = customer.accounts.filter(is_active=True)
    transactions = Transaction.objects.filter(account__customer=customer).select_related("account")[:12]
    return Response({
        "customer": {"name": customer.name, "email": customer.email},
        "accounts": AccountSerializer(accounts, many=True).data,
        "transactions": TransactionSerializer(transactions, many=True).data,
        "cards": CardSerializer(customer.cards.select_related("account"), many=True).data,
    })


@api_view(["GET"])
def transactions(request):
    customer = get_object_or_404(Customer, email="alex.morgan@example.test")
    queryset = Transaction.objects.filter(account__customer=customer).select_related("account")
    account_id = request.query_params.get("account")
    direction = request.query_params.get("direction")
    search = request.query_params.get("search", "").strip()
    if account_id:
        queryset = queryset.filter(account_id=account_id)
    if direction in {Transaction.Direction.IN, Transaction.Direction.OUT}:
        queryset = queryset.filter(direction=direction)
    if search:
        queryset = queryset.filter(counterparty__icontains=search) | queryset.filter(description__icontains=search)
    return Response(TransactionSerializer(queryset[:100], many=True).data)


@api_view(["POST"])
def transfer(request):
    try:
        source_id = int(request.data.get("source_id"))
        destination_id = int(request.data.get("destination_id"))
        amount = Decimal(str(request.data.get("amount")))
    except (TypeError, ValueError, InvalidOperation):
        return Response({"detail": "Provide valid source, destination, and amount values."}, status=status.HTTP_400_BAD_REQUEST)

    transaction_record = create_transfer(
        source_id=source_id,
        destination_id=destination_id,
        amount=amount,
        description=str(request.data.get("description", "")).strip()[:180],
    )
    return Response(TransactionSerializer(transaction_record).data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def toggle_card(request, card_id):
    card = get_object_or_404(Card, id=card_id, customer__email="alex.morgan@example.test")
    card.is_frozen = not card.is_frozen
    card.save(update_fields=["is_frozen"])
    return Response(CardSerializer(card).data)
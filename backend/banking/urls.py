from django.urls import path

from . import views

urlpatterns = [
    path("health/", views.health, name="health"),
    path("dashboard/", views.dashboard, name="dashboard"),
    path("transactions/", views.transactions, name="transactions"),
    path("transfers/", views.transfer, name="transfer"),
    path("cards/<int:card_id>/toggle-freeze/", views.toggle_card, name="toggle-card-freeze"),
]
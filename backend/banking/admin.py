from django.contrib import admin

from .models import Account, Card, Customer, Transaction

admin.site.register([Customer, Account, Transaction, Card])
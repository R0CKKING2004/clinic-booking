

# Register your models here.
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Doctor, Slot, Appointment


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (('Clinic', {'fields': ('role', 'phone')}),)


admin.site.register(Doctor)
admin.site.register(Slot)
admin.site.register(Appointment)
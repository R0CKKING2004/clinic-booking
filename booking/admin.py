from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Doctor, Slot, Appointment, StaffID


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (('Clinic', {'fields': ('role', 'phone')}),)


@admin.register(StaffID)
class StaffIDAdmin(admin.ModelAdmin):
    list_display = ('staff_id', 'name', 'is_used')


admin.site.register(Doctor)
admin.site.register(Slot)
admin.site.register(Appointment)
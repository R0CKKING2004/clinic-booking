from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views, management, payments, doctor_panel, admin_tools, password_reset

urlpatterns = [
    path('signup/', views.SignupView.as_view()),
    path('login/', TokenObtainPairView.as_view()),
    path('refresh/', TokenRefreshView.as_view()),
    path('password/forgot/', password_reset.ForgotPasswordView.as_view()),
    path('password/reset/', password_reset.ResetPasswordView.as_view()),
    path('doctors/', views.DoctorListView.as_view()),
    path('slots/', views.SlotListView.as_view()),
    path('book/', payments.PayAndBookView.as_view()),
    path('appointments/', views.MyAppointmentsView.as_view()),
    path('appointments/<int:pk>/cancel/', views.CancelAppointmentView.as_view()),
    path('appointments/<int:pk>/complete/', views.CompleteAppointmentView.as_view()),
    path('me/', views.MeView.as_view()),
    path('me/password/', views.ChangePasswordView.as_view()),
    path('slots/create/', doctor_panel.CreateSlotView.as_view()),
    path('doctor/stats/', doctor_panel.DoctorStatsView.as_view()),
    path('doctor/leave-today/', doctor_panel.LeaveTodayView.as_view()),
    path('doctors/create/', views.CreateDoctorView.as_view()),
    path('register/doctor/', views.DoctorRegisterView.as_view()),
    path('manage/stats/', management.StatsView.as_view()),
    path('manage/staff-ids/', management.StaffIDListView.as_view()),
    path('manage/staff-ids/<int:pk>/', management.StaffIDDeleteView.as_view()),
    path('manage/staff-ids/<int:pk>/assign/', management.StaffIDAssignView.as_view()),
    path('manage/patients/', admin_tools.PatientListView.as_view()),
    path('manage/patients/<int:pk>/', admin_tools.PatientDetailView.as_view()),
    path('manage/doctors/', admin_tools.DoctorListView.as_view()),
    path('manage/doctors/<int:pk>/', admin_tools.DoctorDetailView.as_view()),
    path('manage/revenue/', admin_tools.RevenueView.as_view()),
    path('appointments/<int:pk>/set-status/', admin_tools.SetStatusView.as_view()),
]

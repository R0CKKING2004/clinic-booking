from django.urls import path                             # tool to connect an address to a view
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views

urlpatterns = [
    path('signup/', views.SignupView.as_view()),         # /api/signup/ creates a patient account
    path('login/', TokenObtainPairView.as_view()),       # /api/login/ checks the password and returns tokens
    path('refresh/', TokenRefreshView.as_view()),        # /api/refresh/ gives a new token when the old one expires
    path('doctors/', views.DoctorListView.as_view()),    # /api/doctors/ lists doctors
    
    path('slots/', views.SlotListView.as_view()),        # /api/slots/ lists free slots
         path('book/', views.BookAppointmentView.as_view()),                          # /api/book/
    path('appointments/', views.MyAppointmentsView.as_view()),                   # /api/appointments/
    path('appointments/<int:pk>/cancel/', views.CancelAppointmentView.as_view()),    # <int:pk> captures the appointment number
    path('appointments/<int:pk>/complete/', views.CompleteAppointmentView.as_view()),
          path('me/', views.MeView.as_view()),                         # /api/me/
    path('slots/create/', views.CreateSlotView.as_view()),       # /api/slots/create/
        path('doctors/create/', views.CreateDoctorView.as_view()),   # /api/doctors/create/
]
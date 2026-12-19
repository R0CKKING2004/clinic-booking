from django.contrib import admin
from django.http import JsonResponse                 # lets us reply with a small JSON message
from django.urls import path, include


def home(request):                                   # defined BEFORE urlpatterns, so Python knows it
    return JsonResponse({'status': 'Clinic Booking API is running'})


urlpatterns = [
    path('', home),                                  # the main address shows the message
    path('admin/', admin.site.urls),
    path('api/', include('booking.urls')),
    path('api-auth/', include('rest_framework.urls')),
]
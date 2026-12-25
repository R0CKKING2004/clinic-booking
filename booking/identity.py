from .models import User, StaffID


def resolve_user(identifier):
    """Find a user by doctor ID, username or email."""
    identifier = str(identifier or '').strip()
    if not identifier:
        return None
    record = StaffID.objects.filter(staff_id__iexact=identifier, used_by__isnull=False).select_related('used_by').first()
    if record:
        return record.used_by
    user = User.objects.filter(username=identifier).first()
    if user:
        return user
    if '@' in identifier:
        matches = list(User.objects.filter(email__iexact=identifier)[:2])
        if len(matches) == 1:
            return matches[0]
    return None

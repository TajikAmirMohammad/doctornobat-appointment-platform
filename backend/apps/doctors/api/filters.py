import django_filters
from ..models import DoctorProfile


class DoctorFilter(django_filters.FilterSet):
    """
    Enables filtering doctors by specialty slug/ID and consultation fee range.
    """
    specialty = django_filters.NumberFilter(field_name='specialty__id')
    specialty_slug = django_filters.CharFilter(field_name='specialty__slug', lookup_expr='iexact')
    min_fee = django_filters.NumberFilter(field_name='consultation_fee', lookup_expr='gte')
    max_fee = django_filters.NumberFilter(field_name='consultation_fee', lookup_expr='lte')

    class Meta:
        model = DoctorProfile
        fields = ['specialty', 'specialty_slug', 'min_fee', 'max_fee']
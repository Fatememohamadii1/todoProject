from django.db import models
from django.utils import timezone

class Task(models.Model):
    title = models.CharField(max_length=100,verbose_name="عنوان", blank=False)
    description = models.CharField(max_length=200, blank=True)
    is_done = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.title
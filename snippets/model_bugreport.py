# ============================================================================
# BUG REPORT MODEL
# Add this class at the END of books/models.py
#
# Prerequisites already present in the host project:
#   - from django.conf import settings
#   - Organization model defined above in the same file
# ============================================================================

class BugReport(models.Model):
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
        ('rejected', 'Rejected'),
    ]
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    CATEGORY_CHOICES = [
        ('ui', 'UI / Layout'),
        ('functionality', 'Functionality'),
        ('data', 'Data / Calculation'),
        ('performance', 'Performance'),
        ('security', 'Security'),
        ('integration', 'Integration'),
        ('other', 'Other'),
    ]
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='bug_reports')
    bug_number = models.CharField(max_length=20, blank=True, default='')
    reported_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='bug_reports')
    reporter_name = models.CharField(max_length=150, blank=True, default='')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='other')
    steps_to_reproduce = models.TextField(blank=True, default='')
    expected_behavior = models.TextField(blank=True, default='')
    actual_behavior = models.TextField(blank=True, default='')
    screenshot = models.TextField(blank=True, default='')
    screenshots = models.JSONField(blank=True, default=list)
    page_url = models.CharField(max_length=500, blank=True, default='')
    browser_info = models.CharField(max_length=500, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    attachments = models.JSONField(blank=True, default=list)
    resolved_by_name = models.CharField(max_length=150, blank=True, default='')
    resolution_notes = models.TextField(blank=True, default='')
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = [('organization', 'bug_number')]

    def save(self, *args, **kwargs):
        if not self.bug_number:
            last = BugReport.objects.filter(organization=self.organization).order_by('-id').values_list('bug_number', flat=True).first()
            seq = 1
            if last:
                try:
                    seq = int(last.split('-')[-1]) + 1
                except (ValueError, IndexError):
                    seq = BugReport.objects.filter(organization=self.organization).count() + 1
            self.bug_number = f'BUG-{seq:04d}'
        super().save(*args, **kwargs)

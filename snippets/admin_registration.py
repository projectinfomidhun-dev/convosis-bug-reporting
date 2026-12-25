# ============================================================================
# ADMIN REGISTRATION
# Add this block in books/admin.py
# Place it before the _platform_admin_models line (if present),
# or at the end of the admin registrations.
# ============================================================================

@admin.register(models.BugReport)
class BugReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'status', 'priority', 'reported_by', 'organization', 'created_at')
    list_filter = ('status', 'priority', 'organization')
    search_fields = ('title', 'description')
    readonly_fields = ('created_at', 'updated_at')

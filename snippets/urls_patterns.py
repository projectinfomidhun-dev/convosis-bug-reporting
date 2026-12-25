# ============================================================================
# URL PATTERNS
# Add these 2 lines inside the api_patterns list in books/urls.py
# Place them alongside other API path entries.
# ============================================================================

    path('bug-reports/', api.bug_reports_view),
    path('bug-reports/<int:pk>/', api.bug_report_detail_view),

# Installation Guide

> Instructions for another developer (or their AI coding agent) to install the Bug Reporting feature into a copy of the Convosis Books Django application.

---

## Prerequisites

- A working copy of the Convosis Books Django application
- The `books` app with `Organization` model and the existing `core.js` frontend framework
- Python 3.10+ with Django 5.x
- No additional Python packages required
- No additional npm packages required

---

## Step-by-Step Installation

### Step 1: Copy new files

Copy these files from this package's `source/` folder into the target project, preserving paths:

```
source/books/static/books/js/bugReporter.js  →  books/static/books/js/bugReporter.js
source/books/migrations/0120_bugreport.py    →  books/migrations/0120_bugreport.py
source/books/migrations/0121_*.py            →  books/migrations/0121_*.py
source/books/migrations/0122_*.py            →  books/migrations/0122_*.py
source/books/migrations/0123_*.py            →  books/migrations/0123_*.py
source/books/migrations/0124_*.py            →  books/migrations/0124_*.py
source/books/migrations/0125_*.py            →  books/migrations/0125_*.py
source/docs/BUG_REPORTER_IMPLEMENTATION.md   →  docs/BUG_REPORTER_IMPLEMENTATION.md
source/docs/BUG_REPORTER_SETUP.md            →  docs/BUG_REPORTER_SETUP.md
```

### Step 2: Adjust migration dependency

Open `books/migrations/0120_bugreport.py` and change the dependency to match the target project's latest existing migration:

```python
# CHANGE THIS:
dependencies = [('books', '0119_eway_bill_workflow')]

# TO THIS (use whatever your latest migration is):
dependencies = [('books', 'XXXX_your_latest_migration')]
```

**Alternative**: Skip all 6 migration files. After adding the model (Step 3), run `python manage.py makemigrations` to generate a fresh migration.

### Step 3: Add the BugReport model

Open `books/models.py` and append the BugReport class from `snippets/model_bugreport.py` at the **end of the file**.

Verify these imports exist at the top of `models.py` (they should already be there):
```python
from django.conf import settings
from django.db import models
```

### Step 4: Add the API import

Open `books/api.py` and find the model import block near the top. Add `BugReport` to it.

See `snippets/api_import_line.txt` for the exact location.

### Step 5: Add the API view functions

Open `books/api.py` and append the two functions from `snippets/api_views.py` at the **end of the file**.

### Step 6: Add URL patterns

Open `books/urls.py` and add these two lines inside the `api_patterns` list:

```python
path('bug-reports/', api.bug_reports_view),
path('bug-reports/<int:pk>/', api.bug_report_detail_view),
```

### Step 7: Register admin

Open `books/admin.py` and append the BugReportAdmin class from `snippets/admin_registration.py`.

### Step 8: Add navigation and route

Open `books/static/books/js/app.js` and make the 2 changes described in `snippets/app_js_changes.txt`:
1. Add `'Bug Reports'` to the Home entry in the NAV array
2. Add the `'home/bug-reports'` route in the ROUTES object

### Step 9: Add list config and modal functions to pages.js

Open `books/static/books/js/pages.js` and:
1. Add the LISTS config from `snippets/pages_js_list_config.js` inside the LISTS object
2. Add the 4 functions from `snippets/pages_js_modal_functions.js` after the LISTS object

### Step 10: Add script tag

Open `books/templates/index.html` and add this line before `</body>`, after existing script tags:

```html
<script src="{% static 'books/js/bugReporter.js' %}?v=2.1.0"></script>
```

### Step 11: Update settings

Open `config/settings.py` and add:

```python
DATA_UPLOAD_MAX_MEMORY_SIZE = 50 * 1024 * 1024  # 50 MB
```

### Step 12: Run migrations

```bash
python manage.py migrate
```

### Step 13: Collect static files and restart

```bash
python manage.py collectstatic --noinput
# Restart your dev server or production server
```

### Step 14: Verify

1. Hard-refresh the browser (Ctrl+Shift+R)
2. Check that a red bug icon appears at the bottom-right of every page
3. Click it and submit a test bug report with a screenshot
4. Navigate to Home > Bug Reports and verify the listing works
5. Check Django admin for BugReport entries

---

## Safety Notes for AI Agents

- **Do not overwrite** existing content in shared files. Only append or insert at the specified locations.
- **Do not remove** any existing code from models.py, api.py, urls.py, admin.py, app.js, or pages.js.
- **Do not modify** the BugReport model fields — they must match the migration schema exactly.
- **Back up** the target project before making changes.
- **Test** the migration on a development database first.
- If the target project uses a different migration numbering, adjust the migration filenames and dependencies accordingly.

---

## Verification Checklist

- [ ] BugReport model loads without errors (`python manage.py check`)
- [ ] All migrations apply cleanly (`python manage.py migrate`)
- [ ] Bug FAB button visible at bottom-right on all pages
- [ ] Can capture multiple screenshots with annotation tools
- [ ] Screenshots display as thumbnails in report form
- [ ] Can submit a bug report successfully
- [ ] Home > Bug Reports listing loads with filters and sorting
- [ ] Detail modal shows screenshot thumbnails with lightbox slider
- [ ] Status update modal works
- [ ] Excel export downloads with all columns
- [ ] Django admin shows BugReport entries
- [ ] WhatsApp sharing opens with formatted text

# Convosis Bug Reporting System

A self-contained, in-app bug reporting feature for the Convosis Books Django application.

---

## What It Does

- **Floating Bug FAB**: A red bug icon button appears on every page, letting any user report a bug instantly
- **Multi-Screenshot Capture**: Capture multiple screenshots using the browser's native screen-share API (`getDisplayMedia`)
- **Annotation Tools**: Crop, draw, highlight, arrow, and text annotations on each screenshot
- **File Attachments**: Attach additional files to bug reports
- **Bug Tracking**: Full lifecycle management with statuses (open, in_progress, resolved, closed, rejected)
- **Detail Fields**: Category, steps to reproduce, expected/actual behavior, resolution notes
- **Auto-Numbering**: Generates unique `BUG-NNNN` numbers per organization
- **List View**: Sortable, filterable, paginated bug report listing with Excel export
- **Detail Modal**: View bug details with screenshot thumbnail grid and lightbox slider
- **WhatsApp Sharing**: Share bug reports via WhatsApp with formatted text
- **Django Admin**: Full admin interface for bug report management

## Architecture

- **Backend**: Django model + 2 API endpoints (list/create + detail/update)
- **Frontend**: Vanilla JavaScript IIFE — no React, Vue, or npm dependencies
- **Storage**: Screenshots stored as Base64 in JSONField — no media/file storage needed
- **Auth**: Uses the existing session-based `@api_view` decorator
- **Multi-tenant**: Organization-scoped via the existing Organization model

## Package Contents

```
convosis-bug-reporting/
  README.md                  ← This file
  INSTALLATION.md            ← Step-by-step installation guide
  FILE_MAPPING.md            ← Maps package files to target project paths
  DATABASE_SCHEMA.md         ← Full table schema and migration chain
  INTEGRATION_CHANGES.md     ← All shared-file modifications required
  source/                    ← Files to copy directly into the project
    books/static/books/js/bugReporter.js
    books/migrations/0120-0125 (6 migration files)
    docs/BUG_REPORTER_IMPLEMENTATION.md
    docs/BUG_REPORTER_SETUP.md
  snippets/                  ← Code to insert into existing shared files
    model_bugreport.py
    api_import_line.txt
    api_views.py
    urls_patterns.py
    admin_registration.py
    app_js_changes.txt
    pages_js_list_config.js
    pages_js_modal_functions.js
    index_html_script_tag.txt
    settings_upload_size.txt
```

## How to Install

See [INSTALLATION.md](INSTALLATION.md) for complete step-by-step instructions.

## Dependencies

- Django 5.x with JSONField support (PostgreSQL, SQLite 3.9+, or MySQL 5.7.8+)
- No additional Python packages
- No additional JavaScript libraries
- Requires the existing `core.js` framework (`api()`, `toast()`, `esc()`, `qs()`, `iso()`)
- Requires the existing `pages.js` `listPage()` renderer and `LISTS` pattern
- Requires the existing `app.js` NAV/ROUTES SPA navigation
- Requires the existing Organization model and `@api_view` decorator

## What's NOT Included

- The Django project itself (this is a feature package, not a standalone app)
- `.env` files, credentials, or database files
- Unrelated modules (invoices, bills, inventory, etc.)
- The `core.js`, `pages.js`, or `app.js` base files (only the additions are provided as snippets)

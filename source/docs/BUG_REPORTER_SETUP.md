# Bug Reporter Feature — Setup Guide

## Overview

A help icon in the top navigation bar (after the Dark Mode button) that opens a dropdown with a "Report Bug" option. Clicking it launches a modern chatbot-like panel where users can:

- Enter a bug title and description
- Capture a screenshot of the current page (full page or area selection)
- Set priority (Low / Medium / High / Critical)
- View all reported bugs with status tracking
- Share bug details via WhatsApp

---

## Files Modified / Created

### New Files

| File | Purpose |
|------|---------|
| `books/static/books/js/bugReporter.js` | Frontend JS — Help button, bug reporter panel UI, screenshot capture, API integration |
| `books/migrations/0120_bugreport.py` | Django migration for the BugReport model |
| `docs/BUG_REPORTER_SETUP.md` | This setup guide |

### Modified Files

| File | Change |
|------|--------|
| `books/models.py` | Added `BugReport` model (title, description, screenshot, page_url, browser_info, status, priority, organization FK, reported_by FK) |
| `books/api.py` | Added `bug_reports_view` (GET list / POST create) and `bug_report_detail_view` (GET detail / PUT/PATCH update) |
| `books/urls.py` | Added routes: `bug-reports/` and `bug-reports/<int:pk>/` |
| `books/templates/index.html` | Added `html2canvas` CDN script and `bugReporter.js` script tag |

---

## Setup Instructions

### 1. Pull the Code

```bash
git pull origin main
```

### 2. Run Database Migration

```bash
python manage.py migrate
```

This creates the `books_bugreport` table with the following schema:

| Column | Type | Notes |
|--------|------|-------|
| id | BigAutoField | Primary key |
| organization_id | FK → Organization | CASCADE delete |
| reported_by_id | FK → User | SET_NULL on delete |
| title | CharField(255) | Required |
| description | TextField | Optional |
| screenshot | TextField | Base64 data URL |
| page_url | CharField(500) | Auto-captured hash route |
| browser_info | CharField(500) | Auto-captured User-Agent |
| status | CharField(20) | open / in_progress / resolved / closed |
| priority | CharField(20) | low / medium / high / critical |
| created_at | DateTimeField | Auto |
| updated_at | DateTimeField | Auto |

### 3. Collect Static Files (if applicable)

```bash
python manage.py collectstatic --noinput
```

### 4. Restart the Server

```bash
# Development
python manage.py runserver

# Production (example with gunicorn)
sudo systemctl restart gunicorn
```

---

## How It Works

### Header Help Icon

A `?` help icon button appears in the top navigation bar immediately after the Dark Mode toggle button. It uses the same `theme-toggle-btn` CSS class for consistent styling.

Clicking it shows a dropdown menu with "Report Bug" (more items can be added later to this dropdown).

### Bug Reporter Panel

Clicking "Report Bug" opens a floating panel (similar to the existing ConvoBot chatbot) in the bottom-right corner with:

1. **Menu View** — Two options: "Report a Bug" and "View Reported Bugs"
2. **Report Form** — Title (required), description, priority selector, screenshot capture area
3. **Bug List** — All bugs for the current organization with status/priority chips
4. **Bug Detail** — Full details with screenshot preview and WhatsApp share button

### Screenshot Capture

- Uses `html2canvas` library (loaded from CDN) to render the page to a canvas
- The panel hides during capture so it doesn't appear in the screenshot
- Two capture modes:
  - **Full Page**: Captures the entire visible viewport
  - **Area Selection**: User drags to select a rectangular area
- Screenshot is stored as a base64 PNG data URL in the `screenshot` field

### WhatsApp Sharing

The detail view includes a "Share via WhatsApp" button that opens `wa.me` with pre-formatted text including:
- Bug title, status, priority
- Reporter name and date
- Description and page URL

Note: Screenshots cannot be shared via the WhatsApp URL scheme — the message indicates "Screenshot attached in app".

---

## API Endpoints

### `GET /api/bug-reports/`

List all bug reports for the current organization.

**Query Parameters:**
- `status` — Filter by status (open, in_progress, resolved, closed)
- `page` — Page number (default: 1)
- `per_page` — Items per page (default: 25)

**Response:**
```json
{
  "results": [
    {
      "id": 1,
      "title": "Invoice GST not calculating",
      "description": "...",
      "has_screenshot": true,
      "page_url": "#/sales/invoices/new",
      "status": "open",
      "priority": "high",
      "reported_by": "Admin",
      "created_at": "2026-12-22T10:30:00+05:30"
    }
  ],
  "total": 1,
  "page": 1,
  "per_page": 25
}
```

### `POST /api/bug-reports/`

Create a new bug report.

**Body (JSON):**
```json
{
  "title": "Invoice GST not calculating",
  "description": "When creating a new invoice...",
  "priority": "high",
  "screenshot": "data:image/png;base64,...",
  "page_url": "#/sales/invoices/new",
  "browser_info": "Mozilla/5.0..."
}
```

### `GET /api/bug-reports/<id>/`

Get full details of a single bug report (including full screenshot data).

### `PUT/PATCH /api/bug-reports/<id>/`

Update status or priority of a bug report.

**Body (JSON):**
```json
{
  "status": "resolved",
  "priority": "low"
}
```

---

## Customization

### Adding More Help Menu Items

In `bugReporter.js`, find the `createHelpButton()` function and add more `<button class="help-dropdown-item">` elements inside the `#helpDropdown` div.

### Styling

The panel uses CSS custom properties from the existing glass design system:
- `--surface-glass-elevated`, `--surface-glass-subtle`
- `--bd-glass`, `--accent`, `--accent-bg`
- `--tx`, `--tx-secondary`

It automatically adapts to dark mode via these variables.

### Admin Access

To manage bugs from Django admin, register the model:

```python
# books/admin.py
from .models import BugReport

@admin.register(BugReport)
class BugReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'status', 'priority', 'reported_by', 'organization', 'created_at')
    list_filter = ('status', 'priority', 'organization')
    search_fields = ('title', 'description')
    readonly_fields = ('created_at', 'updated_at')
```

---

## Dependencies

- **html2canvas v1.4.1** — Loaded from CDN (`cdn.jsdelivr.net`). Used for in-page screenshot capture. If CDN is unavailable, the screenshot capture falls back to a basic canvas representation.
- No additional Python packages required.

---

## Browser Support

- Chrome 90+, Firefox 90+, Edge 90+, Safari 15+
- Screenshot capture works best in Chromium-based browsers
- WhatsApp share opens in a new tab (requires WhatsApp Web or mobile app)

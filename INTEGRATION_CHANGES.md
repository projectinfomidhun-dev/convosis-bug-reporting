# Integration Changes

> Every modification required in the target project's existing shared files.
> Each change is documented with the exact file, location, and what to add.
> Code snippets are provided in the `snippets/` folder.

---

## 1. `books/models.py` — Add BugReport model

**Snippet**: `snippets/model_bugreport.py`
**Location**: Append at the **end of the file** (after the last existing model class)
**Lines added**: ~62

The BugReport class depends on:
- `Organization` model (defined earlier in the same file)
- `from django.conf import settings` (already imported at top of file)
- `models` from `django.db` (already imported)

---

## 2. `books/api.py` — Add import + 2 view functions

### 2a. Import addition

**Snippet**: `snippets/api_import_line.txt`
**Location**: Find the multi-line model import block near the top of api.py. Add `BugReport,` to that import list.

### 2b. View functions

**Snippet**: `snippets/api_views.py`
**Location**: Append at the **end of the file** (after the last existing view function)
**Lines added**: ~170

Functions depend on these existing helpers (all already defined in api.py):
- `@api_view` — authentication/dispatch decorator
- `get_user_org(request.user, request)` — returns active organization
- `ApiError(status, message)` — raises HTTP error
- `body(request)` — parses JSON request body
- `j(data, status=200)` — returns JsonResponse
- `Q` — from `django.db.models` (already imported)
- `timezone` — from `django.utils` (already imported)

---

## 3. `books/urls.py` — Add 2 URL patterns

**Snippet**: `snippets/urls_patterns.py`
**Location**: Inside the `api_patterns` list, alongside other API path entries.
**Lines added**: 2

```python
path('bug-reports/', api.bug_reports_view),
path('bug-reports/<int:pk>/', api.bug_report_detail_view),
```

---

## 4. `books/admin.py` — Register BugReportAdmin

**Snippet**: `snippets/admin_registration.py`
**Location**: After the last existing admin class registration.
**Lines added**: 6

Depends on `models.BugReport` being importable (from change #1).

---

## 5. `books/static/books/js/app.js` — Navigation + route

**Snippet**: `snippets/app_js_changes.txt`
**Two line-level changes**:

### 5a. NAV array (around line 30)

Find the Home entry and add `'Bug Reports'` to its children array:

```javascript
// BEFORE:
['Home', 'home', ['Dashboard', 'Getting Started', 'Recent Updates']],

// AFTER:
['Home', 'home', ['Dashboard', 'Getting Started', 'Recent Updates', 'Bug Reports']],
```

### 5b. ROUTES object (around line 65)

Add this route after the existing `home/recent-updates` entry:

```javascript
'home/bug-reports': r => listPage(r, LISTS['bug-reports']),
```

---

## 6. `books/static/books/js/pages.js` — List config + modal functions

### 6a. LISTS config block

**Snippet**: `snippets/pages_js_list_config.js`
**Location**: Inside the `LISTS` object, before its closing `};`
**Lines added**: ~30

### 6b. Modal and lightbox functions

**Snippet**: `snippets/pages_js_modal_functions.js`
**Location**: After the LISTS object closing `};`, before any unrelated functions
**Lines added**: ~223

Functions added:
1. `brLightbox(srcOrArray, startIdx)` — image lightbox with multi-image slider
2. `bugReportModal(title, content)` — base modal dialog
3. `bugReportDetailModal(id)` — full detail view with screenshot thumbnails
4. `bugReportStatusModal(id, row)` — status update dialog

---

## 7. `books/templates/index.html` — Script tag

**Snippet**: `snippets/index_html_script_tag.txt`
**Location**: Before `</body>`, after the existing `app.js` and `chatbot.js` script tags
**Lines added**: 1

```html
<script src="{% static 'books/js/bugReporter.js' %}?v=2.1.0"></script>
```

Must load AFTER `core.js` (for the `api()`, `toast()`, `esc()` functions).

---

## 8. `config/settings.py` — Upload size limit

**Snippet**: `snippets/settings_upload_size.txt`
**Location**: Anywhere in settings.py (suggested: near other size/limit settings)
**Lines added**: 1

```python
DATA_UPLOAD_MAX_MEMORY_SIZE = 50 * 1024 * 1024  # 50 MB
```

Increased from Django's default 2.5 MB to accommodate base64 screenshots + file attachments in POST bodies. Without this, submissions with screenshots fail with HTTP 413.

---

## Summary of Changes

| File | Type of Change | Lines Added |
|------|---------------|-------------|
| `books/models.py` | Append class | ~62 |
| `books/api.py` | Add import + append functions | ~172 |
| `books/urls.py` | Add 2 path entries | 2 |
| `books/admin.py` | Append admin class | 6 |
| `books/static/books/js/app.js` | Modify 2 existing lines | 2 |
| `books/static/books/js/pages.js` | Add config block + 4 functions | ~253 |
| `books/templates/index.html` | Add 1 script tag | 1 |
| `config/settings.py` | Add 1 setting | 1 |
| **Total** | | **~499** |

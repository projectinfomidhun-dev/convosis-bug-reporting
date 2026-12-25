# Bug Reporter — Developer Implementation Guide

> **Feature**: In-app bug reporting with screenshots, attachments, tracking dashboard, Excel export, and WhatsApp sharing.
>
> **Date**: 23 Dec 2026 | **Status**: Ready for implementation

---

## Table of Contents

1. [Feature Overview](#1-feature-overview)
2. [Files to Create](#2-files-to-create)
3. [Files to Modify](#3-files-to-modify)
4. [Step 1 — Model (models.py)](#step-1--model)
5. [Step 2 — Migrations](#step-2--migrations)
6. [Step 3 — API Views (api.py)](#step-3--api-views)
7. [Step 4 — URL Config (urls.py)](#step-4--url-config)
8. [Step 5 — Admin (admin.py)](#step-5--admin)
9. [Step 6 — Settings (settings.py)](#step-6--settings)
10. [Step 7 — Frontend: Bug Reporter FAB (bugReporter.js)](#step-7--frontend-bug-reporter-fab)
11. [Step 8 — Frontend: Listing Page (pages.js)](#step-8--frontend-listing-page)
12. [Step 9 — Frontend: Navigation (app.js)](#step-9--frontend-navigation)
13. [Step 10 — Frontend: Script Tag (index.html)](#step-10--frontend-script-tag)
14. [Step 11 — Frontend: Excel Export (pages.js)](#step-11--frontend-excel-export)
15. [Testing Checklist](#testing-checklist)
16. [API Reference](#api-reference)

---

## 1. Feature Overview

A floating bug reporter button (FAB) on every page that lets any logged-in user report bugs with:

| Feature | Details |
|---------|---------|
| **Floating FAB** | Sticky button at bottom-right, opens chatbot-style panel |
| **Screen Capture** | Uses `getDisplayMedia` API (like Awesome Screenshot) with annotation tools — crop, draw, highlight, arrow, text |
| **File Attachments** | Up to 10 files, 5MB each — images, PDFs, docs, text, zip |
| **Reporter Auto-suggest** | Name saved in localStorage, auto-suggested on next report |
| **Unique Bug IDs** | Sequential `BUG-0001`, `BUG-0002`, etc. per organization |
| **Dashboard Listing** | Sortable/filterable table under Home → Bug Reports |
| **Status Workflow** | Open → In Progress → Resolved / Closed / Rejected |
| **Detail & Lightbox** | Full detail modal with zoomable/pannable screenshot viewer |
| **WhatsApp Share** | Share bug details via `wa.me` URL with bug ID |
| **Excel Export** | Export all bugs as `.xls` with all 18 detail columns |

---

## 2. Files to Create

| File | Description |
|------|-------------|
| `books/static/books/js/bugReporter.js` | ~1580 lines — Floating FAB, report panel, screen capture, annotation editor, file attachments, WhatsApp sharing |
| `books/migrations/0120_bugreport.py` | Initial BugReport table |
| `books/migrations/0121_add_reporter_name_to_bugreport.py` | Add reporter_name field |
| `books/migrations/0122_bug_tracking_fields.py` | Add category, steps_to_reproduce, expected/actual behavior, resolution fields |
| `books/migrations/0123_bugreport_attachments.py` | Add attachments JSONField |
| `books/migrations/0124_bugreport_bug_number.py` | Add bug_number with data backfill + unique constraint |

## 3. Files to Modify

| File | What to Change |
|------|---------------|
| `books/models.py` | Add `BugReport` model class at end of file |
| `books/api.py` | Add `BugReport` to imports + 2 view functions at end |
| `books/urls.py` | Add 2 URL patterns |
| `books/admin.py` | Register `BugReportAdmin` |
| `books/static/books/js/app.js` | Add nav menu item + route (2 lines) |
| `books/static/books/js/pages.js` | Add LISTS config + modal functions + Excel export handler |
| `books/templates/index.html` | Add `<script>` tag for bugReporter.js |
| `config/settings.py` | Increase `DATA_UPLOAD_MAX_MEMORY_SIZE` to 50MB |

---

## Step 1 — Model

**File**: `books/models.py` — Add at the end of the file

> **Prerequisite**: `from django.conf import settings` must be at the top (usually already there).

```python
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
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name='bug_reports')
    bug_number = models.CharField(max_length=20, blank=True, default='')
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, related_name='bug_reports')
    reporter_name = models.CharField(max_length=150, blank=True, default='')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    category = models.CharField(
        max_length=30, choices=CATEGORY_CHOICES, default='other')
    steps_to_reproduce = models.TextField(blank=True, default='')
    expected_behavior = models.TextField(blank=True, default='')
    actual_behavior = models.TextField(blank=True, default='')
    screenshot = models.TextField(blank=True, default='')
    page_url = models.CharField(max_length=500, blank=True, default='')
    browser_info = models.CharField(max_length=500, blank=True, default='')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='open')
    priority = models.CharField(
        max_length=20, choices=PRIORITY_CHOICES, default='medium')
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
            last = (BugReport.objects
                    .filter(organization=self.organization)
                    .order_by('-id')
                    .values_list('bug_number', flat=True).first())
            seq = 1
            if last:
                try:
                    seq = int(last.split('-')[-1]) + 1
                except (ValueError, IndexError):
                    seq = (BugReport.objects
                           .filter(organization=self.organization)
                           .count() + 1)
            self.bug_number = f'BUG-{seq:04d}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.bug_number}] {self.title}"
```

### Key design decisions:
- **screenshot** is a `TextField` storing base64 data URL (not a file field) — simpler, no media storage needed
- **attachments** is a `JSONField` storing list of `{name, type, data}` objects (data is base64)
- **bug_number** auto-generates as `BUG-NNNN` per organization in the `save()` method
- **unique_together** on `(organization, bug_number)` prevents duplicates

---

## Step 2 — Migrations

> **Option A**: Copy the 5 migration files directly from the working codebase.
>
> **Option B**: After adding the model, run `python manage.py makemigrations` to generate a single fresh migration. If using Option B, adjust the migration dependency to match your project's latest migration.

### Migration 0120 — Initial table

```python
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [('books', '0119_eway_bill_workflow')]
    operations = [
        migrations.CreateModel(
            name='BugReport',
            fields=[
                ('id', models.BigAutoField(auto_created=True,
                    primary_key=True, serialize=False, verbose_name='ID')),
                ('title', models.CharField(max_length=255)),
                ('description', models.TextField(blank=True, default='')),
                ('screenshot', models.TextField(blank=True, default='')),
                ('page_url', models.CharField(blank=True, default='', max_length=500)),
                ('browser_info', models.CharField(blank=True, default='', max_length=500)),
                ('status', models.CharField(
                    choices=[('open', 'Open'), ('in_progress', 'In Progress'),
                             ('resolved', 'Resolved'), ('closed', 'Closed')],
                    default='open', max_length=20)),
                ('priority', models.CharField(
                    choices=[('low', 'Low'), ('medium', 'Medium'),
                             ('high', 'High'), ('critical', 'Critical')],
                    default='medium', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('organization', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='bug_reports', to='books.organization')),
                ('reported_by', models.ForeignKey(null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='bug_reports', to=settings.AUTH_USER_MODEL)),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
```

### Migration 0121 — Add reporter_name

```python
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('books', '0120_bugreport')]
    operations = [
        migrations.AddField(
            model_name='bugreport', name='reporter_name',
            field=models.CharField(blank=True, default='', max_length=150)),
    ]
```

### Migration 0122 — Add tracking fields

```python
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('books', '0121_add_reporter_name_to_bugreport')]
    operations = [
        migrations.AddField(model_name='bugreport', name='actual_behavior',
            field=models.TextField(blank=True, default='')),
        migrations.AddField(model_name='bugreport', name='category',
            field=models.CharField(
                choices=[('ui', 'UI / Layout'), ('functionality', 'Functionality'),
                         ('data', 'Data / Calculation'), ('performance', 'Performance'),
                         ('security', 'Security'), ('integration', 'Integration'),
                         ('other', 'Other')],
                default='other', max_length=30)),
        migrations.AddField(model_name='bugreport', name='expected_behavior',
            field=models.TextField(blank=True, default='')),
        migrations.AddField(model_name='bugreport', name='resolution_notes',
            field=models.TextField(blank=True, default='')),
        migrations.AddField(model_name='bugreport', name='resolved_at',
            field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name='bugreport', name='resolved_by_name',
            field=models.CharField(blank=True, default='', max_length=150)),
        migrations.AddField(model_name='bugreport', name='steps_to_reproduce',
            field=models.TextField(blank=True, default='')),
        migrations.AlterField(model_name='bugreport', name='status',
            field=models.CharField(
                choices=[('open', 'Open'), ('in_progress', 'In Progress'),
                         ('resolved', 'Resolved'), ('closed', 'Closed'),
                         ('rejected', 'Rejected')],
                default='open', max_length=20)),
    ]
```

### Migration 0123 — Add attachments

```python
from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('books', '0122_bug_tracking_fields')]
    operations = [
        migrations.AddField(
            model_name='bugreport', name='attachments',
            field=models.JSONField(blank=True, default=list)),
    ]
```

### Migration 0124 — Add bug_number with backfill

```python
from django.db import migrations, models

def backfill_bug_numbers(apps, schema_editor):
    BugReport = apps.get_model('books', 'BugReport')
    orgs = BugReport.objects.values_list('organization_id', flat=True).distinct()
    for org_id in orgs:
        reports = BugReport.objects.filter(organization_id=org_id).order_by('id')
        for i, report in enumerate(reports, start=1):
            report.bug_number = f'BUG-{i:04d}'
            report.save(update_fields=['bug_number'])

class Migration(migrations.Migration):
    dependencies = [('books', '0123_bugreport_attachments')]
    operations = [
        migrations.AddField(model_name='bugreport', name='bug_number',
            field=models.CharField(blank=True, default='', max_length=20)),
        migrations.RunPython(backfill_bug_numbers, migrations.RunPython.noop),
        migrations.AlterUniqueTogether(
            name='bugreport',
            unique_together={('organization', 'bug_number')}),
    ]
```

---

## Step 3 — API Views

**File**: `books/api.py`

### A. Add `BugReport` to the imports at the top

> **IMPORTANT**: This project imports models individually. Find the line like `from .models import Organization, Invoice, ...` and add `BugReport` to it.

```python
from .models import ..., BugReport
```

### B. Add these 2 views at the end of api.py

```python
@api_view
def bug_reports_view(request):
    org = get_user_org(request.user, request)
    if not org:
        raise ApiError(400, 'No active organization.')

    if request.method == 'GET':
        qs = BugReport.objects.filter(organization=org)
        status_filter = request.GET.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        priority_filter = request.GET.get('priority')
        if priority_filter:
            qs = qs.filter(priority=priority_filter)
        category_filter = request.GET.get('category')
        if category_filter:
            qs = qs.filter(category=category_filter)
        search = (request.GET.get('q') or request.GET.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(reporter_name__icontains=search))
        sort = request.GET.get('ordering') or request.GET.get('sort', '-created_at')
        allowed_sorts = {
            'created_at', '-created_at', 'title', '-title',
            'status', '-status', 'priority', '-priority',
            'category', '-category', 'reporter_name', '-reporter_name',
            'bug_number', '-bug_number'}
        if sort in allowed_sorts:
            qs = qs.order_by(sort)
        page = int(request.GET.get('page', 1))
        per_page = int(request.GET.get('page_size') or request.GET.get('per_page', 25))
        total = qs.count()
        reports = qs[(page - 1) * per_page: page * per_page]
        is_export = request.GET.get('export')
        return j({
            'results': [{
                'id': r.pk,
                'bug_number': r.bug_number,
                'title': r.title,
                'description': r.description,
                'category': r.category,
                'has_screenshot': bool(r.screenshot),
                'attachment_count': len(r.attachments) if r.attachments else 0,
                'page_url': r.page_url,
                'browser_info': r.browser_info,
                'status': r.status,
                'priority': r.priority,
                'reporter_name': r.reporter_name,
                'reported_by': r.reported_by.get_full_name() or r.reported_by.username if r.reported_by else 'Unknown',
                'resolved_by_name': r.resolved_by_name,
                'resolution_notes': r.resolution_notes or '',
                'resolved_at': r.resolved_at.isoformat() if r.resolved_at else None,
                'created_at': r.created_at.isoformat(),
                **(
                    {
                        'steps_to_reproduce': r.steps_to_reproduce or '',
                        'expected_behavior': r.expected_behavior or '',
                        'actual_behavior': r.actual_behavior or '',
                    } if is_export else {}
                ),
            } for r in reports],
            'count': total,
            'total': total,
            'page': page,
            'pages': (total + per_page - 1) // per_page if per_page else 1,
            'per_page': per_page,
        })

    if request.method == 'POST':
        d = body(request)
        title = (d.get('title') or '').strip()
        if not title:
            raise ApiError(400, 'Bug title is required.')
        attachments_raw = d.get('attachments') or []
        attachments = []
        for att in attachments_raw[:10]:
            if isinstance(att, dict) and att.get('name') and att.get('data'):
                attachments.append({
                    'name': att['name'][:255],
                    'type': (att.get('type') or '')[:100],
                    'data': att['data']})
        report = BugReport.objects.create(
            organization=org,
            reported_by=request.user,
            reporter_name=(d.get('reporter_name') or '').strip(),
            title=title,
            description=(d.get('description') or '').strip(),
            category=d.get('category', 'other'),
            steps_to_reproduce=(d.get('steps_to_reproduce') or '').strip(),
            expected_behavior=(d.get('expected_behavior') or '').strip(),
            actual_behavior=(d.get('actual_behavior') or '').strip(),
            screenshot=(d.get('screenshot') or ''),
            attachments=attachments,
            page_url=(d.get('page_url') or ''),
            browser_info=(d.get('browser_info') or ''),
            priority=d.get('priority', 'medium'),
        )
        return j({
            'id': report.pk,
            'bug_number': report.bug_number,
            'title': report.title,
            'status': report.status,
            'message': 'Bug report submitted successfully.',
        }, 201)

    raise ApiError(405, 'Method not allowed.')


@api_view
def bug_report_detail_view(request, pk):
    org = get_user_org(request.user, request)
    if not org:
        raise ApiError(400, 'No active organization.')
    try:
        report = BugReport.objects.get(pk=pk, organization=org)
    except BugReport.DoesNotExist:
        raise ApiError(404, 'Bug report not found.')

    if request.method == 'GET':
        att_idx = request.GET.get('attachment')
        if att_idx is not None:
            try:
                idx = int(att_idx)
                att = (report.attachments or [])[idx]
                return j({
                    'name': att.get('name', ''),
                    'type': att.get('type', ''),
                    'data': att.get('data', '')})
            except (ValueError, IndexError):
                raise ApiError(404, 'Attachment not found.')
        return j({
            'id': report.pk,
            'bug_number': report.bug_number,
            'title': report.title,
            'description': report.description,
            'category': report.category,
            'steps_to_reproduce': report.steps_to_reproduce,
            'expected_behavior': report.expected_behavior,
            'actual_behavior': report.actual_behavior,
            'screenshot': report.screenshot,
            'has_screenshot': bool(report.screenshot),
            'attachments': [
                {'name': a.get('name', ''), 'type': a.get('type', '')}
                for a in (report.attachments or [])],
            'attachment_count': len(report.attachments) if report.attachments else 0,
            'page_url': report.page_url,
            'browser_info': report.browser_info,
            'status': report.status,
            'priority': report.priority,
            'reporter_name': report.reporter_name,
            'reported_by': report.reported_by.get_full_name() or report.reported_by.username if report.reported_by else 'Unknown',
            'resolved_by_name': report.resolved_by_name,
            'resolution_notes': report.resolution_notes,
            'resolved_at': report.resolved_at.isoformat() if report.resolved_at else None,
            'created_at': report.created_at.isoformat(),
            'updated_at': report.updated_at.isoformat(),
        })

    if request.method in ('PUT', 'PATCH'):
        d = body(request)
        if 'status' in d:
            new_status = d['status']
            if new_status in ('resolved', 'closed') and report.status not in ('resolved', 'closed'):
                report.resolved_at = timezone.now()
            report.status = new_status
        if 'priority' in d:
            report.priority = d['priority']
        if 'resolved_by_name' in d:
            report.resolved_by_name = (d['resolved_by_name'] or '').strip()
        if 'resolution_notes' in d:
            report.resolution_notes = (d['resolution_notes'] or '').strip()
        report.save()
        return j({
            'message': 'Bug report updated.',
            'status': report.status,
            'priority': report.priority,
            'resolved_by_name': report.resolved_by_name,
            'resolved_at': report.resolved_at.isoformat() if report.resolved_at else None,
        })

    raise ApiError(405, 'Method not allowed.')
```

---

## Step 4 — URL Config

**File**: `books/urls.py` — Add inside the `api_patterns` list

```python
path('bug-reports/', api.bug_reports_view),
path('bug-reports/<int:pk>/', api.bug_report_detail_view),
```

---

## Step 5 — Admin

**File**: `books/admin.py` — Add before the `_platform_admin_models` line

```python
@admin.register(models.BugReport)
class BugReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'status', 'priority', 'reported_by', 'organization', 'created_at')
    list_filter = ('status', 'priority', 'organization')
    search_fields = ('title', 'description')
    readonly_fields = ('created_at', 'updated_at')
```

---

## Step 6 — Settings

**File**: `config/settings.py` — Add or update

```python
DATA_UPLOAD_MAX_MEMORY_SIZE = 50 * 1024 * 1024  # 50 MB (bug report screenshots + attachments)
```

> Without this, screenshot + attachment submissions will fail with a 413 error because base64-encoded screenshots can be several MB.

---

## Step 7 — Frontend: Bug Reporter FAB

**File**: `books/static/books/js/bugReporter.js` — **New file, ~1580 lines**

> This is the largest file. **Copy it directly from the working codebase** rather than recreating it.

### What it contains:

| Component | Description |
|-----------|-------------|
| `initBugReporter()` | Creates the FAB button + panel, called on `DOMContentLoaded` |
| `openBugReporter()` | Opens the panel (exposed globally for use by listing page) |
| `captureScreen()` | Screen capture via `navigator.mediaDevices.getDisplayMedia()` with `preferCurrentTab: true` |
| `openAnnotationEditor(dataUrl)` | Full annotation editor with crop, draw, highlight, arrow, text tools |
| `shareViaWhatsApp(bug)` | Opens `wa.me` URL with formatted bug details |
| `submitBugReport()` | Submits to `POST /api/bug-reports/` with all fields |
| File attachment handler | Accepts images, PDFs, docs, text, zip. Max 5MB each, 10 files total |
| Reporter auto-suggest | Stores/retrieves reporter name from `localStorage` |
| Bug list in panel | Shows submitted bugs within the FAB panel with detail view |

### Key conventions used:

- Uses `api()` function from `core.js` (prepends `/api/` to paths)
- FAB positioned at `bottom: 90px; right: 28px` (above any other bottom elements)
- Panel uses solid backgrounds, not glass/transparent
- Popups use `.pop.on` class pattern (project convention)

---

## Step 8 — Frontend: Listing Page

**File**: `books/static/books/js/pages.js` — **Modify**

### A. Add `LISTS['bug-reports']` config

Add inside the `LISTS` object (after the last existing entry like `'audit-logs'`):

```javascript
'bug-reports': {
    api: 'bug-reports',
    title: 'Bug Reports',
    bc: 'Home',
    newLabel: 'Report Bug',
    noImport: true,
    noDelete: true,
    excelCols: ['bug_number', 'title', 'reporter_name', 'category', 'priority',
        'status', 'description', 'steps_to_reproduce', 'expected_behavior',
        'actual_behavior', 'page_url', 'browser_info', 'resolved_by_name',
        'resolution_notes', 'created_at', 'resolved_at', 'has_screenshot',
        'attachment_count'],
    excelHeaders: ['Bug ID', 'Title', 'Reporter', 'Category', 'Priority',
        'Status', 'Description', 'Steps to Reproduce', 'Expected Behavior',
        'Actual Behavior', 'Page URL', 'Browser Info', 'Resolved By',
        'Resolution Notes', 'Reported At', 'Resolved At', 'Has Screenshot',
        'Attachments'],
    onNew: () => { if (typeof openBugReporter === 'function') openBugReporter(); },
    ordering: '-created_at',
    empty: 'No bug reports yet.',
    filters: [
        { name: 'status', label: 'Status', opts: [['', 'All Statuses'], ['open', 'Open'], ['in_progress', 'In Progress'], ['resolved', 'Resolved'], ['closed', 'Closed'], ['rejected', 'Rejected']] },
        { name: 'priority', label: 'Priority', opts: [['', 'All Priorities'], ['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']] },
        { name: 'category', label: 'Category', opts: [['', 'All Categories'], ['ui', 'UI/UX'], ['functionality', 'Functionality'], ['data', 'Data'], ['performance', 'Performance'], ['security', 'Security'], ['integration', 'Integration'], ['other', 'Other']] }
    ],
    cols: [
        /* BUG ID, Title (clickable), Reporter, Category (chip),
           Priority (badge), Status (clickable button with color),
           Resolved By, Files (image + paperclip icons),
           Reported date, Action icons (eye + pen) */
    ],
    onAction: async (a, r) => {
        if (a === 'view') return bugReportDetailModal(r.id);
        if (a === 'view-files') return bugReportDetailModal(r.id);
        if (a === 'update-status') return bugReportStatusModal(r.id, r);
    }
}
```

> **Copy the full `cols` array from the working file** — it contains detailed render functions for each column with proper styling.

### B. Add helper functions after the LISTS object

These 4 functions handle the bug report UI in the listing page:

1. **`brLightbox(src)`** — Full-screen image viewer with:
   - Zoom in/out buttons
   - Mouse wheel zoom
   - Click-and-drag pan
   - Keyboard shortcuts: `+`/`-` to zoom, `Esc` to close

2. **`bugReportModal(title, content)`** — Modal with solid background:
   - Light mode: `#fff` background
   - Dark mode: `#1e293b` background
   - Detects theme via `document.documentElement.dataset.theme`

3. **`bugReportDetailModal(id)`** — Full detail view:
   - Shows bug_number badge, all fields in a grid
   - Clickable screenshot opens lightbox
   - Clickable attachments: images open lightbox, non-images download
   - Fetches attachment data on-demand via `GET /api/bug-reports/{id}/?attachment={index}`

4. **`bugReportStatusModal(id, row)`** — Status update dialog:
   - Status dropdown, priority dropdown
   - Resolver name + resolution notes fields (show/hide based on status)
   - Sends `PATCH /api/bug-reports/{id}/`
   - Calls `PAGE.reload()` after save to refresh the table

---

## Step 9 — Frontend: Navigation

**File**: `books/static/books/js/app.js` — **Modify 2 lines**

### A. Add menu item in NAV array (~line 30)

```javascript
// Find the Home entry and add 'Bug Reports' to its children:
['Home', 'home', ['Dashboard', 'Getting Started', 'Recent Updates', 'Bug Reports']],
```

### B. Add route in ROUTES object (~line 65)

```javascript
'home/bug-reports': r => listPage(r, LISTS['bug-reports']),
```

---

## Step 10 — Frontend: Script Tag

**File**: `books/templates/index.html` — Add alongside other script tags

```html
<script src="{% static 'books/js/bugReporter.js' %}?v=2.0.1"></script>
```

> Must be loaded AFTER `core.js` (for the `api()` function).

---

## Step 11 — Frontend: Excel Export

**File**: `books/static/books/js/pages.js` — **Modify the listPage function**

### A. Add Excel button to the export dropdown

In the export dropdown HTML template (search for `data-x="json"`), add after the JSON button:

```html
<button type="button" class="btn" data-x="excel"
    style="width:100%;text-align:left;border:none;background:transparent;
    padding:6px 10px;font-size:12px;display:flex;align-items:center;gap:8px;">
    <i class="fa-solid fa-file-excel" style="color:#059669;"></i> Export Excel
</button>
```

### B. Add Excel export handler

In the listPage toolbar click handler, after the `else if (a === 'json')` block, add:

```javascript
else if (a === 'excel') {
    const pop = $('.export-menu-pop', root);
    if (pop) pop.style.display = 'none';
    if (!st.total && (!cache || Object.keys(cache).length === 0)) {
        toast('No data available to export.', 'err');
        return;
    }
    try {
        const res = await api(cfg.api + '/?' + qs({ ...params(), export: 'json', page_size: 500 }));
        const rows = res.results || res;
        if (!rows || (Array.isArray(rows) && !rows.length)) {
            toast('No data available to export.', 'err');
            return;
        }
        const excelCols = cfg.excelCols || Object.keys(rows[0]).filter(
            k => !['screenshot', 'attachments', 'organization'].includes(k));
        const excelHeaders = cfg.excelHeaders || excelCols.map(
            k => k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));
        const xe = s => String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        let xml = '<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n'
            + '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"'
            + ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n'
            + '<Styles><Style ss:ID="hdr"><Font ss:Bold="1" ss:Size="11"/>'
            + '<Interior ss:Color="#DBEAFE" ss:Pattern="Solid"/></Style>'
            + '<Style ss:ID="wrap"><Alignment ss:WrapText="1" ss:Vertical="Top"/>'
            + '</Style></Styles>\n'
            + '<Worksheet ss:Name="' + xe(cfg.title) + '"><Table>\n';
        excelHeaders.forEach(h => { xml += '<Column ss:Width="140"/>'; });
        xml += '\n<Row ss:StyleID="hdr">';
        excelHeaders.forEach(h => {
            xml += '<Cell><Data ss:Type="String">' + xe(h) + '</Data></Cell>';
        });
        xml += '</Row>\n';
        rows.forEach(r => {
            xml += '<Row ss:StyleID="wrap">';
            excelCols.forEach(k => {
                let v = r[k];
                if (v === null || v === undefined) v = '';
                else if (typeof v === 'object') v = JSON.stringify(v);
                xml += '<Cell><Data ss:Type="String">' + xe(v) + '</Data></Cell>';
            });
            xml += '</Row>\n';
        });
        xml += '</Table></Worksheet></Workbook>';
        const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
        const dl = document.createElement('a');
        dl.href = URL.createObjectURL(blob);
        dl.download = `${cfg.api}_export_${iso(new Date())}.xls`;
        dl.click();
        toast(`Exported ${cfg.title} as Excel!`, 'ok');
    } catch(err) { toast(err.message, 'err'); }
}
```

> This generates an XML Spreadsheet (`.xls`) that opens in Excel without needing any external library. The `excelCols` and `excelHeaders` arrays in the LISTS config control which fields are exported.

---

## Testing Checklist

- [ ] Run `python manage.py migrate` — all 5 migrations apply cleanly
- [ ] FAB button visible at bottom-right on all pages
- [ ] Click FAB — panel opens, all fields visible
- [ ] Screenshot capture — browser permission dialog — captures screen
- [ ] Annotation tools work (crop, draw, highlight, arrow, text)
- [ ] File attachment — accepts images, PDFs, docs; rejects files > 5MB
- [ ] Reporter name auto-suggests from localStorage on second report
- [ ] Submit — shows success, bug appears in list with BUG-NNNN ID
- [ ] Home → Bug Reports — table loads with all columns
- [ ] Filters (status, priority, category) work
- [ ] Search works (by title, description, reporter name)
- [ ] Column sorting works (click headers)
- [ ] Click status badge — update modal opens — save works
- [ ] Resolver name and notes appear when status = Resolved/Closed
- [ ] View detail — modal shows all fields, screenshot, attachments
- [ ] Click screenshot — lightbox opens, zoom/pan/keyboard shortcuts work
- [ ] Click image attachment — lightbox; click non-image — downloads
- [ ] Export Excel — downloads .xls with all 18 columns
- [ ] Share via WhatsApp — opens wa.me with bug details + ID
- [ ] Admin panel — Bug Reports visible and manageable

---

## API Reference

### `GET /api/bug-reports/`

List bug reports with filtering, sorting, and pagination.

| Param | Type | Description |
|-------|------|-------------|
| `q` | string | Search by title, description, or reporter name |
| `status` | string | Filter: `open`, `in_progress`, `resolved`, `closed`, `rejected` |
| `priority` | string | Filter: `low`, `medium`, `high`, `critical` |
| `category` | string | Filter: `ui`, `functionality`, `data`, `performance`, `security`, `integration`, `other` |
| `ordering` | string | Sort field (prefix `-` for descending): `created_at`, `title`, `status`, `priority`, `category`, `reporter_name`, `bug_number` |
| `page` | int | Page number (default: 1) |
| `page_size` | int | Results per page (default: 25) |
| `export` | string | If set, includes extra fields (steps_to_reproduce, expected/actual behavior) |

**Response**: `{ results: [...], count, total, page, pages, per_page }`

### `POST /api/bug-reports/`

Create a bug report.

| Field | Type | Required |
|-------|------|----------|
| `title` | string | Yes |
| `description` | string | No |
| `reporter_name` | string | No |
| `category` | string | No (default: `other`) |
| `priority` | string | No (default: `medium`) |
| `steps_to_reproduce` | string | No |
| `expected_behavior` | string | No |
| `actual_behavior` | string | No |
| `screenshot` | string | No (base64 data URL) |
| `attachments` | array | No (list of `{name, type, data}`, max 10) |
| `page_url` | string | No (auto-captured from browser) |
| `browser_info` | string | No (auto-captured from navigator) |

### `GET /api/bug-reports/{id}/`

Get full bug report details including screenshot and attachment metadata.

Optional: `?attachment={index}` — returns the full base64 data for a specific attachment.

### `PATCH /api/bug-reports/{id}/`

Update bug report status/priority.

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | New status value |
| `priority` | string | New priority value |
| `resolved_by_name` | string | Name of resolver |
| `resolution_notes` | string | Resolution description |

> `resolved_at` is auto-set when status changes to `resolved` or `closed`.

---

## Quick Start

```bash
# 1. Copy/create all files listed above
# 2. Run migrations
python manage.py migrate

# 3. Copy static files (if not using collectstatic in dev)
cp books/static/books/js/bugReporter.js staticfiles/books/js/
cp books/static/books/js/pages.js staticfiles/books/js/
cp books/static/books/js/app.js staticfiles/books/js/

# 4. Restart dev server
python manage.py runserver

# 5. Hard refresh browser (Ctrl+Shift+R)
```

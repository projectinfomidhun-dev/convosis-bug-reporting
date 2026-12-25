# Database Schema

## Table: `books_bugreport`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | BigAutoField | PK, auto-increment | Primary key |
| `organization_id` | BigInt FK | NOT NULL, CASCADE → `books_organization` | Scopes bug to an organization |
| `reported_by_id` | Int FK | NULL, SET_NULL → auth User | User who submitted the report |
| `bug_number` | VARCHAR(20) | blank, default `''` | Auto-generated: `BUG-0001`, `BUG-0002`, etc. |
| `reporter_name` | VARCHAR(150) | blank, default `''` | Human-readable name of reporter |
| `title` | VARCHAR(255) | NOT NULL | Bug title (required) |
| `description` | TEXT | blank, default `''` | Detailed description |
| `category` | VARCHAR(30) | default `'other'` | One of: ui, functionality, data, performance, security, integration, other |
| `steps_to_reproduce` | TEXT | blank, default `''` | Reproduction steps |
| `expected_behavior` | TEXT | blank, default `''` | What should happen |
| `actual_behavior` | TEXT | blank, default `''` | What actually happens |
| `screenshot` | TEXT | blank, default `''` | First screenshot as base64 data URL (backward compat) |
| `screenshots` | JSON | blank, default `[]` | Array of base64 data URL strings (multiple screenshots) |
| `page_url` | VARCHAR(500) | blank, default `''` | URL/hash route where bug was reported |
| `browser_info` | VARCHAR(500) | blank, default `''` | User-Agent string |
| `status` | VARCHAR(20) | default `'open'` | One of: open, in_progress, resolved, closed, rejected |
| `priority` | VARCHAR(20) | default `'medium'` | One of: low, medium, high, critical |
| `attachments` | JSON | blank, default `[]` | Array of `{name, type, data}` objects (base64) |
| `resolved_by_name` | VARCHAR(150) | blank, default `''` | Name of person who resolved |
| `resolution_notes` | TEXT | blank, default `''` | Resolution description |
| `resolved_at` | DATETIME | NULL | Auto-set when status changes to resolved/closed |
| `created_at` | DATETIME | auto_now_add | Report creation time |
| `updated_at` | DATETIME | auto_now | Last modification time |

### Constraints

- **unique_together**: `(organization_id, bug_number)` — prevents duplicate bug numbers within an org
- **ordering**: `-created_at` (newest first)

### Foreign Keys

| Column | References | On Delete |
|--------|-----------|-----------|
| `organization_id` | `books_organization.id` | CASCADE |
| `reported_by_id` | auth User table (via `settings.AUTH_USER_MODEL`) | SET_NULL |

## Migration Chain

```
(your latest existing migration)
  └── 0120_bugreport               — Creates the BugReport table
        └── 0121_add_reporter_name — Adds reporter_name field
              └── 0122_bug_tracking_fields — Adds category, steps, expected/actual, resolution fields; adds 'rejected' status
                    └── 0123_bugreport_attachments — Adds attachments JSONField
                          └── 0124_bugreport_bug_number — Adds bug_number field, backfills existing rows, adds unique constraint
                                └── 0125_bugreport_screenshots — Adds screenshots JSONField, migrates existing screenshot data
```

### Migration Dependency Note

Migration `0120_bugreport.py` currently depends on `('books', '0119_eway_bill_workflow')`. On the target codebase, you must change this dependency to point to whatever the target's latest existing migration is.

**Two options:**
1. **Copy all 6 migrations** and adjust only the dependency in `0120` to match the target's latest migration.
2. **Skip the migrations entirely**, add the BugReport model from `snippets/model_bugreport.py`, and run `python manage.py makemigrations` to generate a single fresh migration suited to the target.

## Data Storage Notes

- **screenshot**: Stores the first screenshot as a base64 `data:image/jpeg;base64,...` string directly in the TEXT field. No file storage or media configuration needed.
- **screenshots**: JSON array of base64 strings. Supports up to 20 screenshots per report.
- **attachments**: JSON array of `{name: string, type: string, data: string}` where `data` is base64. Max 10 attachments, 5MB each.
- Base64 storage is intentional — eliminates the need for media file configuration, S3 buckets, or file serving middleware.

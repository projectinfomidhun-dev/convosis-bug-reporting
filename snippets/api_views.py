# ============================================================================
# API VIEW FUNCTIONS
# Add these 2 functions at the END of books/api.py
#
# Prerequisites already present in the host project's api.py:
#   - @api_view decorator
#   - get_user_org(), ApiError, body(), j() helper functions
#   - Q (from django.db.models)
#   - timezone (from django.utils)
#   - BugReport imported from .models (see api_import_line.txt)
# ============================================================================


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
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search) | Q(reporter_name__icontains=search))
        sort = request.GET.get('ordering') or request.GET.get('sort', '-created_at')
        allowed_sorts = {'created_at', '-created_at', 'title', '-title', 'status', '-status', 'priority', '-priority', 'category', '-category', 'reporter_name', '-reporter_name', 'bug_number', '-bug_number'}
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
                'has_screenshot': bool(r.screenshot) or bool(r.screenshots),
                'screenshot_count': len(r.screenshots) if r.screenshots else (1 if r.screenshot else 0),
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
                attachments.append({'name': att['name'][:255], 'type': (att.get('type') or '')[:100], 'data': att['data']})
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
            screenshots=[s for s in (d.get('screenshots') or []) if isinstance(s, str) and s][:20] or ([d['screenshot']] if d.get('screenshot') else []),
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
                return j({'name': att.get('name', ''), 'type': att.get('type', ''), 'data': att.get('data', '')})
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
            'screenshots': report.screenshots if report.screenshots else ([report.screenshot] if report.screenshot else []),
            'has_screenshot': bool(report.screenshot) or bool(report.screenshots),
            'screenshot_count': len(report.screenshots) if report.screenshots else (1 if report.screenshot else 0),
            'attachments': [{'name': a.get('name', ''), 'type': a.get('type', '')} for a in (report.attachments or [])],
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

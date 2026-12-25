// ============================================================================
// LISTS CONFIG FOR BUG REPORTS
// Add this entry INSIDE the LISTS object in books/static/books/js/pages.js
// Place it after the last existing entry (e.g. after 'audit-logs').
// The LISTS object ends with  };  — add this before that closing.
//
// Prerequisites: The LISTS object, listPage(), api(), esc(), toast(),
//   PAGE.reload(), spinner, iso(), qs() — all already in pages.js
// ============================================================================

  'bug-reports': {
    api: 'bug-reports', title: 'Bug Reports', bc: 'Home', newLabel: 'Report Bug', noImport: true, noDelete: true,
    excelCols: ['bug_number', 'title', 'reporter_name', 'category', 'priority', 'status', 'description', 'steps_to_reproduce', 'expected_behavior', 'actual_behavior', 'page_url', 'browser_info', 'resolved_by_name', 'resolution_notes', 'created_at', 'resolved_at', 'screenshot_count', 'attachment_count'],
    excelHeaders: ['Bug ID', 'Title', 'Reporter', 'Category', 'Priority', 'Status', 'Description', 'Steps to Reproduce', 'Expected Behavior', 'Actual Behavior', 'Page URL', 'Browser Info', 'Resolved By', 'Resolution Notes', 'Reported At', 'Resolved At', 'Screenshots', 'Attachments'],
    onNew: () => { if (typeof openBugReporter === 'function') openBugReporter(); },
    ordering: '-created_at', empty: 'No bug reports yet.',
    filters: [
      { name: 'status', label: 'Status', opts: [['', 'All Statuses'], ['open', 'Open'], ['in_progress', 'In Progress'], ['resolved', 'Resolved'], ['closed', 'Closed'], ['rejected', 'Rejected']] },
      { name: 'priority', label: 'Priority', opts: [['', 'All Priorities'], ['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']] },
      { name: 'category', label: 'Category', opts: [['', 'All Categories'], ['ui', 'UI/UX'], ['functionality', 'Functionality'], ['data', 'Data'], ['performance', 'Performance'], ['security', 'Security'], ['integration', 'Integration'], ['other', 'Other']] }
    ],
    cols: [
      { h: 'BUG ID', f: r => `<span style="font-weight:600;color:var(--accent);font-size:12px;white-space:nowrap;">${esc(r.bug_number || '#' + r.id)}</span>` },
      { h: 'Title', s: 'title', f: r => `<button class="lk" type="button" data-act="view" data-id="${r.id}" style="text-align:left;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.title)}</button>` },
      { h: 'Reporter', s: 'reporter_name', f: r => esc(r.reporter_name || r.reported_by || '—') },
      { h: 'Category', s: 'category', f: r => { const cat = { ui: 'UI/UX', functionality: 'Functionality', data: 'Data', performance: 'Performance', security: 'Security', integration: 'Integration', other: 'Other' }; return `<span class="pastel-chip">${esc(cat[r.category] || r.category || '—')}</span>`; } },
      { h: 'Priority', s: 'priority', f: r => { const cls = { critical: 'dn', high: 'ba', medium: 'wa', low: 'ok' }; return `<span class="bdg ${cls[r.priority] || ''}" style="font-weight:700;font-size:10px;text-transform:uppercase;padding:2px 8px;line-height:1.3;">${esc(r.priority || '—')}</span>`; } },
      { h: 'Status', s: 'status', f: r => { const lbl = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed', rejected: 'Rejected' }; const bg = { open: '#dbeafe', in_progress: '#fef3c7', resolved: '#d1fae5', closed: '#f1f5f9', rejected: '#fee2e2' }; const fg = { open: '#1d4ed8', in_progress: '#b45309', resolved: '#059669', closed: '#475569', rejected: '#dc2626' }; return `<button type="button" data-act="update-status" data-id="${r.id}" style="background:${bg[r.status] || '#f1f5f9'};color:${fg[r.status] || '#475569'};border:none;border-radius:6px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;line-height:1.4;" title="Click to change status">${esc(lbl[r.status] || r.status)} <i class="fa-solid fa-pen" style="font-size:8px;margin-left:3px;opacity:.6;"></i></button>`; } },
      { h: 'Resolved By', f: r => esc(r.resolved_by_name || '—') },
      { h: 'Files', f: r => { const icons = []; const ssCnt = r.screenshot_count || (r.has_screenshot ? 1 : 0); if (ssCnt) icons.push(`<span style="display:inline-flex;align-items:center;gap:3px;"><i class="fa-solid fa-image" style="color:#3b82f6;" title="${ssCnt} screenshot(s)"></i>${ssCnt > 1 ? `<span style="font-size:10px;font-weight:700;color:#3b82f6;">${ssCnt}</span>` : ''}</span>`); if (r.attachment_count) icons.push(`<i class="fa-solid fa-paperclip" style="color:#8b5cf6;" title="${r.attachment_count} attachment(s)"></i>`); return icons.length ? `<button type="button" data-act="view-files" data-id="${r.id}" style="background:none;border:none;cursor:pointer;display:inline-flex;gap:10px;align-items:center;font-size:14px;">${icons.join('')}</button>` : '<span style="color:#cbd5e1;">—</span>'; } },
      { h: 'Reported', s: 'created_at', f: r => { if (!r.created_at) return '—'; const d = new Date(r.created_at); return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); } },
      { h: '', f: r => `<div style="display:inline-flex;gap:6px;align-items:center;"><button type="button" data-act="view" data-id="${r.id}" title="View details" style="background:none;border:1px solid var(--bd-glass,#e2e8f0);border-radius:6px;width:30px;height:28px;cursor:pointer;display:grid;place-items:center;color:var(--accent,#2563eb);font-size:13px;"><i class="fa-solid fa-eye"></i></button><button type="button" data-act="update-status" data-id="${r.id}" title="Update status" style="background:none;border:1px solid var(--bd-glass,#e2e8f0);border-radius:6px;width:30px;height:28px;cursor:pointer;display:grid;place-items:center;color:#f59e0b;font-size:13px;"><i class="fa-solid fa-pen-to-square"></i></button></div>` }
    ],
    onAction: async (a, r) => {
      if (a === 'view') return bugReportDetailModal(r.id);
      if (a === 'view-files') return bugReportDetailModal(r.id);
      if (a === 'update-status') return bugReportStatusModal(r.id, r);
    }
  }

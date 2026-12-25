// ============================================================================
// BUG REPORT MODAL FUNCTIONS
// Add these 4 functions in books/static/books/js/pages.js
// Place them AFTER the LISTS object (after the closing  };  )
// and BEFORE any unrelated functions like kvBox.
//
// Functions included:
//   1. brLightbox(srcOrArray, startIdx) — Full-screen image viewer with
//      zoom, pan, keyboard shortcuts, and prev/next slider for multiple images
//   2. bugReportModal(title, content) — Base modal with theme-aware styling
//   3. bugReportDetailModal(id) — Full detail view with thumbnails + lightbox
//   4. bugReportStatusModal(id, row) — Status/priority update dialog
//
// Prerequisites: api(), esc(), toast(), spinner, errBox(), PAGE.reload()
// ============================================================================

function brLightbox(srcOrArray, startIdx) {
  const images = Array.isArray(srcOrArray) ? srcOrArray : [srcOrArray];
  let idx = startIdx || 0;
  const lb = document.createElement('div');
  lb.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;cursor:zoom-out;';

  function renderLb() {
    const hasMulti = images.length > 1;
    lb.innerHTML = `
      <img src="${images[idx]}" style="max-width:90vw;max-height:${hasMulti ? '78vh' : '92vh'};object-fit:contain;border-radius:6px;box-shadow:0 0 40px rgba(0,0,0,.5);transition:transform .2s;" alt="Full size">
      <div style="position:fixed;top:16px;right:20px;display:flex;gap:8px;z-index:10000;">
        <button type="button" data-lb-zoom-in style="background:rgba(255,255,255,.15);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);border-radius:8px;width:36px;height:36px;cursor:pointer;color:#fff;font-size:16px;display:grid;place-items:center;" title="Zoom in"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
        <button type="button" data-lb-zoom-out style="background:rgba(255,255,255,.15);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);border-radius:8px;width:36px;height:36px;cursor:pointer;color:#fff;font-size:16px;display:grid;place-items:center;" title="Zoom out"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
        <button type="button" data-lb-close style="background:rgba(255,255,255,.15);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);border-radius:8px;width:36px;height:36px;cursor:pointer;color:#fff;font-size:18px;display:grid;place-items:center;" title="Close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      ${hasMulti ? `
        <button type="button" data-lb-prev style="position:absolute;left:16px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,.15);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);border-radius:50%;width:44px;height:44px;cursor:pointer;color:#fff;font-size:22px;display:grid;place-items:center;z-index:10000;" title="Previous">&#8249;</button>
        <button type="button" data-lb-next style="position:absolute;right:16px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,.15);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);border-radius:50%;width:44px;height:44px;cursor:pointer;color:#fff;font-size:22px;display:grid;place-items:center;z-index:10000;" title="Next">&#8250;</button>
        <div style="position:fixed;bottom:56px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:10000;">
          ${images.map((s, i) => `<img src="${s}" data-lb-thumb="${i}" style="width:48px;height:36px;object-fit:cover;border-radius:6px;border:2px solid ${i === idx ? '#fff' : 'transparent'};cursor:pointer;opacity:${i === idx ? '1' : '0.5'};transition:opacity .15s,border-color .15s;" alt="Thumb ${i + 1}">`).join('')}
        </div>
        <div style="position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.6);color:#fff;font-size:13px;font-weight:600;padding:6px 16px;border-radius:20px;z-index:10000;">${idx + 1} / ${images.length}</div>
      ` : ''}
    `;
    bindLbEvents();
  }

  function bindLbEvents() {
    const img = lb.querySelector('img');
    let scale = 1, dragging = false, dx = 0, dy = 0, ox = 0, oy = 0;
    lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('[data-lb-close]')) close(); });
    lb.querySelector('[data-lb-zoom-in]').addEventListener('click', e => { e.stopPropagation(); scale = Math.min(scale + 0.25, 5); img.style.transform = `scale(${scale})`; });
    lb.querySelector('[data-lb-zoom-out]').addEventListener('click', e => { e.stopPropagation(); scale = Math.max(scale - 0.25, 0.25); img.style.transform = `scale(${scale})`; });
    img.addEventListener('click', e => e.stopPropagation());
    img.style.cursor = 'grab';
    img.addEventListener('mousedown', e => { dragging = true; img.style.cursor = 'grabbing'; ox = e.clientX - dx; oy = e.clientY - dy; e.preventDefault(); });
    document.addEventListener('mousemove', e => { if (!dragging) return; dx = e.clientX - ox; dy = e.clientY - oy; img.style.transform = `scale(${scale}) translate(${dx / scale}px,${dy / scale}px)`; });
    document.addEventListener('mouseup', () => { dragging = false; if (img) img.style.cursor = 'grab'; });
    img.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); scale = Math.max(0.25, Math.min(5, scale + (e.deltaY < 0 ? 0.15 : -0.15))); img.style.transform = `scale(${scale}) translate(${dx / scale}px,${dy / scale}px)`; }, { passive: false });
    const prevBtn = lb.querySelector('[data-lb-prev]');
    const nextBtn = lb.querySelector('[data-lb-next]');
    if (prevBtn) prevBtn.addEventListener('click', e => { e.stopPropagation(); idx = (idx - 1 + images.length) % images.length; renderLb(); });
    if (nextBtn) nextBtn.addEventListener('click', e => { e.stopPropagation(); idx = (idx + 1) % images.length; renderLb(); });
    lb.querySelectorAll('[data-lb-thumb]').forEach(t => {
      t.addEventListener('click', e => { e.stopPropagation(); idx = Number(t.dataset.lbThumb); renderLb(); });
    });
  }

  renderLb();
  document.body.appendChild(lb);
  const close = () => { document.removeEventListener('keydown', onKey); lb.remove(); };
  const onKey = e => {
    if (e.key === 'Escape') close();
    if (e.key === '+' || e.key === '=') { const img = lb.querySelector('img'); let s = parseFloat(img.style.transform?.match(/scale\(([\d.]+)\)/)?.[1] || 1); s = Math.min(s + 0.25, 5); img.style.transform = `scale(${s})`; }
    if (e.key === '-') { const img = lb.querySelector('img'); let s = parseFloat(img.style.transform?.match(/scale\(([\d.]+)\)/)?.[1] || 1); s = Math.max(s - 0.25, 0.25); img.style.transform = `scale(${s})`; }
    if (e.key === 'ArrowLeft' && images.length > 1) { idx = (idx - 1 + images.length) % images.length; renderLb(); }
    if (e.key === 'ArrowRight' && images.length > 1) { idx = (idx + 1) % images.length; renderLb(); }
  };
  document.addEventListener('keydown', onKey);
}

function bugReportModal(title, content) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,.35);display:grid;place-items:center;';
  const dark = document.documentElement.dataset.theme === 'dark';
  const bg = dark ? '#1e293b' : '#fff';
  const bd = dark ? '#334155' : '#e2e8f0';
  const txSub = dark ? '#94a3b8' : '#64748b';
  overlay.innerHTML = `<div style="background:${bg};border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);max-width:680px;width:92%;max-height:85vh;overflow:auto;padding:0;border:1px solid ${bd};">
    <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid ${bd};position:sticky;top:0;background:${bg};z-index:1;border-radius:14px 14px 0 0;"><h3 style="margin:0;font-size:16px;font-weight:700;">${title}</h3><button type="button" data-br-modal-close style="background:none;border:none;cursor:pointer;font-size:18px;color:${txSub};padding:4px 8px;"><i class="fa-solid fa-xmark"></i></button></div>
    <div data-br-modal-body style="padding:20px;">${content}</div>
  </div>`;
  document.body.appendChild(overlay);
  const close = () => { document.removeEventListener('keydown', onKey); overlay.remove(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target.closest('[data-br-modal-close]')) close(); });
  document.addEventListener('keydown', onKey);
  return { overlay, body: overlay.querySelector('[data-br-modal-body]'), close };
}

async function bugReportDetailModal(id) {
  const m = bugReportModal('Bug Report Details', spinner);
  try {
    const r = await api('bug-reports/' + id + '/');
    const cat = { ui: 'UI/UX', functionality: 'Functionality', data: 'Data', performance: 'Performance', security: 'Security', integration: 'Integration', other: 'Other' };
    const statusLabel = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed', rejected: 'Rejected' };
    const statusBg = { open: '#dbeafe', in_progress: '#fef3c7', resolved: '#d1fae5', closed: '#f1f5f9', rejected: '#fee2e2' };
    const statusFg = { open: '#1d4ed8', in_progress: '#b45309', resolved: '#059669', closed: '#475569', rejected: '#dc2626' };
    const created = r.created_at ? new Date(r.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
    const resolved = r.resolved_at ? new Date(r.resolved_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
    const attachments = r.attachments || [];
    m.body.innerHTML = `
      <div style="display:grid;gap:14px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-weight:700;font-size:14px;color:var(--accent);background:#eff6ff;padding:2px 8px;border-radius:5px;">${esc(r.bug_number || '#' + r.id)}</span>
          <span style="font-weight:700;font-size:15px;">${esc(r.title)}</span>
          <span style="background:${statusBg[r.status] || '#f1f5f9'};color:${statusFg[r.status] || '#475569'};border-radius:6px;padding:3px 10px;font-size:11px;font-weight:700;white-space:nowrap;">${esc(statusLabel[r.status] || r.status)}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;">
          <div><strong>Reporter:</strong> ${esc(r.reporter_name || r.reported_by || '—')}</div>
          <div><strong>Category:</strong> ${esc(cat[r.category] || r.category || '—')}</div>
          <div><strong>Priority:</strong> <span style="font-weight:700;text-transform:uppercase;">${esc(r.priority)}</span></div>
          <div><strong>Reported:</strong> ${created}</div>
          <div><strong>Page URL:</strong> ${r.page_url ? `<a href="${esc(r.page_url)}" style="color:var(--accent);word-break:break-all;">${esc(r.page_url)}</a>` : '—'}</div>
          <div><strong>Browser:</strong> <span style="font-size:11px;word-break:break-all;">${esc(r.browser_info || '—')}</span></div>
          ${r.resolved_by_name ? `<div><strong>Resolved By:</strong> ${esc(r.resolved_by_name)}</div>` : ''}
          ${r.resolved_at ? `<div><strong>Resolved At:</strong> ${resolved}</div>` : ''}
        </div>
        ${r.description ? `<div><strong>Description:</strong><div style="margin-top:4px;padding:10px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;font-size:13px;white-space:pre-wrap;">${esc(r.description)}</div></div>` : ''}
        ${r.steps_to_reproduce ? `<div><strong>Steps to Reproduce:</strong><div style="margin-top:4px;padding:10px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;font-size:13px;white-space:pre-wrap;">${esc(r.steps_to_reproduce)}</div></div>` : ''}
        ${r.expected_behavior ? `<div><strong>Expected Behavior:</strong><div style="margin-top:4px;padding:10px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;font-size:13px;white-space:pre-wrap;">${esc(r.expected_behavior)}</div></div>` : ''}
        ${r.actual_behavior ? `<div><strong>Actual Behavior:</strong><div style="margin-top:4px;padding:10px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;font-size:13px;white-space:pre-wrap;">${esc(r.actual_behavior)}</div></div>` : ''}
        ${r.resolution_notes ? `<div><strong>Resolution Notes:</strong><div style="margin-top:4px;padding:10px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;font-size:13px;white-space:pre-wrap;">${esc(r.resolution_notes)}</div></div>` : ''}
        ${(() => {
          const ssArr = r.screenshots && r.screenshots.length ? r.screenshots : (r.screenshot ? [r.screenshot] : []);
          if (!ssArr.length) return '';
          return `<div><strong>Screenshot${ssArr.length > 1 ? 's' : ''} (${ssArr.length}):</strong> <span style="font-size:11px;color:var(--tx-secondary,#64748b);">(click to view full size)</span>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;" data-br-ss-thumbs>
              ${ssArr.map((src, i) => `<div style="width:100px;height:75px;border-radius:8px;overflow:hidden;border:1.5px solid var(--bd-glass,#e2e8f0);cursor:pointer;transition:border-color .15s,transform .15s;" data-br-ss-idx="${i}" onmouseover="this.style.borderColor='var(--accent,#2563eb)';this.style.transform='scale(1.05)'" onmouseout="this.style.borderColor='var(--bd-glass,#e2e8f0)';this.style.transform='scale(1)'"><img src="${esc(src)}" style="width:100%;height:100%;object-fit:cover;" alt="Screenshot ${i + 1}"></div>`).join('')}
            </div></div>`;
        })()}
        ${attachments.length ? `<div><strong>Attachments (${attachments.length}):</strong> <span style="font-size:11px;color:var(--tx-secondary,#64748b);">(click to view full size or download)</span><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;" id="br-detail-attachments">${attachments.map((a, i) => {
          const isImg = (a.type || '').startsWith('image/');
          return `<div style="display:flex;align-items:center;gap:6px;padding:8px 14px;background:var(--surface-glass-subtle,#f8fafc);border-radius:8px;border:1px solid var(--bd-glass,#e2e8f0);font-size:12px;cursor:pointer;transition:border-color .15s;" data-br-att-idx="${i}" title="${isImg ? 'Click to view full size' : 'Click to download'}" onmouseover="this.style.borderColor='var(--accent,#2563eb)'" onmouseout="this.style.borderColor='var(--bd-glass,#e2e8f0)'">
            <i class="fa-solid ${isImg ? 'fa-image' : 'fa-file'}" style="color:${isImg ? '#3b82f6' : '#8b5cf6'};font-size:14px;"></i>
            <span style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.name)}</span>
            <i class="fa-solid ${isImg ? 'fa-expand' : 'fa-download'}" style="font-size:10px;opacity:.5;margin-left:2px;"></i>
          </div>`;
        }).join('')}</div></div>` : ''}
      </div>`;
    const ssThumbsContainer = m.body.querySelector('[data-br-ss-thumbs]');
    if (ssThumbsContainer) {
      const ssArr = r.screenshots && r.screenshots.length ? r.screenshots : (r.screenshot ? [r.screenshot] : []);
      ssThumbsContainer.querySelectorAll('[data-br-ss-idx]').forEach(thumb => {
        thumb.addEventListener('click', () => brLightbox(ssArr, Number(thumb.dataset.brSsIdx)));
      });
    }
    if (attachments.length) {
      m.body.querySelector('#br-detail-attachments').addEventListener('click', async (e) => {
        const el = e.target.closest('[data-br-att-idx]');
        if (!el) return;
        const idx = Number(el.dataset.brAttIdx);
        const att = attachments[idx];
        el.style.opacity = '.6';
        try {
          const full = await api('bug-reports/' + id + '/?attachment=' + idx);
          el.style.opacity = '1';
          if (!full.data) { toast('Attachment data not available.', 'err'); return; }
          if ((att.type || '').startsWith('image/')) {
            brLightbox(full.data);
          } else {
            const link = document.createElement('a');
            link.href = full.data;
            link.download = att.name || 'attachment';
            document.body.appendChild(link);
            link.click();
            link.remove();
          }
        } catch (err) { el.style.opacity = '1'; toast('Could not load attachment.', 'err'); }
      });
    }
  } catch (e) { m.body.innerHTML = errBox(e.message, true); }
}

async function bugReportStatusModal(id, row) {
  const statusLabel = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed', rejected: 'Rejected' };
  const statusBg = { open: '#dbeafe', in_progress: '#fef3c7', resolved: '#d1fae5', closed: '#f1f5f9', rejected: '#fee2e2' };
  const statusFg = { open: '#1d4ed8', in_progress: '#b45309', resolved: '#059669', closed: '#475569', rejected: '#dc2626' };
  const m = bugReportModal('Update Bug — #' + id, `
    <div style="display:grid;gap:14px;">
      <div style="font-size:13px;">Current: <span style="background:${statusBg[row.status] || '#f1f5f9'};color:${statusFg[row.status] || '#475569'};border-radius:6px;padding:3px 10px;font-size:11px;font-weight:700;">${esc(statusLabel[row.status] || row.status)}</span></div>
      <div>
        <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px;">New Status</label>
        <select id="br-status-sel" class="in" style="width:100%;">
          ${['open', 'in_progress', 'resolved', 'closed', 'rejected'].map(s => `<option value="${s}" ${s === row.status ? 'selected' : ''}>${esc(statusLabel[s])}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px;">Priority</label>
        <select id="br-priority-sel" class="in" style="width:100%;">
          ${['low', 'medium', 'high', 'critical'].map(p => `<option value="${p}" ${p === row.priority ? 'selected' : ''}>${esc(p.charAt(0).toUpperCase() + p.slice(1))}</option>`).join('')}
        </select>
      </div>
      <div id="br-resolver-wrap" style="${['resolved', 'closed'].includes(row.status) ? '' : 'display:none;'}">
        <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px;">Resolved By</label>
        <input type="text" id="br-resolver-name" class="in" style="width:100%;" placeholder="Name of person who resolved" value="${esc(row.resolved_by_name || '')}">
      </div>
      <div id="br-resolution-wrap" style="${['resolved', 'closed'].includes(row.status) ? '' : 'display:none;'}">
        <label style="font-size:13px;font-weight:600;display:block;margin-bottom:4px;">Resolution Notes</label>
        <textarea id="br-resolution-notes" class="in" rows="3" style="width:100%;resize:vertical;" placeholder="What was done to fix this bug?"></textarea>
      </div>
      <button type="button" class="btn p" id="br-status-save" style="justify-self:start;">Save Changes</button>
    </div>
  `);
  const statusSel = m.overlay.querySelector('#br-status-sel');
  statusSel.addEventListener('change', () => {
    const show = ['resolved', 'closed'].includes(statusSel.value);
    m.overlay.querySelector('#br-resolver-wrap').style.display = show ? '' : 'none';
    m.overlay.querySelector('#br-resolution-wrap').style.display = show ? '' : 'none';
  });
  m.overlay.querySelector('#br-status-save').addEventListener('click', async function () {
    this.disabled = true;
    this.textContent = 'Saving...';
    try {
      const payload = {
        status: statusSel.value,
        priority: m.overlay.querySelector('#br-priority-sel').value,
      };
      if (['resolved', 'closed'].includes(statusSel.value)) {
        payload.resolved_by_name = (m.overlay.querySelector('#br-resolver-name').value || '').trim();
        payload.resolution_notes = (m.overlay.querySelector('#br-resolution-notes').value || '').trim();
      }
      await api('bug-reports/' + id + '/', { method: 'PATCH', body: payload });
      toast('Bug report updated.', 'ok');
      m.close();
      if (typeof PAGE !== 'undefined' && PAGE.reload) PAGE.reload();
    } catch (e) {
      toast(e.message || 'Failed to update.', 'err');
      this.disabled = false;
      this.textContent = 'Save Changes';
    }
  });
}

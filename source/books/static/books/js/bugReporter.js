'use strict';

(function () {
  let isOpen = false;
  let currentView = 'menu';        // 'menu' | 'form' | 'list' | 'detail'
  let screenshotDataUrl = null;
  let screenshotDataUrls = [];
  let attachedFiles = [];
  let bugsList = [];
  let selectedBug = null;

  function injectStyles() {
    if (document.getElementById('bugreporter-styles')) return;
    const style = document.createElement('style');
    style.id = 'bugreporter-styles';
    style.textContent = `

      /* ── Floating bug report button ── */
      #bugreporter-fab {
        position: fixed;
        bottom: 90px;
        right: 28px;
        z-index: 99998;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        border: 1.5px solid rgba(220, 38, 38, 0.45);
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(20px) saturate(180%);
        box-shadow: 0 8px 24px -4px rgba(220, 38, 38, 0.3), 0 0 12px rgba(239, 68, 68, 0.15);
        cursor: pointer;
        display: grid;
        place-items: center;
        transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      #bugreporter-fab:hover {
        transform: translateY(-3px) scale(1.08);
        box-shadow: 0 12px 32px -4px rgba(220, 38, 38, 0.45), 0 0 20px rgba(239, 68, 68, 0.3);
        border-color: #dc2626;
      }
      #bugreporter-fab svg { stroke: #dc2626; }
      #bugreporter-fab .br-fab-tooltip {
        position: absolute;
        right: calc(100% + 10px);
        top: 50%;
        transform: translateY(-50%);
        background: #1e293b;
        color: #fff;
        font-size: 12px;
        font-weight: 600;
        padding: 6px 12px;
        border-radius: 8px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s;
      }
      #bugreporter-fab:hover .br-fab-tooltip { opacity: 1; }
      [data-theme="dark"] #bugreporter-fab {
        background: rgba(30, 30, 30, 0.9);
        border-color: rgba(239, 68, 68, 0.5);
      }

      /* ── Reporter name suggestions ── */
      .br-suggestions {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        z-index: 10;
        background: var(--surface-glass-elevated, #fff);
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.1));
        border-radius: 8px;
        box-shadow: 0 8px 20px rgba(0,0,0,0.12);
        max-height: 150px;
        overflow-y: auto;
      }
      .br-form-row { display: flex; gap: 10px; }
      .br-suggestions:empty { display: none; }
      .br-suggestion-item {
        padding: 8px 12px;
        font-size: 13px;
        font-weight: 500;
        color: var(--tx, #1a1a1a);
        cursor: pointer;
        transition: background 0.1s;
      }
      .br-suggestion-item:hover {
        background: var(--accent-bg, #e0f2fe);
        color: var(--accent, #0284c7);
      }

      /* ── Bug reporter panel (chatbot-like) ── */
      #bugreporter-panel {
        position: fixed;
        bottom: 24px;
        right: 24px;
        width: 420px;
        max-width: calc(100vw - 32px);
        max-height: calc(100vh - 80px);
        background: var(--surface-glass-elevated, rgba(255,255,255,0.97));
        backdrop-filter: blur(28px) saturate(180%);
        border: 1.5px solid var(--bd-glass, rgba(0,0,0,0.1));
        border-radius: 18px;
        box-shadow: 0 25px 60px -15px rgba(0,0,0,0.22), 0 0 25px rgba(2,132,199,0.12);
        z-index: 100001;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
        transform: translateY(20px) scale(0.96);
        pointer-events: none;
        font-family: inherit;
      }
      #bugreporter-panel.open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      /* ── Header ── */
      .br-header {
        padding: 14px 18px;
        border-bottom: 1.5px solid var(--bd-glass, rgba(0,0,0,0.08));
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: var(--accent-bg, #e0f2fe);
      }
      .br-header-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .br-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--accent, #0284c7), #0369a1);
        display: grid;
        place-items: center;
        box-shadow: 0 0 12px rgba(2,132,199,0.4);
      }
      .br-avatar svg { stroke: #fff; }
      .br-title-wrap h3 {
        margin: 0;
        font-size: 14.5px;
        font-weight: 800;
        color: var(--accent, #0284c7);
        letter-spacing: -0.2px;
      }
      .br-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        color: var(--tx-secondary, #64748b);
        font-weight: 600;
      }
      .br-status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 6px #22c55e;
      }
      .br-header-actions { display: flex; gap: 4px; }
      .br-tool-btn {
        background: transparent;
        border: none;
        color: var(--tx-secondary, #64748b);
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        display: grid;
        place-items: center;
        transition: all 0.15s;
      }
      .br-tool-btn:hover {
        background: rgba(2,132,199,0.1);
        color: var(--accent, #0284c7);
      }
      .br-tool-btn svg { stroke: currentColor; }

      /* ── Body ── */
      .br-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .br-body::-webkit-scrollbar { width: 5px; }
      .br-body::-webkit-scrollbar-thumb { background: rgba(2,132,199,0.25); border-radius: 4px; }

      /* ── Menu view ── */
      .br-menu-card {
        background: var(--surface-glass-subtle, rgba(255,255,255,0.7));
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.08));
        border-radius: 12px;
        padding: 14px 16px;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .br-menu-card:hover {
        background: var(--accent-bg, #e0f2fe);
        border-color: var(--accent, #0284c7);
        transform: translateX(3px);
      }
      .br-menu-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: linear-gradient(135deg, var(--accent, #0284c7), #0369a1);
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .br-menu-icon svg { stroke: #fff; }
      .br-menu-text h4 {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--tx, #1a1a1a);
      }
      .br-menu-text p {
        margin: 2px 0 0;
        font-size: 11.5px;
        color: var(--tx-secondary, #64748b);
        font-weight: 500;
      }

      /* ── Form view ── */
      .br-form-group {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .br-form-group label {
        font-size: 12px;
        font-weight: 700;
        color: var(--tx-secondary, #64748b);
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .br-form-group input,
      .br-form-group textarea,
      .br-form-group select {
        background: var(--surface-glass-subtle, #fff);
        border: 1.5px solid var(--bd-glass, rgba(0,0,0,0.12));
        border-radius: 10px;
        padding: 10px 14px;
        color: var(--tx, #1a1a1a);
        font-size: 13.5px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .br-form-group input:focus,
      .br-form-group textarea:focus,
      .br-form-group select:focus {
        border-color: var(--accent, #0284c7);
        box-shadow: 0 0 0 3px rgba(2,132,199,0.15);
      }
      .br-form-group textarea {
        resize: vertical;
        min-height: 70px;
        max-height: 150px;
        line-height: 1.5;
      }

      /* Screenshot area */
      .br-screenshot-area {
        border: 2px dashed var(--bd-glass, rgba(0,0,0,0.15));
        border-radius: 12px;
        padding: 16px;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s;
        position: relative;
        min-height: 60px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .br-screenshot-area:hover {
        border-color: var(--accent, #0284c7);
        background: rgba(2,132,199,0.04);
      }
      .br-screenshot-area.has-image {
        border-style: solid;
        border-color: var(--accent, #0284c7);
        padding: 8px;
      }
      .br-screenshot-area img {
        max-width: 100%;
        max-height: 140px;
        border-radius: 8px;
        object-fit: contain;
      }
      .br-screenshot-hint {
        font-size: 11.5px;
        color: var(--tx-secondary, #64748b);
        font-weight: 600;
      }
      .br-screenshot-actions {
        display: flex;
        gap: 6px;
        margin-top: 4px;
      }
      .br-screenshot-actions button {
        font-size: 11px;
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.12));
        background: var(--surface-glass-subtle, #fff);
        color: var(--tx, #1a1a1a);
        cursor: pointer;
        font-weight: 600;
        transition: all 0.15s;
      }
      .br-screenshot-actions button:hover {
        border-color: var(--accent, #0284c7);
        color: var(--accent, #0284c7);
      }

      /* Submit button */
      .br-submit-btn {
        width: 100%;
        padding: 12px;
        border: none;
        border-radius: 12px;
        background: linear-gradient(135deg, var(--accent, #0284c7), #0369a1);
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 4px 14px rgba(2,132,199,0.35);
      }
      .br-submit-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 6px 20px rgba(2,132,199,0.45);
      }
      .br-submit-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .br-submit-btn svg { stroke: #fff; }

      /* ── Bug list ── */
      .br-bug-item {
        background: var(--surface-glass-subtle, rgba(255,255,255,0.7));
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.08));
        border-radius: 10px;
        padding: 12px 14px;
        cursor: pointer;
        transition: all 0.2s;
      }
      .br-bug-item:hover {
        border-color: var(--accent, #0284c7);
        background: var(--accent-bg, #e0f2fe);
      }
      .br-bug-title {
        font-size: 13px;
        font-weight: 700;
        color: var(--tx, #1a1a1a);
        margin-bottom: 4px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .br-bug-meta {
        font-size: 11px;
        color: var(--tx-secondary, #64748b);
        display: flex;
        gap: 10px;
        font-weight: 500;
      }
      .br-status-chip {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 99px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      .br-status-chip.open { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
      .br-status-chip.in_progress { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
      .br-status-chip.resolved { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
      .br-status-chip.closed { background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0; }

      .br-priority-chip {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 99px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .br-priority-chip.low { background: #f0fdf4; color: #16a34a; }
      .br-priority-chip.medium { background: #fffbeb; color: #d97706; }
      .br-priority-chip.high { background: #fff1f2; color: #e11d48; }
      .br-priority-chip.critical { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

      /* ── Detail view ── */
      .br-detail-section {
        margin-bottom: 12px;
      }
      .br-detail-label {
        font-size: 11px;
        font-weight: 700;
        color: var(--tx-secondary, #64748b);
        text-transform: uppercase;
        letter-spacing: 0.4px;
        margin-bottom: 4px;
      }
      .br-detail-value {
        font-size: 13px;
        color: var(--tx, #1a1a1a);
        line-height: 1.5;
        word-break: break-word;
      }
      .br-detail-screenshot img {
        max-width: 100%;
        border-radius: 10px;
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.08));
        cursor: pointer;
      }

      /* Share button */
      .br-share-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-radius: 8px;
        background: #25D366;
        border: none;
        color: #fff;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s;
      }
      .br-share-btn:hover {
        background: #128C7E;
        transform: translateY(-1px);
      }
      .br-share-btn svg { stroke: #fff; fill: #fff; }

      /* Back button */
      .br-back-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid var(--bd-glass, rgba(0,0,0,0.12));
        background: transparent;
        color: var(--tx-secondary, #64748b);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
        margin-bottom: 4px;
      }
      .br-back-btn:hover {
        border-color: var(--accent, #0284c7);
        color: var(--accent, #0284c7);
      }
      .br-back-btn svg { stroke: currentColor; }

      /* Empty state */
      .br-empty {
        text-align: center;
        padding: 30px 20px;
        color: var(--tx-secondary, #64748b);
      }
      .br-empty svg { stroke: var(--tx-secondary, #64748b); opacity: 0.4; margin-bottom: 10px; }
      .br-empty p { font-size: 13px; font-weight: 600; margin: 0; }

      /* Success message */
      .br-success {
        text-align: center;
        padding: 24px 16px;
      }
      .br-success-icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #f0fdf4;
        border: 2px solid #22c55e;
        display: grid;
        place-items: center;
        margin: 0 auto 12px;
      }
      .br-success-icon svg { stroke: #22c55e; }
      .br-success h4 {
        margin: 0 0 4px;
        font-size: 15px;
        font-weight: 700;
        color: var(--tx, #1a1a1a);
      }
      .br-success p {
        margin: 0;
        font-size: 12.5px;
        color: var(--tx-secondary, #64748b);
        font-weight: 500;
      }

      /* ── Screenshot editor overlay ── */
      #br-editor-overlay {
        position: fixed;
        inset: 0;
        z-index: 200000;
        background: #111;
        display: none;
        flex-direction: column;
      }
      #br-editor-overlay.active { display: flex; }
      .br-editor-toolbar {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 8px 16px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
        flex-shrink: 0;
      }
      .br-editor-toolbar .br-tool {
        padding: 7px 12px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: transparent;
        color: #94a3b8;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: all 0.15s;
      }
      .br-editor-toolbar .br-tool:hover { background: #334155; color: #e2e8f0; }
      .br-editor-toolbar .br-tool.active { background: #0284c7; color: #fff; border-color: #0ea5e9; }
      .br-editor-toolbar .br-sep { width: 1px; height: 24px; background: #334155; margin: 0 6px; }
      .br-editor-toolbar .br-tool-right { margin-left: auto; }
      .br-editor-toolbar .br-tool.br-done { background: #16a34a; color: #fff; }
      .br-editor-toolbar .br-tool.br-done:hover { background: #15803d; }
      .br-editor-toolbar .br-tool.br-cancel-tool { color: #f87171; }
      .br-editor-toolbar .br-tool.br-cancel-tool:hover { background: rgba(248,113,113,0.15); }
      .br-editor-toolbar .br-color-btn {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid #475569;
        cursor: pointer;
        padding: 0;
        transition: border-color 0.15s;
      }
      .br-editor-toolbar .br-color-btn.active { border-color: #fff; box-shadow: 0 0 0 2px #0284c7; }
      .br-editor-canvas-wrap {
        flex: 1;
        overflow: hidden;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #br-editor-canvas {
        max-width: 100%;
        max-height: 100%;
        cursor: crosshair;
      }
      .br-crop-selection {
        position: absolute;
        border: 2px dashed #0ea5e9;
        background: rgba(14,165,233,0.08);
        pointer-events: none;
        z-index: 1;
      }
      .br-crop-dim {
        position: absolute;
        background: rgba(0,0,0,0.5);
        pointer-events: none;
      }
      .br-editor-hint {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.75);
        backdrop-filter: blur(8px);
        color: #e2e8f0;
        font-size: 12px;
        font-weight: 600;
        padding: 8px 18px;
        border-radius: 8px;
        pointer-events: none;
      }

      /* Screenshot thumbnails grid */
      .br-screenshots-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .br-screenshot-thumb {
        position: relative;
        width: 80px;
        height: 60px;
        border-radius: 8px;
        overflow: hidden;
        border: 1.5px solid var(--bd-glass, rgba(0,0,0,0.12));
        cursor: pointer;
        transition: border-color 0.15s, transform 0.15s;
        flex-shrink: 0;
      }
      .br-screenshot-thumb:hover {
        border-color: var(--accent, #0284c7);
        transform: scale(1.05);
      }
      .br-screenshot-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .br-screenshot-thumb .br-thumb-remove {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: rgba(220,38,38,0.85);
        border: none;
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        display: grid;
        place-items: center;
        opacity: 0;
        transition: opacity 0.15s;
        line-height: 1;
      }
      .br-screenshot-thumb:hover .br-thumb-remove { opacity: 1; }
      .br-screenshot-add-btn {
        width: 80px;
        height: 60px;
        border-radius: 8px;
        border: 2px dashed var(--bd-glass, rgba(0,0,0,0.15));
        background: transparent;
        cursor: pointer;
        display: grid;
        place-items: center;
        color: var(--tx-secondary, #94a3b8);
        transition: border-color 0.15s, color 0.15s;
        flex-shrink: 0;
      }
      .br-screenshot-add-btn:hover {
        border-color: var(--accent, #0284c7);
        color: var(--accent, #0284c7);
      }

      /* Detail view screenshot thumbnails */
      .br-detail-thumbs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 6px;
      }
      .br-detail-thumb {
        width: 100px;
        height: 75px;
        border-radius: 8px;
        overflow: hidden;
        border: 1.5px solid var(--bd-glass, rgba(0,0,0,0.12));
        cursor: pointer;
        transition: border-color 0.15s, transform 0.15s;
      }
      .br-detail-thumb:hover {
        border-color: var(--accent, #0284c7);
        transform: scale(1.05);
      }
      .br-detail-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      /* Screenshot lightbox slider */
      .br-lightbox-overlay {
        position: fixed;
        inset: 0;
        z-index: 200001;
        background: rgba(0,0,0,0.9);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .br-lightbox-img {
        max-width: 90vw;
        max-height: 85vh;
        object-fit: contain;
        border-radius: 8px;
        box-shadow: 0 0 40px rgba(0,0,0,.5);
        user-select: none;
      }
      .br-lightbox-nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        background: rgba(255,255,255,0.15);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 50%;
        width: 44px;
        height: 44px;
        cursor: pointer;
        color: #fff;
        font-size: 20px;
        display: grid;
        place-items: center;
        transition: background 0.15s;
        z-index: 2;
      }
      .br-lightbox-nav:hover { background: rgba(255,255,255,0.3); }
      .br-lightbox-prev { left: 16px; }
      .br-lightbox-next { right: 16px; }
      .br-lightbox-close {
        position: absolute;
        top: 16px;
        right: 16px;
        background: rgba(255,255,255,0.15);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 8px;
        width: 36px;
        height: 36px;
        cursor: pointer;
        color: #fff;
        font-size: 18px;
        display: grid;
        place-items: center;
        z-index: 2;
      }
      .br-lightbox-close:hover { background: rgba(255,255,255,0.3); }
      .br-lightbox-counter {
        position: absolute;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.6);
        color: #fff;
        font-size: 13px;
        font-weight: 600;
        padding: 6px 16px;
        border-radius: 20px;
        z-index: 2;
      }
      .br-lightbox-thumbstrip {
        position: absolute;
        bottom: 56px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 6px;
        z-index: 2;
      }
      .br-lightbox-thumbstrip img {
        width: 48px;
        height: 36px;
        object-fit: cover;
        border-radius: 6px;
        border: 2px solid transparent;
        cursor: pointer;
        opacity: 0.5;
        transition: opacity 0.15s, border-color 0.15s;
      }
      .br-lightbox-thumbstrip img.active {
        border-color: #fff;
        opacity: 1;
      }
      .br-lightbox-thumbstrip img:hover { opacity: 0.85; }

      /* Responsive */
      @media (max-width: 480px) {
        #bugreporter-panel {
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 100vw !important;
          max-width: 100vw !important;
          max-height: 100vh !important;
          border-radius: 0 !important;
          border: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }


  function createHelpButton() {
    injectStyles();
    if (document.getElementById('bugreporter-fab')) return;

    const fab = document.createElement('button');
    fab.id = 'bugreporter-fab';
    fab.type = 'button';
    fab.title = 'Report a Bug';
    fab.setAttribute('aria-label', 'Report a Bug');
    fab.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 2l1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"></path>
        <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"></path>
        <path d="M12 20v-9M6.53 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M20.97 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"></path>
      </svg>
      <span class="br-fab-tooltip">Report a Bug</span>
    `;
    fab.addEventListener('click', openBugReporter);
    document.body.appendChild(fab);
  }


  function createPanel() {
    if (document.getElementById('bugreporter-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'bugreporter-panel';
    panel.innerHTML = `
      <div class="br-header">
        <div class="br-header-left">
          <div class="br-avatar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 2l1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"></path>
              <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"></path>
              <path d="M12 20v-9"></path>
            </svg>
          </div>
          <div class="br-title-wrap">
            <h3>Bug Reporter</h3>
            <div class="br-status-pill">
              <span class="br-status-dot"></span>
              <span>Report & Track Issues</span>
            </div>
          </div>
        </div>
        <div class="br-header-actions">
          <button class="br-tool-btn" id="br-close-btn" title="Close" type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
      </div>
      <div class="br-body" id="br-body"></div>
    `;
    document.body.appendChild(panel);

    document.getElementById('br-close-btn').addEventListener('click', closeBugReporter);

    panel.addEventListener('click', (e) => {
      const menuCard = e.target.closest('.br-menu-card');
      if (menuCard) {
        const action = menuCard.dataset.action;
        if (action === 'report') showFormView();
        else if (action === 'list') showListView();
      }

      const bugItem = e.target.closest('.br-bug-item');
      if (bugItem && bugItem.dataset.id) {
        showDetailView(Number(bugItem.dataset.id));
      }

      const backBtn = e.target.closest('.br-back-btn');
      if (backBtn) {
        const target = backBtn.dataset.to || 'menu';
        if (target === 'menu') showMenuView();
        else if (target === 'list') showListView();
      }
    });

    showMenuView();
  }


  function showMenuView() {
    currentView = 'menu';
    screenshotDataUrl = null;
    screenshotDataUrls = [];
    const body = document.getElementById('br-body');
    body.innerHTML = `
      <div style="margin-bottom:4px;">
        <div style="font-size:14px;font-weight:700;color:var(--tx,#1a1a1a);margin-bottom:2px;">How can we help?</div>
        <div style="font-size:12px;color:var(--tx-secondary,#64748b);font-weight:500;">Choose an option below to get started.</div>
      </div>

      <div class="br-menu-card" data-action="report">
        <div class="br-menu-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
        </div>
        <div class="br-menu-text">
          <h4>Report a Bug</h4>
          <p>Capture a screenshot and describe the issue</p>
        </div>
      </div>

      <div class="br-menu-card" data-action="list">
        <div class="br-menu-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
        </div>
        <div class="br-menu-text">
          <h4>View Reported Bugs</h4>
          <p>See all bugs reported by your team</p>
        </div>
      </div>
    `;
  }


  function getReporterNames() {
    try { return JSON.parse(localStorage.getItem('br_reporter_names') || '[]'); } catch { return []; }
  }
  function saveReporterName(name) {
    if (!name) return;
    const names = getReporterNames().filter(n => n.toLowerCase() !== name.toLowerCase());
    names.unshift(name);
    localStorage.setItem('br_reporter_names', JSON.stringify(names.slice(0, 20)));
  }

  function showFormView() {
    currentView = 'form';
    screenshotDataUrl = null;
    screenshotDataUrls = [];
    const lastReporter = localStorage.getItem('br_last_reporter') || '';
    const body = document.getElementById('br-body');
    body.innerHTML = `
      <button class="br-back-btn" data-to="menu" type="button">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
        Back
      </button>

      <div class="br-form-group" style="position:relative;">
        <label for="br-reporter">Your Name *</label>
        <input type="text" id="br-reporter" placeholder="e.g. Midhun" maxlength="150" autocomplete="off" value="${esc(lastReporter)}">
        <div class="br-suggestions" id="br-reporter-suggestions"></div>
      </div>

      <div class="br-form-group">
        <label for="br-title">Bug Title *</label>
        <input type="text" id="br-title" placeholder="e.g. Invoice total not calculating GST" maxlength="255" autocomplete="off">
      </div>

      <div class="br-form-row">
        <div class="br-form-group" style="flex:1;">
          <label for="br-category">Category</label>
          <select id="br-category">
            <option value="ui">UI / Layout</option>
            <option value="functionality">Functionality</option>
            <option value="data">Data / Calculation</option>
            <option value="performance">Performance</option>
            <option value="security">Security</option>
            <option value="integration">Integration</option>
            <option value="other" selected>Other</option>
          </select>
        </div>
        <div class="br-form-group" style="flex:1;">
          <label for="br-priority">Priority</label>
          <select id="br-priority">
            <option value="low">Low</option>
            <option value="medium" selected>Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div class="br-form-group">
        <label for="br-desc">Description</label>
        <textarea id="br-desc" placeholder="Brief summary of the issue..." rows="2"></textarea>
      </div>

      <div class="br-form-group">
        <label for="br-steps">Steps to Reproduce</label>
        <textarea id="br-steps" placeholder="1. Go to ...&#10;2. Click on ...&#10;3. See error" rows="3"></textarea>
      </div>

      <div class="br-form-row">
        <div class="br-form-group" style="flex:1;">
          <label for="br-expected">Expected</label>
          <textarea id="br-expected" placeholder="What should happen" rows="2"></textarea>
        </div>
        <div class="br-form-group" style="flex:1;">
          <label for="br-actual">Actual</label>
          <textarea id="br-actual" placeholder="What actually happens" rows="2"></textarea>
        </div>
      </div>

      <div class="br-form-group">
        <label>Screenshots <span style="font-weight:400;font-size:11px;color:var(--tx-secondary,#94a3b8);">(capture multiple)</span></label>
        <div class="br-screenshot-area" id="br-screenshot-area">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--tx-secondary,#94a3b8)">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <span class="br-screenshot-hint">Click to capture screenshot (screen share)</span>
        </div>
        <div class="br-screenshots-grid" id="br-screenshots-grid"></div>
      </div>

      <div class="br-form-group">
        <label>Attach Files <span style="font-weight:400;font-size:11px;color:var(--tx-secondary,#94a3b8);">(images, docs — max 5MB each)</span></label>
        <div class="br-attachments-area" id="br-attachments-area">
          <label class="br-attach-btn" id="br-attach-label" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:8px 14px;border-radius:8px;border:1.5px dashed var(--bd-glass,#cbd5e1);font-size:12px;font-weight:600;color:var(--tx-secondary,#64748b);transition:border-color 0.15s;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>
            Choose files
            <input type="file" id="br-attach-input" multiple accept="image/*,.pdf,.doc,.docx,.txt,.zip" style="display:none;">
          </label>
          <div id="br-attach-list" style="margin-top:6px;"></div>
        </div>
      </div>

      <button class="br-submit-btn" id="br-submit-btn" type="button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
        Submit Bug Report
      </button>
    `;

    const reporterInput = document.getElementById('br-reporter');
    const suggestionsEl = document.getElementById('br-reporter-suggestions');
    reporterInput.addEventListener('input', () => {
      const val = reporterInput.value.trim().toLowerCase();
      if (!val) { suggestionsEl.innerHTML = ''; return; }
      const matches = getReporterNames().filter(n => n.toLowerCase().includes(val) && n.toLowerCase() !== val);
      suggestionsEl.innerHTML = matches.slice(0, 5).map(n =>
        `<div class="br-suggestion-item">${esc(n)}</div>`
      ).join('');
    });
    reporterInput.addEventListener('focus', () => {
      const val = reporterInput.value.trim().toLowerCase();
      if (!val) {
        const all = getReporterNames().slice(0, 5);
        suggestionsEl.innerHTML = all.map(n => `<div class="br-suggestion-item">${esc(n)}</div>`).join('');
      }
    });
    suggestionsEl.addEventListener('click', (e) => {
      const item = e.target.closest('.br-suggestion-item');
      if (item) {
        reporterInput.value = item.textContent;
        suggestionsEl.innerHTML = '';
      }
    });
    document.addEventListener('click', (e) => {
      if (!reporterInput.contains(e.target) && !suggestionsEl.contains(e.target)) {
        suggestionsEl.innerHTML = '';
      }
    }, { once: false });

    document.getElementById('br-screenshot-area').addEventListener('click', startScreenshotCapture);

    attachedFiles = [];
    const attachInput = document.getElementById('br-attach-input');
    const attachList = document.getElementById('br-attach-list');
    attachInput.addEventListener('change', () => {
      for (const file of attachInput.files) {
        if (file.size > 5 * 1024 * 1024) { toast(`${file.name} exceeds 5MB limit.`, 'err'); continue; }
        if (attachedFiles.length >= 10) { toast('Maximum 10 attachments.', 'err'); break; }
        const reader = new FileReader();
        reader.onload = () => {
          attachedFiles.push({ name: file.name, type: file.type, data: reader.result });
          renderAttachList();
        };
        reader.readAsDataURL(file);
      }
      attachInput.value = '';
    });
    function renderAttachList() {
      attachList.innerHTML = attachedFiles.map((f, i) => `
        <div style="display:flex;align-items:center;gap:6px;padding:4px 0;font-size:12px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--tx-secondary,#64748b)" stroke-width="2"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(f.name)}">${esc(f.name)}</span>
          <button type="button" data-remove-attach="${i}" style="background:none;border:none;cursor:pointer;color:#ef4444;font-size:14px;padding:0 2px;" title="Remove">&times;</button>
        </div>
      `).join('');
    }
    attachList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-attach]');
      if (btn) { attachedFiles.splice(Number(btn.dataset.removeAttach), 1); renderAttachList(); }
    });

    document.getElementById('br-submit-btn').addEventListener('click', submitBugReport);
  }


  async function showListView() {
    currentView = 'list';
    const body = document.getElementById('br-body');
    body.innerHTML = `
      <button class="br-back-btn" data-to="menu" type="button">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
        Back
      </button>
      <div style="text-align:center;padding:20px;color:var(--tx-secondary,#64748b);font-size:12px;font-weight:600;">Loading bugs...</div>
    `;

    try {
      const res = await api('bug-reports/');
      bugsList = res.results || [];

      if (!bugsList.length) {
        body.innerHTML = `
          <button class="br-back-btn" data-to="menu" type="button">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
            Back
          </button>
          <div class="br-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            <p>No bugs reported yet. Great job!</p>
          </div>
        `;
        return;
      }

      let listHtml = `
        <button class="br-back-btn" data-to="menu" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back
        </button>
        <div style="font-size:12px;font-weight:700;color:var(--tx-secondary,#64748b);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:2px;">
          ${bugsList.length} Bug${bugsList.length > 1 ? 's' : ''} Reported
        </div>
      `;

      for (const bug of bugsList) {
        const dateStr = new Date(bug.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        listHtml += `
          <div class="br-bug-item" data-id="${bug.id}">
            <div class="br-bug-title">
              <span style="color:var(--accent,#2563eb);font-size:11px;font-weight:700;margin-right:4px;">${esc(bug.bug_number || '')}</span>
              <span>${esc(bug.title)}</span>
              <span class="br-status-chip ${bug.status}">${bug.status.replace('_', ' ')}</span>
            </div>
            <div class="br-bug-meta">
              <span>${esc(bug.reporter_name || bug.reported_by)}</span>
              <span>${dateStr}</span>
              <span class="br-priority-chip ${bug.priority}">${bug.priority}</span>
            </div>
          </div>
        `;
      }

      body.innerHTML = listHtml;
    } catch (e) {
      body.innerHTML = `
        <button class="br-back-btn" data-to="menu" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back
        </button>
        <div class="br-empty">
          <p style="color:#dc2626;">Failed to load bugs: ${esc(e.message || 'Unknown error')}</p>
        </div>
      `;
    }
  }


  async function showDetailView(bugId) {
    currentView = 'detail';
    const body = document.getElementById('br-body');
    body.innerHTML = `
      <button class="br-back-btn" data-to="list" type="button">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
        Back to list
      </button>
      <div style="text-align:center;padding:20px;color:var(--tx-secondary,#64748b);font-size:12px;font-weight:600;">Loading...</div>
    `;

    try {
      const bug = await api('bug-reports/' + bugId + '/');
      selectedBug = bug;
      const dateStr = new Date(bug.created_at).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      let html = `
        <button class="br-back-btn" data-to="list" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back to list
        </button>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span class="br-status-chip ${bug.status}" style="font-size:11px;">${bug.status.replace('_', ' ')}</span>
          <span class="br-priority-chip ${bug.priority}" style="font-size:11px;">${bug.priority} priority</span>
        </div>

        <div class="br-detail-section">
          <div class="br-detail-label">Title</div>
          <div class="br-detail-value" style="font-weight:700;font-size:14px;">${bug.bug_number ? `<span style="color:var(--accent,#2563eb);margin-right:6px;">${esc(bug.bug_number)}</span>` : ''}${esc(bug.title)}</div>
        </div>
      `;

      if (bug.description) {
        html += `
          <div class="br-detail-section">
            <div class="br-detail-label">Description</div>
            <div class="br-detail-value">${esc(bug.description)}</div>
          </div>
        `;
      }

      html += `
        <div class="br-detail-section">
          <div class="br-detail-label">Reported By</div>
          <div class="br-detail-value">${esc(bug.reported_by)} · ${dateStr}</div>
        </div>
      `;

      if (bug.page_url) {
        html += `
          <div class="br-detail-section">
            <div class="br-detail-label">Page URL</div>
            <div class="br-detail-value" style="font-size:11.5px;word-break:break-all;">${esc(bug.page_url)}</div>
          </div>
        `;
      }

      const ssImages = bug.screenshots && bug.screenshots.length ? bug.screenshots : (bug.screenshot ? [bug.screenshot] : []);
      if (ssImages.length) {
        html += `
          <div class="br-detail-section">
            <div class="br-detail-label">Screenshot${ssImages.length > 1 ? 's' : ''} (${ssImages.length})</div>
            <div class="br-detail-thumbs" id="br-panel-thumbs">
              ${ssImages.map((src, i) => `<div class="br-detail-thumb" data-ss-view="${i}"><img src="${src}" alt="Screenshot ${i + 1}"></div>`).join('')}
            </div>
          </div>
        `;
      }

      html += `
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button class="br-share-btn" id="br-share-whatsapp" type="button" title="Share via WhatsApp">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff" stroke="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Share via WhatsApp
          </button>
        </div>
      `;

      body.innerHTML = html;

      document.getElementById('br-share-whatsapp').addEventListener('click', () => shareViaWhatsApp(bug));

      const panelThumbs = document.getElementById('br-panel-thumbs');
      if (panelThumbs) {
        panelThumbs.querySelectorAll('[data-ss-view]').forEach(thumb => {
          thumb.addEventListener('click', () => {
            openScreenshotSlider(ssImages, Number(thumb.dataset.ssView));
          });
        });
      }
    } catch (e) {
      body.innerHTML = `
        <button class="br-back-btn" data-to="list" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back to list
        </button>
        <div class="br-empty">
          <p style="color:#dc2626;">Failed to load bug details.</p>
        </div>
      `;
    }
  }


  function shareViaWhatsApp(bug) {
    const lines = [
      `*Bug Report: ${bug.title}*`,
      bug.bug_number ? `*ID:* ${bug.bug_number}` : '',
      `*Status:* ${bug.status}`,
      `*Priority:* ${bug.priority}`,
      `*Reported by:* ${bug.reported_by || bug.reporter_name || '—'}`,
      `*Date:* ${new Date(bug.created_at).toLocaleDateString('en-IN')}`,
    ].filter(Boolean);
    if (bug.description) {
      lines.push('', `*Description:*`, bug.description);
    }
    if (bug.page_url) {
      lines.push('', `*Page:* ${bug.page_url}`);
    }
    const ssCount = (bug.screenshots && bug.screenshots.length) || (bug.has_screenshot ? 1 : 0);
    if (ssCount) {
      lines.push('', `_${ssCount} screenshot${ssCount > 1 ? 's' : ''} attached to bug report_`);
    }
    const text = lines.join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }


  async function submitBugReport() {
    const reporterName = (document.getElementById('br-reporter').value || '').trim();
    const title = (document.getElementById('br-title').value || '').trim();
    const desc = (document.getElementById('br-desc').value || '').trim();
    const priority = document.getElementById('br-priority').value;
    const btn = document.getElementById('br-submit-btn');

    if (!reporterName) {
      toast('Please enter your name.', 'err');
      document.getElementById('br-reporter').focus();
      return;
    }
    if (!title) {
      toast('Please enter a bug title.', 'err');
      document.getElementById('br-title').focus();
      return;
    }

    btn.disabled = true;
    btn.innerHTML = `<span>Submitting...</span>`;

    try {
      saveReporterName(reporterName);
      localStorage.setItem('br_last_reporter', reporterName);

      await api('bug-reports/', {
        method: 'POST',
        body: {
          reporter_name: reporterName,
          title: title,
          description: desc,
          category: document.getElementById('br-category').value,
          priority: priority,
          steps_to_reproduce: (document.getElementById('br-steps').value || '').trim(),
          expected_behavior: (document.getElementById('br-expected').value || '').trim(),
          actual_behavior: (document.getElementById('br-actual').value || '').trim(),
          screenshot: screenshotDataUrls.length ? screenshotDataUrls[0] : '',
          screenshots: screenshotDataUrls,
          attachments: attachedFiles.map(f => ({ name: f.name, type: f.type, data: f.data })),
          page_url: location.hash || location.href,
          browser_info: navigator.userAgent.substring(0, 500),
        }
      });

      const body = document.getElementById('br-body');
      body.innerHTML = `
        <div class="br-success">
          <div class="br-success-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h4>Bug Reported Successfully!</h4>
          <p>Thank you for helping us improve. Our team will look into this.</p>
        </div>
        <button class="br-menu-card" data-action="report" style="margin-top:8px;">
          <div class="br-menu-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
          </div>
          <div class="br-menu-text">
            <h4>Report Another Bug</h4>
            <p>Found something else? Let us know</p>
          </div>
        </button>
        <button class="br-menu-card" data-action="list" style="margin-top:0;">
          <div class="br-menu-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
          </div>
          <div class="br-menu-text">
            <h4>View All Bugs</h4>
            <p>See the status of reported issues</p>
          </div>
        </button>
      `;

      toast('Bug report submitted!', 'ok');
    } catch (e) {
      btn.disabled = false;
      btn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        Submit Bug Report
      `;
      toast('Failed to submit: ' + (e.message || 'Unknown error'), 'err');
    }
  }


  /* ── Screenshot capture via getDisplayMedia (like Awesome Screenshot) ── */
  async function startScreenshotCapture() {
    const panel = document.getElementById('bugreporter-panel');
    const fab = document.getElementById('bugreporter-fab');
    const convobot = document.getElementById('convobot-launcher');
    if (panel) panel.style.display = 'none';
    if (fab) fab.style.display = 'none';
    if (convobot) convobot.style.display = 'none';

    let baseCanvas;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: 'screen', displaySurface: 'browser' },
        preferCurrentTab: true
      });
      const track = stream.getVideoTracks()[0];
      await new Promise(r => setTimeout(r, 300));
      const imageCapture = new ImageCapture(track);
      const bitmap = await imageCapture.grabFrame();
      track.stop();
      baseCanvas = document.createElement('canvas');
      baseCanvas.width = bitmap.width;
      baseCanvas.height = bitmap.height;
      baseCanvas.getContext('2d').drawImage(bitmap, 0, 0);
      bitmap.close();
    } catch (err) {
      if (panel) panel.style.display = '';
      if (fab) fab.style.display = '';
      if (convobot) convobot.style.display = '';
      if (err.name === 'NotAllowedError') {
        toast('Screenshot cancelled — permission was denied.', 'err');
      } else {
        toast('Screenshot capture failed: ' + err.message, 'err');
      }
      return;
    }

    openScreenshotEditor(baseCanvas, panel, fab, convobot);
  }

  function openScreenshotEditor(baseCanvas, panel, fab, convobot) {
    let overlay = document.getElementById('br-editor-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'br-editor-overlay';
      document.body.appendChild(overlay);
    }

    const tools = ['crop', 'draw', 'highlight', 'arrow', 'text'];
    const colors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#fff'];
    let activeTool = 'crop';
    let activeColor = '#ef4444';
    let lineWidth = 3;

    const history = [];
    let drawCanvas, drawCtx;
    let isDrawing = false;
    let startX = 0, startY = 0, lastX = 0, lastY = 0;
    let cropRect = null;
    let arrowStart = null;
    let textMode = false;

    overlay.innerHTML = `
      <div class="br-editor-toolbar">
        <button class="br-tool active" data-tool="crop" title="Crop area">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>
          Crop
        </button>
        <button class="br-tool" data-tool="draw" title="Freehand draw">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
          Draw
        </button>
        <button class="br-tool" data-tool="highlight" title="Highlight area">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
          Highlight
        </button>
        <button class="br-tool" data-tool="arrow" title="Draw arrow">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          Arrow
        </button>
        <button class="br-tool" data-tool="text" title="Add text">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
          Text
        </button>
        <div class="br-sep"></div>
        ${colors.map(c => `<button class="br-color-btn${c === activeColor ? ' active' : ''}" data-color="${c}" style="background:${c};" title="${c}"></button>`).join('')}
        <div class="br-sep"></div>
        <button class="br-tool" id="br-undo-btn" title="Undo last action">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          Undo
        </button>
        <button class="br-tool br-tool-right br-done" id="br-done-btn">Done</button>
        <button class="br-tool br-cancel-tool" id="br-cancel-editor">Cancel</button>
      </div>
      <div class="br-editor-canvas-wrap" id="br-canvas-wrap">
        <canvas id="br-editor-canvas"></canvas>
        <div class="br-editor-hint" id="br-editor-hint">Drag to crop an area, or use tools to annotate</div>
      </div>
    `;

    overlay.classList.add('active');

    const editorCanvas = document.getElementById('br-editor-canvas');
    const editorCtx = editorCanvas.getContext('2d');
    const canvasWrap = document.getElementById('br-canvas-wrap');
    const hint = document.getElementById('br-editor-hint');

    editorCanvas.width = baseCanvas.width;
    editorCanvas.height = baseCanvas.height;
    editorCtx.drawImage(baseCanvas, 0, 0);

    history.push(editorCtx.getImageData(0, 0, editorCanvas.width, editorCanvas.height));

    function getCanvasPos(e) {
      const rect = editorCanvas.getBoundingClientRect();
      const scaleX = editorCanvas.width / rect.width;
      const scaleY = editorCanvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    function saveState() {
      history.push(editorCtx.getImageData(0, 0, editorCanvas.width, editorCanvas.height));
      if (history.length > 30) history.shift();
    }

    function undo() {
      if (history.length > 1) {
        history.pop();
        editorCtx.putImageData(history[history.length - 1], 0, 0);
      }
    }

    function drawArrowhead(ctx, fromX, fromY, toX, toY, size) {
      const angle = Math.atan2(toY - fromY, toX - fromX);
      ctx.beginPath();
      ctx.moveTo(toX, toY);
      ctx.lineTo(toX - size * Math.cos(angle - Math.PI / 6), toY - size * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(toX - size * Math.cos(angle + Math.PI / 6), toY - size * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    }

    let cropDims = [];
    function showCropOverlay(x, y, w, h) {
      cropDims.forEach(el => el.remove());
      cropDims = [];
      const sel = canvasWrap.querySelector('.br-crop-selection');
      if (sel) sel.remove();

      const rect = editorCanvas.getBoundingClientRect();
      const sx = rect.width / editorCanvas.width;
      const sy = rect.height / editorCanvas.height;
      const cx = rect.left - canvasWrap.getBoundingClientRect().left + x * sx;
      const cy = rect.top - canvasWrap.getBoundingClientRect().top + y * sy;
      const cw = w * sx;
      const ch = h * sy;

      const selEl = document.createElement('div');
      selEl.className = 'br-crop-selection';
      selEl.style.cssText = `left:${cx}px;top:${cy}px;width:${cw}px;height:${ch}px;`;
      canvasWrap.appendChild(selEl);
    }

    function clearCropOverlay() {
      cropDims.forEach(el => el.remove());
      cropDims = [];
      const sel = canvasWrap.querySelector('.br-crop-selection');
      if (sel) sel.remove();
    }

    function onMouseDown(e) {
      if (e.target.closest('.br-editor-toolbar')) return;
      const pos = getCanvasPos(e);
      isDrawing = true;
      startX = pos.x;
      startY = pos.y;
      lastX = pos.x;
      lastY = pos.y;

      if (activeTool === 'draw') {
        editorCtx.beginPath();
        editorCtx.moveTo(pos.x, pos.y);
        editorCtx.strokeStyle = activeColor;
        editorCtx.lineWidth = lineWidth * (window.devicePixelRatio || 1);
        editorCtx.lineCap = 'round';
        editorCtx.lineJoin = 'round';
      }
      if (activeTool === 'text') {
        isDrawing = false;
        const label = prompt('Enter annotation text:');
        if (label && label.trim()) {
          const fontSize = 18 * (window.devicePixelRatio || 1);
          editorCtx.font = `bold ${fontSize}px Inter, sans-serif`;
          editorCtx.fillStyle = activeColor;
          editorCtx.shadowColor = 'rgba(0,0,0,0.5)';
          editorCtx.shadowBlur = 4;
          editorCtx.fillText(label.trim(), pos.x, pos.y);
          editorCtx.shadowBlur = 0;
          saveState();
        }
      }
    }

    function onMouseMove(e) {
      if (!isDrawing) return;
      const pos = getCanvasPos(e);

      if (activeTool === 'draw') {
        editorCtx.lineTo(pos.x, pos.y);
        editorCtx.stroke();
        lastX = pos.x;
        lastY = pos.y;
      } else if (activeTool === 'crop') {
        const x = Math.min(startX, pos.x), y = Math.min(startY, pos.y);
        const w = Math.abs(pos.x - startX), h = Math.abs(pos.y - startY);
        cropRect = { x, y, w, h };
        showCropOverlay(x, y, w, h);
      } else if (activeTool === 'highlight' || activeTool === 'arrow') {
        lastX = pos.x;
        lastY = pos.y;
        editorCtx.putImageData(history[history.length - 1], 0, 0);
        if (activeTool === 'highlight') {
          editorCtx.fillStyle = activeColor + '40';
          editorCtx.strokeStyle = activeColor;
          editorCtx.lineWidth = 2 * (window.devicePixelRatio || 1);
          const x = Math.min(startX, pos.x), y = Math.min(startY, pos.y);
          const w = Math.abs(pos.x - startX), h = Math.abs(pos.y - startY);
          editorCtx.fillRect(x, y, w, h);
          editorCtx.strokeRect(x, y, w, h);
        } else {
          editorCtx.strokeStyle = activeColor;
          editorCtx.lineWidth = 3 * (window.devicePixelRatio || 1);
          editorCtx.fillStyle = activeColor;
          editorCtx.beginPath();
          editorCtx.moveTo(startX, startY);
          editorCtx.lineTo(pos.x, pos.y);
          editorCtx.stroke();
          drawArrowhead(editorCtx, startX, startY, pos.x, pos.y, 14 * (window.devicePixelRatio || 1));
        }
      }
    }

    function onMouseUp() {
      if (!isDrawing) return;
      isDrawing = false;
      if (activeTool === 'draw' || activeTool === 'highlight' || activeTool === 'arrow') {
        saveState();
      }
    }

    editorCanvas.addEventListener('mousedown', onMouseDown);
    editorCanvas.addEventListener('mousemove', onMouseMove);
    editorCanvas.addEventListener('mouseup', onMouseUp);

    overlay.querySelector('.br-editor-toolbar').addEventListener('click', (e) => {
      const toolBtn = e.target.closest('[data-tool]');
      if (toolBtn) {
        activeTool = toolBtn.dataset.tool;
        overlay.querySelectorAll('[data-tool]').forEach(b => b.classList.remove('active'));
        toolBtn.classList.add('active');
        editorCanvas.style.cursor = activeTool === 'text' ? 'text' : 'crosshair';
        clearCropOverlay();
        cropRect = null;
        const hints = {
          crop: 'Drag to crop an area',
          draw: 'Freehand draw on the screenshot',
          highlight: 'Drag to highlight an area',
          arrow: 'Drag to draw an arrow',
          text: 'Click to place text'
        };
        hint.textContent = hints[activeTool] || '';
      }

      const colorBtn = e.target.closest('[data-color]');
      if (colorBtn) {
        activeColor = colorBtn.dataset.color;
        overlay.querySelectorAll('.br-color-btn').forEach(b => b.classList.remove('active'));
        colorBtn.classList.add('active');
      }
    });

    document.getElementById('br-undo-btn').addEventListener('click', undo);

    document.getElementById('br-done-btn').addEventListener('click', () => {
      let finalCanvas;
      if (cropRect && cropRect.w > 20 && cropRect.h > 20) {
        finalCanvas = document.createElement('canvas');
        finalCanvas.width = cropRect.w;
        finalCanvas.height = cropRect.h;
        finalCanvas.getContext('2d').drawImage(editorCanvas, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, cropRect.w, cropRect.h);
      } else {
        finalCanvas = editorCanvas;
      }
      let quality = 0.65;
      let dataUrl = finalCanvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 5 * 1024 * 1024 && quality > 0.2) {
        quality -= 0.1;
        dataUrl = finalCanvas.toDataURL('image/jpeg', quality);
      }
      if (dataUrl.length > 8 * 1024 * 1024) {
        const small = document.createElement('canvas');
        small.width = finalCanvas.width / 2;
        small.height = finalCanvas.height / 2;
        small.getContext('2d').drawImage(finalCanvas, 0, 0, small.width, small.height);
        dataUrl = small.toDataURL('image/jpeg', 0.6);
      }
      screenshotDataUrl = dataUrl;
      closeEditor();
      onScreenshotCaptured();
    });

    document.getElementById('br-cancel-editor').addEventListener('click', () => {
      closeEditor();
    });

    function closeEditor() {
      overlay.classList.remove('active');
      clearCropOverlay();
      editorCanvas.removeEventListener('mousedown', onMouseDown);
      editorCanvas.removeEventListener('mousemove', onMouseMove);
      editorCanvas.removeEventListener('mouseup', onMouseUp);
      if (panel) panel.style.display = '';
      if (fab) fab.style.display = '';
      if (convobot) convobot.style.display = '';
    }
  }

  function onScreenshotCaptured() {
    if (!screenshotDataUrl) return;
    screenshotDataUrls.push(screenshotDataUrl);
    screenshotDataUrl = null;
    renderScreenshotThumbnails();
  }

  function renderScreenshotThumbnails() {
    const grid = document.getElementById('br-screenshots-grid');
    const area = document.getElementById('br-screenshot-area');
    if (!grid) return;

    if (screenshotDataUrls.length > 0 && area) {
      area.classList.remove('has-image');
      area.style.display = 'none';
    } else if (area) {
      area.style.display = '';
    }

    let html = screenshotDataUrls.map((url, i) =>
      `<div class="br-screenshot-thumb" data-ss-idx="${i}" title="Screenshot ${i + 1}">
        <img src="${url}" alt="Screenshot ${i + 1}">
        <button type="button" class="br-thumb-remove" data-ss-remove="${i}" title="Remove">&times;</button>
      </div>`
    ).join('');

    if (screenshotDataUrls.length > 0 && screenshotDataUrls.length < 20) {
      html += `<button type="button" class="br-screenshot-add-btn" id="br-add-screenshot" title="Capture another screenshot">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
      </button>`;
    }

    grid.innerHTML = html;

    grid.querySelectorAll('[data-ss-remove]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.ssRemove);
        screenshotDataUrls.splice(idx, 1);
        renderScreenshotThumbnails();
      });
    });

    grid.querySelectorAll('.br-screenshot-thumb').forEach(thumb => {
      thumb.addEventListener('click', (e) => {
        if (e.target.closest('.br-thumb-remove')) return;
        const idx = Number(thumb.dataset.ssIdx);
        openScreenshotSlider(screenshotDataUrls, idx);
      });
    });

    const addBtn = document.getElementById('br-add-screenshot');
    if (addBtn) addBtn.addEventListener('click', startScreenshotCapture);
  }

  function openScreenshotSlider(images, startIdx) {
    let idx = startIdx || 0;
    const overlay = document.createElement('div');
    overlay.className = 'br-lightbox-overlay';

    function render() {
      const hasMultiple = images.length > 1;
      overlay.innerHTML = `
        <button type="button" class="br-lightbox-close" title="Close">&times;</button>
        ${hasMultiple ? `<button type="button" class="br-lightbox-nav br-lightbox-prev">&#8249;</button>` : ''}
        <img class="br-lightbox-img" src="${images[idx]}" alt="Screenshot ${idx + 1}">
        ${hasMultiple ? `<button type="button" class="br-lightbox-nav br-lightbox-next">&#8250;</button>` : ''}
        ${hasMultiple ? `<div class="br-lightbox-thumbstrip">${images.map((src, i) =>
          `<img src="${src}" class="${i === idx ? 'active' : ''}" data-lb-idx="${i}" alt="Thumb ${i + 1}">`
        ).join('')}</div>` : ''}
        ${hasMultiple ? `<div class="br-lightbox-counter">${idx + 1} / ${images.length}</div>` : ''}
      `;
    }

    render();
    document.body.appendChild(overlay);

    function go(newIdx) {
      idx = (newIdx + images.length) % images.length;
      render();
      bindEvents();
    }

    function close() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') go(idx - 1);
      if (e.key === 'ArrowRight') go(idx + 1);
    }

    function bindEvents() {
      overlay.querySelector('.br-lightbox-close').addEventListener('click', close);
      const prevBtn = overlay.querySelector('.br-lightbox-prev');
      const nextBtn = overlay.querySelector('.br-lightbox-next');
      if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); go(idx - 1); });
      if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); go(idx + 1); });
      overlay.querySelectorAll('[data-lb-idx]').forEach(t => {
        t.addEventListener('click', (e) => { e.stopPropagation(); go(Number(t.dataset.lbIdx)); });
      });
      overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    }

    bindEvents();
    document.addEventListener('keydown', onKey);
  }


  function openBugReporter() {
    createPanel();
    const panel = document.getElementById('bugreporter-panel');
    if (!panel) return;
    isOpen = true;
    showMenuView();
    requestAnimationFrame(() => panel.classList.add('open'));
  }

  function closeBugReporter() {
    const panel = document.getElementById('bugreporter-panel');
    if (panel) panel.classList.remove('open');
    isOpen = false;
  }


  window.openBugReporter = openBugReporter;
  window.closeBugReporter = closeBugReporter;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createHelpButton);
  } else {
    createHelpButton();
  }
})();

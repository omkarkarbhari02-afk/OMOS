/* ==========================================================================
   OM PICTURES — DOCUMENT STUDIO
   1. Invoice Generator (with Dynamic Outstanding-Balance UPI QR + A4 Print/PDF)
   2. Quotation Generator (with Milestone Payment Structure & Convert-to-Invoice)
   3. Rate Card Generator (Website Building & Video Editing Packages)
   4. Saved Documents Archive & Receipt Generator
   ========================================================================== */
window.OMDocuments = (() => {
  'use strict';

  let docTab = 'invoice'; // 'invoice' | 'quotation' | 'ratecard' | 'saved'
  let currentInvoice = null;
  let currentQuotation = null;

  const WEB_PRESETS = [
    { desc: 'Custom Business Website (Responsive + SEO + Deployment)', qty: 1, ratePaise: 999900 },
    { desc: '3D Interactive Gym Website + Owner Management Panel', qty: 1, ratePaise: 1499900 },
    { desc: 'High-Converting Landing Page', qty: 1, ratePaise: 599900 },
    { desc: 'Website Redesign & Speed Optimization', qty: 1, ratePaise: 799900 },
    { desc: 'Monthly Website Care & Maintenance', qty: 1, ratePaise: 199900 }
  ];

  const VIDEO_PRESETS = [
    { desc: 'High-Retention Instagram Reels Pack (4 Reels)', qty: 1, ratePaise: 399900 },
    { desc: 'Cinematic Promotional Brand Film / Ad', qty: 1, ratePaise: 699900 },
    { desc: 'Corporate / Explainer Video Production Edit', qty: 1, ratePaise: 899900 },
    { desc: 'Custom SaaS / Motion UI Promo Edit', qty: 1, ratePaise: 499900 }
  ];

  function createBlankInvoice() {
    const s = OMDB.getState();
    const today = OMUtils.todayISO();
    const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    return {
      id: OMUtils.uid('inv'),
      invoiceNumber: `${s.settings.invoicePrefix}${s.settings.nextInvoiceSeq}`,
      issueDate: today,
      dueDate: due,
      clientId: '',
      projectId: '',
      clientName: '',
      businessName: '',
      phone: '',
      whatsapp: '',
      email: '',
      serviceDescription: 'Website Development & Digital Production',
      scopeOfWork: 'Custom responsive design, development, QA testing, and production deployment.',
      deliveryTimeline: '7 Working Days',
      items: [{ desc: 'Custom Business Website Development', qty: 1, ratePaise: 799900 }],
      discountPaise: 0,
      taxPercent: 0,
      advancePaidPaise: 0,
      paymentInstructions: `Pay via UPI to ${s.settings.upiId} or scan the dynamic balance QR code.`,
      terms: '1. Advance payment initiates production.\n2. Remaining balance due upon final review before source/domain handover.\n3. Includes 2 rounds of structured revisions.',
      status: 'issued',
      createdAt: new Date().toISOString()
    };
  }

  function createBlankQuotation() {
    const s = OMDB.getState();
    const today = OMUtils.todayISO();
    const valid = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    return {
      id: OMUtils.uid('qtn'),
      quotationNumber: `${s.settings.quotePrefix}${s.settings.nextQuoteSeq}`,
      date: today,
      validUntil: valid,
      clientId: '',
      clientName: '',
      businessName: '',
      phone: '',
      whatsapp: '',
      email: '',
      service: 'Custom Website / Promotional Video Package',
      scope: 'End-to-end creative direction, UI/UX design, engineering, and optimization.',
      deliverables: 'Production-ready build, mobile optimization, WhatsApp lead integration, launch support.',
      items: [{ desc: '3D Interactive Gym Website + Owner Panel', qty: 1, ratePaise: 1499900 }],
      discountPaise: 0,
      taxPercent: 0,
      milestones: '50% Advance on Kickoff • 50% Balance on Final Delivery Approval',
      terms: 'Quotation valid for 14 days. Additional out-of-scope features billed separately.',
      status: 'sent',
      createdAt: new Date().toISOString()
    };
  }

  function render(container) {
    const s = OMDB.getState();
    if (!currentInvoice) currentInvoice = createBlankInvoice();
    if (!currentQuotation) currentQuotation = createBlankQuotation();

    container.innerHTML = `
      <div class="page-header no-print">
        <div>
          <h1 class="page-title">Document Studio</h1>
          <p class="page-subtitle">A4 Invoices with Dynamic Balance-Due UPI QR, Quotations & OM PICTURES Rate Card</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button type="button" class="btn btn-gold btn-sm" id="btn-print-doc">🖨 Print / Save A4 PDF</button>
        </div>
      </div>

      <div class="tabs-bar no-print">
        <button type="button" class="tab-btn ${docTab === 'invoice' ? 'active' : ''}" data-dtab="invoice">Invoice Generator (Dynamic QR)</button>
        <button type="button" class="tab-btn ${docTab === 'quotation' ? 'active' : ''}" data-dtab="quotation">Quotation Generator</button>
        <button type="button" class="tab-btn ${docTab === 'ratecard' ? 'active' : ''}" data-dtab="ratecard">OM PICTURES Rate Card</button>
        <button type="button" class="tab-btn ${docTab === 'saved' ? 'active' : ''}" data-dtab="saved">Saved Documents (${s.invoices.length + s.quotations.length})</button>
      </div>

      <div id="doc-studio-workspace"></div>
    `;

    container.querySelectorAll('[data-dtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        docTab = btn.dataset.dtab;
        render(container);
      });
    });

    container.querySelector('#btn-print-doc').addEventListener('click', () => {
      window.print();
    });

    const ws = container.querySelector('#doc-studio-workspace');
    if (docTab === 'invoice') renderInvoiceStudio(ws);
    else if (docTab === 'quotation') renderQuotationStudio(ws);
    else if (docTab === 'ratecard') renderRateCardStudio(ws);
    else renderSavedDocs(ws);
  }

  /* ========================================================================
     1. INVOICE GENERATOR + LIVE A4 PREVIEW WITH DYNAMIC BALANCE-DUE QR
     ======================================================================== */
  function renderInvoiceStudio(ws) {
    const s = OMDB.getState();
    const inv = currentInvoice;

    ws.innerHTML = `
      <div class="doc-studio-split">
        <!-- LEFT: INVOICE EDITOR -->
        <div class="card doc-editor-pane no-print">
          <div class="flex-between mb-2 flex-wrap">
            <h3 style="margin:0;">Invoice Editor</h3>
            <div class="flex gap-1">
              <button type="button" class="btn btn-outline btn-sm" id="inv-new-btn">+ Blank</button>
              <button type="button" class="btn btn-dark btn-sm" id="inv-save-draft-btn">Save Draft</button>
              <button type="button" class="btn btn-gold btn-sm" id="inv-save-issue-btn">Save & Issue</button>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Autofill from Saved Client</label>
              <select id="inv-client-select" class="input">
                <option value="">— Select Client —</option>
                ${s.clients.map((c) => `<option value="${c.id}" ${inv.clientId === c.id ? 'selected' : ''}>${OMUtils.escapeHTML(c.name)} (${OMUtils.escapeHTML(c.businessName || 'Direct')})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Link to Project (Optional)</label>
              <select id="inv-project-select" class="input">
                <option value="">— Select Project —</option>
                ${s.projects.map((p) => `<option value="${p.id}" ${inv.projectId === p.id ? 'selected' : ''}>${OMUtils.escapeHTML(p.title)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Invoice Number</label>
              <input type="text" id="inv-num" class="input" value="${OMUtils.escapeHTML(inv.invoiceNumber)}" />
            </div>
            <div class="form-group">
              <label>Issue Date / Due Date</label>
              <div class="flex gap-1">
                <input type="date" id="inv-issue-date" class="input" value="${inv.issueDate}" />
                <input type="date" id="inv-due-date" class="input" value="${inv.dueDate}" />
              </div>
            </div>
            <div class="form-group">
              <label>Client Name</label>
              <input type="text" id="inv-client-name" class="input" value="${OMUtils.escapeHTML(inv.clientName)}" placeholder="Client Full Name" />
            </div>
            <div class="form-group">
              <label>Business / Brand Name</label>
              <input type="text" id="inv-biz-name" class="input" value="${OMUtils.escapeHTML(inv.businessName)}" placeholder="e.g. Sarkars Gym" />
            </div>
            <div class="form-group">
              <label>Phone / WhatsApp</label>
              <input type="tel" id="inv-wa" class="input" value="${OMUtils.escapeHTML(inv.whatsapp || inv.phone)}" placeholder="10-digit WhatsApp" />
            </div>
            <div class="form-group">
              <label>Client Email</label>
              <input type="email" id="inv-email" class="input" value="${OMUtils.escapeHTML(inv.email)}" placeholder="client@email.com" />
            </div>
            <div class="form-group">
              <label>Service Summary</label>
              <input type="text" id="inv-service-desc" class="input" value="${OMUtils.escapeHTML(inv.serviceDescription)}" />
            </div>
            <div class="form-group">
              <label>Delivery Timeline</label>
              <input type="text" id="inv-timeline" class="input" value="${OMUtils.escapeHTML(inv.deliveryTimeline)}" />
            </div>
            <div class="form-group full">
              <label>Scope of Work</label>
              <textarea id="inv-scope" rows="2" class="input">${OMUtils.escapeHTML(inv.scopeOfWork)}</textarea>
            </div>
          </div>

          <!-- Presets & Line Items -->
          <div class="mt-3">
            <div class="flex-between flex-wrap mb-1">
              <label style="margin:0;">Line Items</label>
              <div class="flex gap-1 flex-wrap">
                <select id="inv-preset-select" class="input" style="width:auto;padding:0.3rem 0.5rem;font-size:0.78rem;">
                  <option value="">+ Add Service Preset...</option>
                  <optgroup label="Website Building">
                    ${WEB_PRESETS.map((p, idx) => `<option value="web_${idx}">${OMUtils.escapeHTML(p.desc)} (${OMUtils.formatINR(p.ratePaise)})</option>`).join('')}
                  </optgroup>
                  <optgroup label="Video Editing">
                    ${VIDEO_PRESETS.map((p, idx) => `<option value="vid_${idx}">${OMUtils.escapeHTML(p.desc)} (${OMUtils.formatINR(p.ratePaise)})</option>`).join('')}
                  </optgroup>
                </select>
                <button type="button" class="btn btn-outline btn-sm" id="inv-add-row-btn">+ Custom Row</button>
              </div>
            </div>

            <div id="inv-items-editor" style="display:flex;flex-direction:column;gap:0.45rem;"></div>
          </div>

          <!-- Discount, Tax & Advance -->
          <div class="form-grid mt-3" style="grid-template-columns: repeat(3, 1fr);">
            <div class="form-group">
              <label>Discount (₹)</label>
              <input type="number" step="0.01" min="0" id="inv-discount" class="input" value="${(inv.discountPaise / 100).toFixed(2)}" />
            </div>
            <div class="form-group">
              <label>GST / Tax (%)</label>
              <input type="number" step="0.1" min="0" max="100" id="inv-tax" class="input" value="${inv.taxPercent}" />
            </div>
            <div class="form-group">
              <label>Advance Already Paid (₹)</label>
              <input type="number" step="0.01" min="0" id="inv-advance" class="input" value="${(inv.advancePaidPaise / 100).toFixed(2)}" />
            </div>
          </div>

          <div class="form-grid mt-2">
            <div class="form-group">
              <label>Payment Instructions</label>
              <textarea id="inv-pay-inst" rows="2" class="input">${OMUtils.escapeHTML(inv.paymentInstructions)}</textarea>
            </div>
            <div class="form-group">
              <label>Terms & Conditions</label>
              <textarea id="inv-terms" rows="2" class="input">${OMUtils.escapeHTML(inv.terms)}</textarea>
            </div>
          </div>
        </div>

        <!-- RIGHT: LIVE A4 INVOICE PREVIEW WITH DYNAMIC BALANCE QR -->
        <div>
          <div class="flex-between mb-2 no-print flex-wrap">
            <span class="text-xs font-bold text-gold">LIVE A4 PRINT PREVIEW (QR AUTO-UPDATES TO BALANCE DUE)</span>
            <div class="flex gap-1 flex-wrap">
              <button type="button" class="btn btn-outline btn-sm" id="inv-copy-upi-uri">Copy UPI URI</button>
              <button type="button" class="btn btn-outline btn-sm" id="inv-dl-qr">Download QR</button>
              <button type="button" class="btn btn-outline btn-sm" id="inv-copy-checkout">Share Checkout Link</button>
              <button type="button" class="btn btn-whatsapp btn-sm" id="inv-wa-share">WhatsApp Invoice</button>
            </div>
          </div>
          <div id="invoice-a4-preview" class="a4-sheet"></div>
        </div>
      </div>
    `;

    renderInvoiceItemsEditor(ws);
    updateInvoicePreview(ws);

    // Bindings
    ws.querySelector('#inv-new-btn').addEventListener('click', () => {
      currentInvoice = createBlankInvoice();
      renderInvoiceStudio(ws);
    });

    ws.querySelector('#inv-client-select').addEventListener('change', (e) => {
      const c = s.clients.find((cl) => cl.id === e.target.value);
      if (!c) return;
      inv.clientId = c.id;
      inv.clientName = c.name;
      inv.businessName = c.businessName;
      inv.phone = c.phone;
      inv.whatsapp = c.whatsapp || c.phone;
      inv.email = c.email;
      renderInvoiceStudio(ws);
    });

    ws.querySelector('#inv-project-select').addEventListener('change', (e) => {
      inv.projectId = e.target.value;
    });

    const syncField = (id, prop, transform = (v) => v) => {
      const el = ws.querySelector(id);
      if (!el) return;
      el.addEventListener('input', () => {
        inv[prop] = transform(el.value);
        updateInvoicePreview(ws);
      });
    };

    syncField('#inv-num', 'invoiceNumber');
    syncField('#inv-issue-date', 'issueDate');
    syncField('#inv-due-date', 'dueDate');
    syncField('#inv-client-name', 'clientName');
    syncField('#inv-biz-name', 'businessName');
    syncField('#inv-wa', 'whatsapp');
    syncField('#inv-email', 'email');
    syncField('#inv-service-desc', 'serviceDescription');
    syncField('#inv-timeline', 'deliveryTimeline');
    syncField('#inv-scope', 'scopeOfWork');
    syncField('#inv-discount', 'discountPaise', (v) => Math.max(0, OMUtils.toPaise(v)));
    syncField('#inv-tax', 'taxPercent', (v) => Math.max(0, Number(v) || 0));
    syncField('#inv-advance', 'advancePaidPaise', (v) => Math.max(0, OMUtils.toPaise(v)));
    syncField('#inv-pay-inst', 'paymentInstructions');
    syncField('#inv-terms', 'terms');

    ws.querySelector('#inv-preset-select').addEventListener('change', (e) => {
      const val = e.target.value;
      if (!val) return;
      const [group, idxStr] = val.split('_');
      const preset = (group === 'web' ? WEB_PRESETS : VIDEO_PRESETS)[Number(idxStr)];
      if (preset) {
        inv.items.push({ ...preset });
        e.target.value = '';
        renderInvoiceItemsEditor(ws);
        updateInvoicePreview(ws);
      }
    });

    ws.querySelector('#inv-add-row-btn').addEventListener('click', () => {
      inv.items.push({ desc: 'Custom Service Deliverable', qty: 1, ratePaise: 100000 });
      renderInvoiceItemsEditor(ws);
      updateInvoicePreview(ws);
    });

    ws.querySelector('#inv-save-draft-btn').addEventListener('click', () => saveCurrentInvoice('draft'));
    ws.querySelector('#inv-save-issue-btn').addEventListener('click', () => saveCurrentInvoice('issued'));

    ws.querySelector('#inv-copy-upi-uri').addEventListener('click', () => {
      const totals = OMDB.computeInvoiceTotals(inv);
      const uri = OMUtils.buildUpiURI({
        upiId: s.settings.upiId,
        payeeName: s.settings.studioName,
        amountPaise: totals.balanceDuePaise,
        referenceId: inv.invoiceNumber,
        note: `Invoice ${inv.invoiceNumber}`
      });
      navigator.clipboard?.writeText(uri);
      OMApp.toast(`UPI URI for ${OMUtils.formatINR(totals.balanceDuePaise)} copied.`, 'success');
    });

    ws.querySelector('#inv-dl-qr').addEventListener('click', () => {
      const qrBox = ws.querySelector('#invoice-a4-qr');
      if (!OMUtils.downloadQRImage(qrBox, `${inv.invoiceNumber}-balance-qr.png`)) {
        OMApp.toast('Invoice is already PAID — no balance QR needed.', 'info');
      }
    });

    ws.querySelector('#inv-copy-checkout').addEventListener('click', () => {
      const totals = OMDB.computeInvoiceTotals(inv);
      const url = OMUtils.buildPublicCheckoutURL({
        upiId: s.settings.upiId,
        amountPaise: totals.balanceDuePaise,
        invoiceNo: inv.invoiceNumber,
        clientName: inv.clientName || inv.businessName,
        note: `Balance for ${inv.invoiceNumber}`,
        studioName: s.settings.studioName,
        whatsapp: s.settings.whatsapp
      });
      navigator.clipboard?.writeText(url);
      OMApp.toast('Client checkout URL copied to clipboard.', 'success');
    });

    ws.querySelector('#inv-wa-share').addEventListener('click', () => {
      const totals = OMDB.computeInvoiceTotals(inv);
      const url = OMUtils.buildPublicCheckoutURL({
        upiId: s.settings.upiId,
        amountPaise: totals.balanceDuePaise,
        invoiceNo: inv.invoiceNumber,
        clientName: inv.clientName || inv.businessName,
        note: `Balance for ${inv.invoiceNumber}`,
        studioName: s.settings.studioName,
        whatsapp: s.settings.whatsapp
      });
      const msg = `Hello ${inv.clientName || 'Client'},\nHere is your Invoice *${inv.invoiceNumber}* from *${s.settings.studioName}*.\n\nTotal: ${OMUtils.formatINR(totals.totalPaise)}\nPaid: ${OMUtils.formatINR(totals.totalPaidPaise)}\n*Balance Due: ${OMUtils.formatINR(totals.balanceDuePaise)}*\n\nPay directly via UPI Link:\n${url}`;
      window.open(OMUtils.buildWhatsAppURL(inv.whatsapp || inv.phone, msg), '_blank', 'noopener');
    });
  }

  function renderInvoiceItemsEditor(ws) {
    const listEl = ws.querySelector('#inv-items-editor');
    const inv = currentInvoice;
    listEl.innerHTML = inv.items.map((item, idx) => `
      <div style="display:grid;grid-template-columns:2.4fr 0.7fr 1.1fr auto;gap:0.4rem;align-items:center;">
        <input type="text" class="input" data-item-desc="${idx}" value="${OMUtils.escapeHTML(item.desc)}" placeholder="Description" />
        <input type="number" min="0" step="1" class="input" data-item-qty="${idx}" value="${item.qty}" title="Quantity" />
        <input type="number" min="0" step="0.01" class="input" data-item-rate="${idx}" value="${(item.ratePaise / 100).toFixed(2)}" title="Rate (₹)" />
        <button type="button" class="btn btn-crimson btn-sm" data-item-del="${idx}" title="Remove row">✕</button>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-item-desc]').forEach((el) => {
      el.addEventListener('input', () => {
        inv.items[Number(el.dataset.itemDesc)].desc = el.value;
        updateInvoicePreview(ws);
      });
    });
    listEl.querySelectorAll('[data-item-qty]').forEach((el) => {
      el.addEventListener('input', () => {
        inv.items[Number(el.dataset.itemQty)].qty = Math.max(0, Number(el.value) || 0);
        updateInvoicePreview(ws);
      });
    });
    listEl.querySelectorAll('[data-item-rate]').forEach((el) => {
      el.addEventListener('input', () => {
        inv.items[Number(el.dataset.itemRate)].ratePaise = Math.max(0, OMUtils.toPaise(el.value));
        updateInvoicePreview(ws);
      });
    });
    listEl.querySelectorAll('[data-item-del]').forEach((el) => {
      el.addEventListener('click', () => {
        if (inv.items.length <= 1) {
          OMApp.toast('Invoice requires at least 1 line item.', 'error');
          return;
        }
        inv.items.splice(Number(el.dataset.itemDel), 1);
        renderInvoiceItemsEditor(ws);
        updateInvoicePreview(ws);
      });
    });
  }

  function updateInvoicePreview(ws) {
    const s = OMDB.getState();
    const inv = currentInvoice;
    const totals = OMDB.computeInvoiceTotals(inv);
    const previewEl = ws.querySelector('#invoice-a4-preview');

    const upiUri = OMUtils.buildUpiURI({
      upiId: s.settings.upiId,
      payeeName: s.settings.studioName,
      amountPaise: totals.balanceDuePaise,
      referenceId: inv.invoiceNumber,
      note: `Invoice ${inv.invoiceNumber}`
    });

    previewEl.innerHTML = `
      <div class="a4-header">
        <div class="flex-center gap-2">
          <div class="logo-circle-frame" style="width:48px;height:48px;">
            <img src="${OMUtils.escapeHTML(s.settings.logoDataUrl)}" alt="${OMUtils.escapeHTML(s.settings.studioName)}" class="brand-logo-img" />
          </div>
          <div>
            <div style="font-family:var(--font-display);font-size:1.25rem;font-weight:700;letter-spacing:0.08em;color:#FFFFFF;">${OMUtils.escapeHTML(s.settings.studioName)}</div>
            <div style="font-size:0.72rem;color:#D4AF37;letter-spacing:0.14em;">CREATIVE & WEB ENGINEERING STUDIO</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-display);font-size:1.35rem;color:#D4AF37;font-weight:700;">INVOICE</div>
          <div class="mono" style="font-size:0.85rem;color:#FFFFFF;">${OMUtils.escapeHTML(inv.invoiceNumber)}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:1rem;margin-top:14px;font-size:0.84rem;">
        <div>
          <div style="font-size:0.7rem;font-weight:700;color:#6C7078;text-transform:uppercase;">Billed To</div>
          <div style="font-weight:700;font-size:1rem;margin-top:2px;">${OMUtils.escapeHTML(inv.clientName || 'Client Name')}</div>
          ${inv.businessName ? `<div style="font-weight:600;color:#374151;">${OMUtils.escapeHTML(inv.businessName)}</div>` : ''}
          <div style="color:#4B5563;">${OMUtils.escapeHTML([inv.whatsapp || inv.phone, inv.email].filter(Boolean).join(' • '))}</div>
        </div>
        <div style="text-align:right;">
          <div><span style="color:#6C7078;">Issue Date:</span> <strong>${OMUtils.formatDisplayDate(inv.issueDate)}</strong></div>
          <div><span style="color:#6C7078;">Due Date:</span> <strong>${OMUtils.formatDisplayDate(inv.dueDate)}</strong></div>
          <div><span style="color:#6C7078;">Timeline:</span> <strong>${OMUtils.escapeHTML(inv.deliveryTimeline || '—')}</strong></div>
        </div>
      </div>

      <div class="a4-gold-rule"></div>

      <div style="font-size:0.82rem;margin-bottom:8px;">
        <strong>Service:</strong> ${OMUtils.escapeHTML(inv.serviceDescription)}<br/>
        <span style="color:#4B5563;"><strong>Scope:</strong> ${OMUtils.escapeHTML(inv.scopeOfWork)}</span>
      </div>

      <table class="a4-table">
        <thead>
          <tr>
            <th style="width:52%;">Deliverable / Description</th>
            <th style="text-align:right;">Qty</th>
            <th style="text-align:right;">Rate</th>
            <th style="text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${inv.items.map((it) => {
            const lineTotal = Math.round((Number(it.qty) || 0) * (Number(it.ratePaise) || 0));
            return `
              <tr>
                <td>${OMUtils.escapeHTML(it.desc)}</td>
                <td class="mono" style="text-align:right;">${it.qty}</td>
                <td class="mono" style="text-align:right;">${OMUtils.formatINR(it.ratePaise)}</td>
                <td class="mono font-bold" style="text-align:right;">${OMUtils.formatINR(lineTotal)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <!-- Payment QR + Totals Split -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;align-items:start;margin-top:14px;">
        <!-- Dynamic Balance Due QR Section -->
        <div style="background:#FFFFFF;border:1px solid #E5E0D3;border-radius:8px;padding:12px;">
          ${totals.isPaid ? `
            <div style="text-align:center;padding:1rem 0;">
              <div class="paid-stamp">PAID IN FULL</div>
              <div style="font-size:0.78rem;color:#16845B;margin-top:8px;font-weight:600;">Zero balance due. Thank you for your business!</div>
            </div>
          ` : `
            <div style="display:flex;gap:12px;align-items:center;">
              <div id="invoice-a4-qr" class="qr-box-wrap" style="padding:6px;"></div>
              <div style="font-size:0.78rem;">
                <div style="font-weight:700;color:#0B0D12;text-transform:uppercase;letter-spacing:0.04em;">Scan to Pay Balance Due</div>
                <div class="mono font-bold" style="font-size:1.1rem;color:#C8963E;margin:2px 0;">${OMUtils.formatINR(totals.balanceDuePaise, true)}</div>
                <div class="mono" style="font-size:0.74rem;color:#14161A;">UPI: <strong>${OMUtils.escapeHTML(s.settings.upiId)}</strong></div>
                <div style="color:#6C7078;margin-top:4px;line-height:1.35;">${OMUtils.escapeHTML(inv.paymentInstructions)}</div>
              </div>
            </div>
          `}
        </div>

        <!-- Totals Box -->
        <div style="background:#FFFFFF;border:1px solid #E5E0D3;border-radius:8px;padding:12px;font-size:0.85rem;">
          <div class="flex-between" style="padding:3px 0;">
            <span style="color:#6C7078;">Subtotal</span>
            <span class="mono">${OMUtils.formatINR(totals.subtotalPaise, true)}</span>
          </div>
          ${totals.discountPaise > 0 ? `
            <div class="flex-between" style="padding:3px 0;color:#16845B;">
              <span>Discount</span>
              <span class="mono">-${OMUtils.formatINR(totals.discountPaise, true)}</span>
            </div>
          ` : ''}
          ${inv.taxPercent > 0 ? `
            <div class="flex-between" style="padding:3px 0;">
              <span style="color:#6C7078;">Tax / GST (${inv.taxPercent}%)</span>
              <span class="mono">${OMUtils.formatINR(totals.taxPaise, true)}</span>
            </div>
          ` : ''}
          <div class="flex-between" style="padding:6px 0;border-top:1px solid #E5E0D3;margin-top:4px;font-weight:700;">
            <span>Invoice Total</span>
            <span class="mono">${OMUtils.formatINR(totals.totalPaise, true)}</span>
          </div>
          <div class="flex-between" style="padding:3px 0;color:#16845B;">
            <span>Verified Paid / Advance</span>
            <span class="mono">-${OMUtils.formatINR(totals.totalPaidPaise, true)}</span>
          </div>
          <div class="flex-between" style="padding:8px 10px;background:#0B0D12;color:#D4AF37;border-radius:6px;margin-top:6px;font-weight:700;font-size:0.98rem;">
            <span>BALANCE DUE</span>
            <span class="mono">${OMUtils.formatINR(totals.balanceDuePaise, true)}</span>
          </div>
        </div>
      </div>

      <div style="margin-top:14px;padding-top:10px;border-top:1px solid #E2DDD0;font-size:0.75rem;color:#6C7078;display:flex;justify-content:space-between;gap:1rem;">
        <div style="white-space:pre-line;"><strong>Terms:</strong>\n${OMUtils.escapeHTML(inv.terms)}</div>
        <div style="text-align:right;flex-shrink:0;">
          <strong>${OMUtils.escapeHTML(s.settings.studioName)}</strong><br/>
          ${OMUtils.escapeHTML(s.settings.email)}<br/>
          ${OMUtils.escapeHTML(s.settings.whatsapp || s.settings.phone)}
        </div>
      </div>
    `;

    if (!totals.isPaid && totals.balanceDuePaise > 0) {
      const qrEl = previewEl.querySelector('#invoice-a4-qr');
      OMUtils.renderQRCode(qrEl, upiUri, 114);
    }
  }

  function saveCurrentInvoice(status) {
    const s = OMDB.getState();
    if (!currentInvoice.clientName.trim() && !currentInvoice.businessName.trim()) {
      OMApp.toast('Please enter a Client Name or Business Name before saving.', 'error');
      return;
    }
    currentInvoice.status = status;
    const idx = s.invoices.findIndex((i) => i.id === currentInvoice.id);
    if (idx >= 0) {
      s.invoices[idx] = JSON.parse(JSON.stringify(currentInvoice));
    } else {
      s.invoices.unshift(JSON.parse(JSON.stringify(currentInvoice)));
      s.settings.nextInvoiceSeq += 1;
    }
    OMDB.logAudit('INVOICE_SAVED', `${currentInvoice.invoiceNumber} saved as ${status.toUpperCase()}`);
    OMDB.save();
    OMApp.toast(`Invoice ${currentInvoice.invoiceNumber} saved (${status}).`, 'success');
  }

  /* ========================================================================
     2. QUOTATION GENERATOR
     ======================================================================== */
  function renderQuotationStudio(ws) {
    const s = OMDB.getState();
    const qtn = currentQuotation;

    ws.innerHTML = `
      <div class="doc-studio-split">
        <div class="card doc-editor-pane no-print">
          <div class="flex-between mb-2 flex-wrap">
            <h3 style="margin:0;">Quotation Builder</h3>
            <div class="flex gap-1">
              <button type="button" class="btn btn-outline btn-sm" id="qtn-new-btn">+ Blank</button>
              <button type="button" class="btn btn-dark btn-sm" id="qtn-save-btn">Save Quotation</button>
              <button type="button" class="btn btn-gold btn-sm" id="qtn-convert-btn">Convert → Invoice</button>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Autofill Client</label>
              <select id="qtn-client-sel" class="input">
                <option value="">— Select Client —</option>
                ${s.clients.map((c) => `<option value="${c.id}" ${qtn.clientId === c.id ? 'selected' : ''}>${OMUtils.escapeHTML(c.name)} (${OMUtils.escapeHTML(c.businessName || '')})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Quotation Number</label>
              <input type="text" id="qtn-num" class="input" value="${OMUtils.escapeHTML(qtn.quotationNumber)}" />
            </div>
            <div class="form-group">
              <label>Date / Valid Until</label>
              <div class="flex gap-1">
                <input type="date" id="qtn-date" class="input" value="${qtn.date}" />
                <input type="date" id="qtn-valid" class="input" value="${qtn.validUntil}" />
              </div>
            </div>
            <div class="form-group">
              <label>Client Name</label>
              <input type="text" id="qtn-cname" class="input" value="${OMUtils.escapeHTML(qtn.clientName)}" />
            </div>
            <div class="form-group">
              <label>Business Name</label>
              <input type="text" id="qtn-bname" class="input" value="${OMUtils.escapeHTML(qtn.businessName)}" />
            </div>
            <div class="form-group">
              <label>WhatsApp</label>
              <input type="tel" id="qtn-wa" class="input" value="${OMUtils.escapeHTML(qtn.whatsapp)}" />
            </div>
            <div class="form-group full">
              <label>Service Title</label>
              <input type="text" id="qtn-service" class="input" value="${OMUtils.escapeHTML(qtn.service)}" />
            </div>
            <div class="form-group full">
              <label>Scope & Deliverables</label>
              <textarea id="qtn-scope" rows="2" class="input">${OMUtils.escapeHTML(qtn.scope)}</textarea>
            </div>
            <div class="form-group full">
              <label>Key Deliverables</label>
              <textarea id="qtn-deliv" rows="2" class="input">${OMUtils.escapeHTML(qtn.deliverables)}</textarea>
            </div>
            <div class="form-group">
              <label>Package Price (₹)</label>
              <input type="number" step="0.01" id="qtn-price" class="input" value="${((qtn.items[0]?.ratePaise || 0) / 100).toFixed(2)}" />
            </div>
            <div class="form-group">
              <label>Discount (₹) & Tax (%)</label>
              <div class="flex gap-1">
                <input type="number" step="0.01" id="qtn-disc" class="input" value="${(qtn.discountPaise / 100).toFixed(2)}" placeholder="Disc" />
                <input type="number" step="0.1" id="qtn-tax" class="input" value="${qtn.taxPercent}" placeholder="Tax %" />
              </div>
            </div>
            <div class="form-group full">
              <label>Milestone Payment Structure</label>
              <input type="text" id="qtn-milestones" class="input" value="${OMUtils.escapeHTML(qtn.milestones)}" />
            </div>
            <div class="form-group full">
              <label>Terms</label>
              <textarea id="qtn-terms" rows="2" class="input">${OMUtils.escapeHTML(qtn.terms)}</textarea>
            </div>
          </div>
        </div>

        <div>
          <div class="flex-between mb-2 no-print">
            <span class="text-xs font-bold text-gold">A4 QUOTATION PREVIEW</span>
            <button type="button" class="btn btn-whatsapp btn-sm" id="qtn-wa-share">Share via WhatsApp</button>
          </div>
          <div id="quotation-a4-preview" class="a4-sheet"></div>
        </div>
      </div>
    `;

    const updateQtnPreview = () => {
      const base = qtn.items[0]?.ratePaise || 0;
      const disc = Math.min(base, qtn.discountPaise || 0);
      const taxable = Math.max(0, base - disc);
      const tax = Math.round((taxable * (qtn.taxPercent || 0)) / 100);
      const total = taxable + tax;

      ws.querySelector('#quotation-a4-preview').innerHTML = `
        <div class="a4-header">
          <div class="flex-center gap-2">
            <div class="logo-circle-frame" style="width:46px;height:46px;">
              <img src="${OMUtils.escapeHTML(s.settings.logoDataUrl)}" alt="Logo" class="brand-logo-img" />
            </div>
            <div>
              <div style="font-family:var(--font-display);font-size:1.2rem;font-weight:700;color:#FFF;">${OMUtils.escapeHTML(s.settings.studioName)}</div>
              <div style="font-size:0.7rem;color:#D4AF37;letter-spacing:0.14em;">OFFICIAL PROJECT PROPOSAL & QUOTATION</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-family:var(--font-display);font-size:1.25rem;color:#D4AF37;font-weight:700;">QUOTATION</div>
            <div class="mono" style="font-size:0.84rem;">${OMUtils.escapeHTML(qtn.quotationNumber)}</div>
          </div>
        </div>

        <div class="flex-between mt-3" style="font-size:0.85rem;">
          <div>
            <div style="color:#6C7078;font-size:0.72rem;text-transform:uppercase;font-weight:700;">Prepared For</div>
            <div style="font-weight:700;font-size:1rem;">${OMUtils.escapeHTML(qtn.clientName || 'Prospective Client')}</div>
            <div>${OMUtils.escapeHTML(qtn.businessName)}</div>
          </div>
          <div style="text-align:right;">
            <div>Date: <strong>${OMUtils.formatDisplayDate(qtn.date)}</strong></div>
            <div>Valid Until: <strong>${OMUtils.formatDisplayDate(qtn.validUntil)}</strong></div>
          </div>
        </div>

        <div class="a4-gold-rule"></div>

        <h3 style="margin:0 0 6px;color:#0B0D12;">${OMUtils.escapeHTML(qtn.service)}</h3>
        <p style="font-size:0.84rem;color:#374151;margin:0 0 10px;"><strong>Scope:</strong> ${OMUtils.escapeHTML(qtn.scope)}</p>
        <p style="font-size:0.84rem;color:#374151;margin:0 0 14px;"><strong>Deliverables:</strong> ${OMUtils.escapeHTML(qtn.deliverables)}</p>

        <table class="a4-table">
          <thead>
            <tr><th>Package / Service</th><th style="text-align:right;">Investment</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>${OMUtils.escapeHTML(qtn.service)}</td>
              <td class="mono font-bold" style="text-align:right;">${OMUtils.formatINR(base, true)}</td>
            </tr>
            ${disc > 0 ? `<tr><td>Special Discount</td><td class="mono text-emerald" style="text-align:right;">-${OMUtils.formatINR(disc, true)}</td></tr>` : ''}
            ${tax > 0 ? `<tr><td>GST / Tax (${qtn.taxPercent}%)</td><td class="mono" style="text-align:right;">${OMUtils.formatINR(tax, true)}</td></tr>` : ''}
            <tr style="background:#0B0D12;color:#D4AF37;">
              <td style="color:#FFF;font-weight:700;">TOTAL QUOTED INVESTMENT</td>
              <td class="mono font-bold" style="text-align:right;color:#D4AF37;font-size:1rem;">${OMUtils.formatINR(total, true)}</td>
            </tr>
          </tbody>
        </table>

        <div style="background:#FFFFFF;border-left:3px solid #D4AF37;padding:10px 12px;margin:12px 0;font-size:0.84rem;">
          <strong>Milestone Payment Schedule:</strong> ${OMUtils.escapeHTML(qtn.milestones)}
        </div>

        <div style="font-size:0.76rem;color:#6C7078;margin-top:14px;">
          <strong>Terms & Conditions:</strong> ${OMUtils.escapeHTML(qtn.terms)}
        </div>
      `;
    };

    updateQtnPreview();

    const bind = (sel, fn) => ws.querySelector(sel)?.addEventListener('input', (e) => { fn(e.target.value); updateQtnPreview(); });
    bind('#qtn-num', (v) => qtn.quotationNumber = v);
    bind('#qtn-date', (v) => qtn.date = v);
    bind('#qtn-valid', (v) => qtn.validUntil = v);
    bind('#qtn-cname', (v) => qtn.clientName = v);
    bind('#qtn-bname', (v) => qtn.businessName = v);
    bind('#qtn-wa', (v) => qtn.whatsapp = v);
    bind('#qtn-service', (v) => { qtn.service = v; if (qtn.items[0]) qtn.items[0].desc = v; });
    bind('#qtn-scope', (v) => qtn.scope = v);
    bind('#qtn-deliv', (v) => qtn.deliverables = v);
    bind('#qtn-price', (v) => { qtn.items = [{ desc: qtn.service, qty: 1, ratePaise: OMUtils.toPaise(v) }]; });
    bind('#qtn-disc', (v) => qtn.discountPaise = OMUtils.toPaise(v));
    bind('#qtn-tax', (v) => qtn.taxPercent = Number(v) || 0);
    bind('#qtn-milestones', (v) => qtn.milestones = v);
    bind('#qtn-terms', (v) => qtn.terms = v);

    ws.querySelector('#qtn-client-sel').addEventListener('change', (e) => {
      const c = s.clients.find((cl) => cl.id === e.target.value);
      if (!c) return;
      qtn.clientId = c.id;
      qtn.clientName = c.name;
      qtn.businessName = c.businessName;
      qtn.whatsapp = c.whatsapp || c.phone;
      qtn.email = c.email;
      renderQuotationStudio(ws);
    });

    ws.querySelector('#qtn-new-btn').addEventListener('click', () => {
      currentQuotation = createBlankQuotation();
      renderQuotationStudio(ws);
    });

    ws.querySelector('#qtn-save-btn').addEventListener('click', () => {
      const idx = s.quotations.findIndex((x) => x.id === qtn.id);
      if (idx >= 0) s.quotations[idx] = JSON.parse(JSON.stringify(qtn));
      else {
        s.quotations.unshift(JSON.parse(JSON.stringify(qtn)));
        s.settings.nextQuoteSeq += 1;
      }
      OMDB.logAudit('QUOTATION_SAVED', `${qtn.quotationNumber} for ${qtn.clientName || qtn.businessName}`);
      OMDB.save();
      OMApp.toast(`Quotation ${qtn.quotationNumber} saved.`, 'success');
    });

    ws.querySelector('#qtn-convert-btn').addEventListener('click', () => {
      currentInvoice = {
        ...createBlankInvoice(),
        clientId: qtn.clientId,
        clientName: qtn.clientName,
        businessName: qtn.businessName,
        whatsapp: qtn.whatsapp,
        email: qtn.email,
        serviceDescription: qtn.service,
        scopeOfWork: `${qtn.scope}\nDeliverables: ${qtn.deliverables}`,
        items: JSON.parse(JSON.stringify(qtn.items)),
        discountPaise: qtn.discountPaise,
        taxPercent: qtn.taxPercent
      };
      docTab = 'invoice';
      OMApp.toast('Quotation converted into draft Invoice with dynamic QR!', 'success');
      render(document.getElementById('main-content'));
    });

    ws.querySelector('#qtn-wa-share').addEventListener('click', () => {
      const base = qtn.items[0]?.ratePaise || 0;
      const total = Math.max(0, base - (qtn.discountPaise || 0));
      const msg = `Hello ${qtn.clientName || 'there'},\nHere is your Quotation *${qtn.quotationNumber}* from *${s.settings.studioName}*:\n\n*Service:* ${qtn.service}\n*Total Investment:* ${OMUtils.formatINR(total)}\n*Milestones:* ${qtn.milestones}\n*Valid Until:* ${OMUtils.formatDisplayDate(qtn.validUntil)}`;
      window.open(OMUtils.buildWhatsAppURL(qtn.whatsapp, msg), '_blank', 'noopener');
    });
  }

  /* ========================================================================
     3. RATE CARD GENERATOR (TWO-COLUMN A4 STUDIO RATE CARD)
     ======================================================================== */
  function renderRateCardStudio(ws) {
    const s = OMDB.getState();
    const rc = s.rateCard;

    ws.innerHTML = `
      <div class="doc-studio-split">
        <div class="card doc-editor-pane no-print">
          <div class="flex-between mb-2">
            <h3 style="margin:0;">Edit Studio Rate Card</h3>
            <button type="button" class="btn btn-gold btn-sm" id="rc-save-btn">Save Rate Card</button>
          </div>
          <p class="text-xs text-muted">Customize Website Building & Video Editing packages below. Updates A4 preview live.</p>

          <h4 class="text-gold mb-1">Website Building Packages</h4>
          <div id="rc-web-editor" style="display:flex;flex-direction:column;gap:0.75rem;"></div>

          <h4 class="text-gold mt-3 mb-1">Video Editing Packages</h4>
          <div id="rc-vid-editor" style="display:flex;flex-direction:column;gap:0.75rem;"></div>
        </div>

        <div>
          <div class="flex-between mb-2 no-print">
            <span class="text-xs font-bold text-gold">A4 TWO-COLUMN RATE CARD PREVIEW</span>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">Export A4 PDF</button>
          </div>
          <div id="ratecard-a4-preview" class="a4-sheet"></div>
        </div>
      </div>
    `;

    const renderGroupEditor = (elId, arr) => {
      const el = ws.querySelector(elId);
      el.innerHTML = arr.map((pkg, idx) => `
        <div style="border:1px solid var(--border-color);border-radius:8px;padding:0.65rem;background:var(--bg-subtle);">
          <div class="form-grid" style="gap:0.5rem;">
            <input type="text" class="input" data-rc-field="name" data-idx="${idx}" value="${OMUtils.escapeHTML(pkg.name)}" placeholder="Package Name" />
            <input type="number" step="1" class="input" data-rc-field="price" data-idx="${idx}" value="${(pkg.pricePaise / 100).toFixed(0)}" placeholder="Price ₹" />
            <input type="text" class="input full" data-rc-field="desc" data-idx="${idx}" value="${OMUtils.escapeHTML(pkg.description)}" placeholder="Description" />
            <input type="text" class="input full" data-rc-field="deliv" data-idx="${idx}" value="${OMUtils.escapeHTML(pkg.deliverables)}" placeholder="Deliverables" />
            <input type="text" class="input full" data-rc-field="notes" data-idx="${idx}" value="${OMUtils.escapeHTML(pkg.notes)}" placeholder="Notes" />
          </div>
        </div>
      `).join('');

      el.querySelectorAll('[data-rc-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const item = arr[Number(inp.dataset.idx)];
          const f = inp.dataset.rcField;
          if (f === 'name') item.name = inp.value;
          else if (f === 'price') item.pricePaise = OMUtils.toPaise(inp.value);
          else if (f === 'desc') item.description = inp.value;
          else if (f === 'deliv') item.deliverables = inp.value;
          else if (f === 'notes') item.notes = inp.value;
          updateRateCardPreview();
        });
      });
    };

    const updateRateCardPreview = () => {
      ws.querySelector('#ratecard-a4-preview').innerHTML = `
        <div class="a4-header">
          <div class="flex-center gap-2">
            <div class="logo-circle-frame" style="width:48px;height:48px;">
              <img src="${OMUtils.escapeHTML(s.settings.logoDataUrl)}" alt="Logo" class="brand-logo-img" />
            </div>
            <div>
              <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:#FFF;">${OMUtils.escapeHTML(s.settings.studioName)}</div>
              <div style="font-size:0.72rem;color:#D4AF37;letter-spacing:0.15em;">OFFICIAL SERVICE RATE CARD</div>
            </div>
          </div>
          <div style="text-align:right;font-size:0.78rem;color:#D1D5DB;">
            <strong style="color:#D4AF37;">WEB & VIDEO PRODUCTION</strong><br/>
            Direct Studio Pricing
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.1rem;margin-top:16px;">
          <div>
            <div style="background:#0B0D12;color:#D4AF37;padding:7px 10px;font-weight:700;font-size:0.8rem;letter-spacing:0.08em;border-radius:4px;margin-bottom:10px;">
              01. WEBSITE BUILDING
            </div>
            ${rc.websitePackages.map((p) => `
              <div style="border-bottom:1px solid #E5E0D3;padding-bottom:8px;margin-bottom:8px;">
                <div class="flex-between">
                  <strong style="font-size:0.88rem;color:#14161A;">${OMUtils.escapeHTML(p.name)}</strong>
                  <span class="mono font-bold" style="color:#C8963E;font-size:0.9rem;">${OMUtils.formatINR(p.pricePaise)}</span>
                </div>
                <div style="font-size:0.76rem;color:#374151;margin-top:2px;">${OMUtils.escapeHTML(p.description)}</div>
                <div style="font-size:0.72rem;color:#6C7078;margin-top:2px;"><strong>Includes:</strong> ${OMUtils.escapeHTML(p.deliverables)}</div>
                ${p.notes ? `<div style="font-size:0.7rem;color:#16845B;margin-top:1px;">${OMUtils.escapeHTML(p.notes)}</div>` : ''}
              </div>
            `).join('')}
          </div>

          <div>
            <div style="background:#0B0D12;color:#D4AF37;padding:7px 10px;font-weight:700;font-size:0.8rem;letter-spacing:0.08em;border-radius:4px;margin-bottom:10px;">
              02. VIDEO EDITING
            </div>
            ${rc.videoPackages.map((p) => `
              <div style="border-bottom:1px solid #E5E0D3;padding-bottom:8px;margin-bottom:8px;">
                <div class="flex-between">
                  <strong style="font-size:0.88rem;color:#14161A;">${OMUtils.escapeHTML(p.name)}</strong>
                  <span class="mono font-bold" style="color:#C8963E;font-size:0.9rem;">${OMUtils.formatINR(p.pricePaise)}</span>
                </div>
                <div style="font-size:0.76rem;color:#374151;margin-top:2px;">${OMUtils.escapeHTML(p.description)}</div>
                <div style="font-size:0.72rem;color:#6C7078;margin-top:2px;"><strong>Includes:</strong> ${OMUtils.escapeHTML(p.deliverables)}</div>
                ${p.notes ? `<div style="font-size:0.7rem;color:#16845B;margin-top:1px;">${OMUtils.escapeHTML(p.notes)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <div style="margin-top:14px;background:#128C7E;color:#FFFFFF;padding:10px 14px;border-radius:6px;display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;">
          <span><strong>Book Your Slot on WhatsApp:</strong> ${OMUtils.escapeHTML(s.settings.whatsapp || s.settings.phone || 'Contact Studio')}</span>
          <span class="mono">UPI: ${OMUtils.escapeHTML(s.settings.upiId)}</span>
        </div>
      `;
    };

    renderGroupEditor('#rc-web-editor', rc.websitePackages);
    renderGroupEditor('#rc-vid-editor', rc.videoPackages);
    updateRateCardPreview();

    ws.querySelector('#rc-save-btn').addEventListener('click', () => {
      OMDB.save();
      OMApp.toast('Studio Rate Card saved.', 'success');
    });
  }

  /* ========================================================================
     4. SAVED DOCUMENTS ARCHIVE (INVOICES & QUOTATIONS)
     ======================================================================== */
  function renderSavedDocs(ws) {
    const s = OMDB.getState();

    ws.innerHTML = `
      <div class="card mb-3">
        <h3 style="margin-top:0;">Saved Invoices (${s.invoices.length})</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client / Business</th>
                <th>Total</th>
                <th>Verified Paid</th>
                <th>Balance Due</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${s.invoices.length === 0
                ? '<tr><td colspan="7" class="text-center text-muted">No saved invoices yet.</td></tr>'
                : s.invoices.map((inv) => {
                    const t = OMDB.computeInvoiceTotals(inv);
                    return `
                      <tr>
                        <td class="mono font-bold">${OMUtils.escapeHTML(inv.invoiceNumber)}</td>
                        <td>${OMUtils.escapeHTML(inv.clientName)} <span class="text-xs text-muted">${OMUtils.escapeHTML(inv.businessName)}</span></td>
                        <td class="mono">${OMUtils.formatINR(t.totalPaise)}</td>
                        <td class="mono text-emerald">${OMUtils.formatINR(t.totalPaidPaise)}</td>
                        <td class="mono font-bold ${t.isPaid ? 'text-emerald' : 'text-gold'}">${OMUtils.formatINR(t.balanceDuePaise)}</td>
                        <td>${t.isPaid ? '<span class="pill pill-emerald">PAID</span>' : `<span class="pill pill-gold">${OMUtils.escapeHTML(inv.status)}</span>`}</td>
                        <td>
                          <div class="flex gap-1 flex-wrap">
                            <button type="button" class="btn btn-outline btn-sm" data-open-inv="${inv.id}">Open / Print</button>
                            <button type="button" class="btn btn-outline btn-sm" data-dup-inv="${inv.id}">Duplicate</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0;">Saved Quotations (${s.quotations.length})</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Quote #</th>
                <th>Client / Business</th>
                <th>Service</th>
                <th>Valid Until</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${s.quotations.length === 0
                ? '<tr><td colspan="5" class="text-center text-muted">No saved quotations yet.</td></tr>'
                : s.quotations.map((q) => `
                  <tr>
                    <td class="mono font-bold">${OMUtils.escapeHTML(q.quotationNumber)}</td>
                    <td>${OMUtils.escapeHTML(q.clientName)} <span class="text-xs text-muted">${OMUtils.escapeHTML(q.businessName)}</span></td>
                    <td>${OMUtils.escapeHTML(q.service)}</td>
                    <td class="mono text-xs">${OMUtils.formatDisplayDate(q.validUntil)}</td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm" data-open-qtn="${q.id}">Open</button>
                    </td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ws.querySelectorAll('[data-open-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = s.invoices.find((i) => i.id === btn.dataset.openInv);
        if (found) {
          currentInvoice = JSON.parse(JSON.stringify(found));
          docTab = 'invoice';
          render(document.getElementById('main-content'));
        }
      });
    });

    ws.querySelectorAll('[data-dup-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = s.invoices.find((i) => i.id === btn.dataset.dupInv);
        if (found) {
          const copy = JSON.parse(JSON.stringify(found));
          copy.id = OMUtils.uid('inv');
          copy.invoiceNumber = `${s.settings.invoicePrefix}${s.settings.nextInvoiceSeq}`;
          copy.advancePaidPaise = 0;
          currentInvoice = copy;
          docTab = 'invoice';
          OMApp.toast('Invoice duplicated.', 'success');
          render(document.getElementById('main-content'));
        }
      });
    });

    ws.querySelectorAll('[data-open-qtn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = s.quotations.find((q) => q.id === btn.dataset.openQtn);
        if (found) {
          currentQuotation = JSON.parse(JSON.stringify(found));
          docTab = 'quotation';
          render(document.getElementById('main-content'));
        }
      });
    });
  }

  return { render };
})();

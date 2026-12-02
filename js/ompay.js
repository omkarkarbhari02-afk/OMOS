/* ==========================================================================
   OM PICTURES — OM PAY DIRECT UPI PAYMENT ENGINE & PUBLIC CLIENT PORTAL
   Zero-gateway Direct UPI URI generator, dynamic QR, shareable checkout URL,
   and strict manual reconciliation security workflow.
   ========================================================================== */
window.OMPay = (() => {
  'use strict';

  function render(container) {
    const s = OMDB.getState();

    container.innerHTML = `
      <div class="grid-2 mb-3">
        <!-- Create Direct UPI Payment Request -->
        <div class="card">
          <h3 style="margin-top:0;">Create OM PAY Direct UPI Request</h3>
          <p class="text-xs text-muted">Generates a dynamic UPI URI, scannable QR code & public client checkout link (?pay=1).</p>

          <form id="ompay-create-form" class="form-grid">
            <div class="form-group">
              <label for="op-invoice">Link to Invoice (Autofills Balance Due)</label>
              <select id="op-invoice" class="input">
                <option value="">— Custom / Standalone Payment —</option>
                ${s.invoices.filter((i) => i.status !== 'cancelled').map((inv) => {
                  const totals = OMDB.computeInvoiceTotals(inv);
                  return `<option value="${inv.id}">${OMUtils.escapeHTML(inv.invoiceNumber)} • ${OMUtils.escapeHTML(inv.clientName)} (Due: ${OMUtils.formatINR(totals.balanceDuePaise)})</option>`;
                }).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="op-client">Client Name</label>
              <input type="text" id="op-client" class="input" placeholder="e.g. Rahul Verma" required />
            </div>
            <div class="form-group">
              <label for="op-amount">Amount to Request (₹)</label>
              <input type="number" step="0.01" min="1" id="op-amount" class="input" placeholder="e.g. 5999" required />
            </div>
            <div class="form-group">
              <label for="op-ref">Invoice / Reference ID</label>
              <input type="text" id="op-ref" class="input" value="PAY-${Date.now().toString().slice(-6)}" required />
            </div>
            <div class="form-group">
              <label for="op-wa">Client WhatsApp Number</label>
              <input type="tel" id="op-wa" class="input" placeholder="10-digit mobile" />
            </div>
            <div class="form-group">
              <label for="op-note">Payment Note</label>
              <input type="text" id="op-note" class="input" value="${OMUtils.escapeHTML(s.settings.defaultPaymentNote)}" />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-gold btn-block">Generate Dynamic UPI QR & Checkout Link</button>
            </div>
          </form>
        </div>

        <!-- Live Active QR & Checkout Preview -->
        <div class="card-dark" id="ompay-live-card">
          <div class="flex-between mb-2">
            <span class="badge-gold">OM PAY LIVE CHECKOUT</span>
            <span class="mono text-xs text-gold">${OMUtils.escapeHTML(s.settings.upiId)}</span>
          </div>
          <div id="ompay-preview-area" class="text-center" style="padding:1rem 0;">
            <p class="text-sm" style="color:#9CA3AF;">Select an invoice or enter a client amount on the left to generate a live UPI QR code and shareable client payment link.</p>
          </div>
        </div>
      </div>

      <!-- Payment Request History & Reconciliation -->
      <div class="card">
        <div class="flex-between mb-2 flex-wrap">
          <div>
            <h3 style="margin:0;">OM PAY Request History & Bank Reconciliation</h3>
            <p class="text-xs text-muted" style="margin:0.2rem 0 0;">Security Policy: Scanning a QR or submitting a UTR NEVER auto-marks an invoice paid. Verify in your bank/UPI app first, then click <strong>Verify & Post</strong>.</p>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Client & Ref</th>
                <th>Amount</th>
                <th>Submitted UTR</th>
                <th>Status</th>
                <th>Actions & Reconciliation</th>
              </tr>
            </thead>
            <tbody>
              ${s.paymentRequests.length === 0
                ? '<tr><td colspan="6" class="text-center text-muted" style="padding:1.75rem;">No OM PAY payment requests generated yet.</td></tr>'
                : s.paymentRequests.map((req) => {
                    const statusBadge = {
                      'Pending': 'pill-gold',
                      'Payment submitted': 'pill-gold',
                      'UTR submitted': 'pill-wa',
                      'Verified / received': 'pill-emerald',
                      'Failed': 'pill-crimson',
                      'Cancelled': 'pill-neutral',
                      'Expired': 'pill-neutral',
                      'Refunded': 'pill-crimson'
                    }[req.status] || 'pill-neutral';

                    return `
                      <tr>
                        <td class="mono text-xs">${OMUtils.formatDisplayDate(req.createdAt)}</td>
                        <td>
                          <div class="font-bold">${OMUtils.escapeHTML(req.clientName)}</div>
                          <div class="mono text-xs text-muted">Ref: ${OMUtils.escapeHTML(req.reference)}</div>
                        </td>
                        <td class="mono font-bold">${OMUtils.formatINR(req.amountPaise)}</td>
                        <td class="mono text-xs">${OMUtils.escapeHTML(req.submittedUtr || '—')}</td>
                        <td><span class="pill ${statusBadge}">${OMUtils.escapeHTML(req.status)}</span></td>
                        <td>
                          <div class="flex gap-1 flex-wrap">
                            <button type="button" class="btn btn-outline btn-sm" data-view-req="${req.id}">QR / Link</button>
                            ${req.status !== 'Verified / received' ? `
                              <button type="button" class="btn btn-emerald btn-sm" data-verify-req="${req.id}">✓ Verify & Post</button>
                              <button type="button" class="btn btn-outline btn-sm" data-status-req="${req.id}">Status</button>
                            ` : '<span class="text-xs text-emerald font-bold">Posted to Ledger</span>'}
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
    `;

    // Autofill when invoice selected
    const invSelect = container.querySelector('#op-invoice');
    invSelect.addEventListener('change', () => {
      const inv = s.invoices.find((i) => i.id === invSelect.value);
      if (!inv) return;
      const totals = OMDB.computeInvoiceTotals(inv);
      container.querySelector('#op-client').value = inv.clientName || '';
      container.querySelector('#op-amount').value = (totals.balanceDuePaise / 100).toFixed(2);
      container.querySelector('#op-ref').value = inv.invoiceNumber || '';
      container.querySelector('#op-wa').value = inv.whatsapp || inv.phone || '';
      container.querySelector('#op-note').value = `Payment for ${inv.invoiceNumber}`;
    });

    // Create payment request
    container.querySelector('#ompay-create-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amountPaise = OMUtils.toPaise(container.querySelector('#op-amount').value);
      if (amountPaise <= 0) {
        OMApp.toast('Enter a valid amount greater than ₹0.', 'error');
        return;
      }

      const invoiceId = invSelect.value;
      const linkedInv = invoiceId ? s.invoices.find((i) => i.id === invoiceId) : null;

      const reqObj = {
        id: OMUtils.uid('payreq'),
        invoiceId,
        projectId: linkedInv?.projectId || '',
        clientId: linkedInv?.clientId || '',
        clientName: container.querySelector('#op-client').value.trim(),
        amountPaise,
        reference: container.querySelector('#op-ref').value.trim(),
        whatsapp: container.querySelector('#op-wa').value.trim(),
        note: container.querySelector('#op-note').value.trim(),
        submittedUtr: '',
        status: 'Pending',
        createdAt: new Date().toISOString()
      };

      s.paymentRequests.unshift(reqObj);
      OMDB.logAudit('OMPAY_REQUEST_CREATED', `${OMUtils.formatINR(amountPaise)} for ${reqObj.clientName} (Ref: ${reqObj.reference})`);
      OMDB.save();
      showLiveRequestPreview(container.querySelector('#ompay-preview-area'), reqObj);
      OMApp.toast('OM PAY request created.', 'success');
    });

    // Table actions
    container.querySelectorAll('[data-view-req]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reqObj = s.paymentRequests.find((r) => r.id === btn.dataset.viewReq);
        if (reqObj) showLiveRequestPreview(container.querySelector('#ompay-preview-area'), reqObj);
      });
    });

    container.querySelectorAll('[data-verify-req]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reqObj = s.paymentRequests.find((r) => r.id === btn.dataset.verifyReq);
        if (!reqObj) return;
        const utr = prompt(
          `Confirm bank/UPI receipt of ${OMUtils.formatINR(reqObj.amountPaise)} from ${reqObj.clientName}.\nEnter verified UTR / Bank Reference:`,
          reqObj.submittedUtr || reqObj.reference
        );
        if (utr === null) return;

        reqObj.status = 'Verified / received';
        reqObj.submittedUtr = utr.trim() || reqObj.reference;
        reqObj.verifiedAt = new Date().toISOString();

        OMDB.recordVerifiedPayment({
          amountPaise: reqObj.amountPaise,
          clientId: reqObj.clientId,
          clientName: reqObj.clientName,
          projectId: reqObj.projectId,
          invoiceId: reqObj.invoiceId,
          paymentRequestId: reqObj.id,
          method: 'UPI',
          reference: reqObj.submittedUtr,
          notes: `OM PAY verified (${reqObj.reference})`
        });

        OMApp.toast('Payment verified & posted to Finance Ledger!', 'success');
      });
    });

    container.querySelectorAll('[data-status-req]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reqObj = s.paymentRequests.find((r) => r.id === btn.dataset.statusReq);
        if (!reqObj) return;
        const choice = prompt(
          'Set status:\n1. Pending\n2. Payment submitted\n3. UTR submitted\n4. Failed\n5. Cancelled\n6. Expired\n7. Refunded\n\nType exact status name:',
          reqObj.status
        );
        if (!choice) return;
        const valid = ['Pending', 'Payment submitted', 'UTR submitted', 'Failed', 'Cancelled', 'Expired', 'Refunded'];
        const matched = valid.find((v) => v.toLowerCase() === choice.trim().toLowerCase());
        if (matched) {
          reqObj.status = matched;
          OMDB.logAudit('OMPAY_STATUS_UPDATED', `${reqObj.reference} -> ${matched}`);
          OMDB.save();
          OMApp.toast(`Status updated to ${matched}.`, 'success');
        } else {
          OMApp.toast('Invalid status entered.', 'error');
        }
      });
    });

    if (s.paymentRequests.length > 0) {
      showLiveRequestPreview(container.querySelector('#ompay-preview-area'), s.paymentRequests[0]);
    }
  }

  function showLiveRequestPreview(previewEl, reqObj) {
    if (!previewEl || !reqObj) return;
    const s = OMDB.getState();
    const upiUri = OMUtils.buildUpiURI({
      upiId: s.settings.upiId,
      payeeName: s.settings.studioName,
      amountPaise: reqObj.amountPaise,
      referenceId: reqObj.reference,
      note: reqObj.note
    });

    const portalUrl = OMUtils.buildPublicCheckoutURL({
      upiId: s.settings.upiId,
      amountPaise: reqObj.amountPaise,
      invoiceNo: reqObj.reference,
      clientName: reqObj.clientName,
      note: reqObj.note,
      studioName: s.settings.studioName,
      whatsapp: s.settings.whatsapp,
      reqId: reqObj.id
    });

    const waReceiptMsg = `Hello ${reqObj.clientName}, here is your official payment request from ${s.settings.studioName} for ${OMUtils.formatINR(reqObj.amountPaise)} (Ref: ${reqObj.reference}).\n\nPay securely via UPI link:\n${portalUrl}\n\nUPI ID: ${s.settings.upiId}`;

    previewEl.innerHTML = `
      <div style="font-size:0.85rem;color:#9CA3AF;">Payment Request for <strong style="color:#FFF;">${OMUtils.escapeHTML(reqObj.clientName)}</strong></div>
      <div class="mono font-bold text-gold" style="font-size:1.7rem;margin:0.25rem 0 0.75rem;">${OMUtils.formatINR(reqObj.amountPaise)}</div>
      <div id="ompay-qr-canvas" class="qr-box-wrap" style="margin:0 auto 0.85rem;"></div>
      <div class="mono text-xs mb-2" style="color:#D1D5DB;word-break:break-all;">${OMUtils.escapeHTML(upiUri)}</div>

      <div class="flex-center flex-wrap gap-1 mt-2">
        <a href="${upiUri}" class="btn btn-gold btn-sm">Pay via UPI App</a>
        <button type="button" class="btn btn-outline btn-sm" id="op-copy-upi">Copy UPI ID</button>
        <button type="button" class="btn btn-outline btn-sm" id="op-copy-portal">Copy Checkout URL</button>
        <button type="button" class="btn btn-outline btn-sm" id="op-dl-qr">Download QR</button>
        <a href="${OMUtils.buildWhatsAppURL(reqObj.whatsapp, waReceiptMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">Share on WhatsApp</a>
      </div>
    `;

    const qrBox = previewEl.querySelector('#ompay-qr-canvas');
    OMUtils.renderQRCode(qrBox, upiUri, 156);

    previewEl.querySelector('#op-copy-upi').addEventListener('click', () => {
      navigator.clipboard?.writeText(s.settings.upiId);
      OMApp.toast('UPI ID copied to clipboard.', 'success');
    });
    previewEl.querySelector('#op-copy-portal').addEventListener('click', () => {
      navigator.clipboard?.writeText(portalUrl);
      OMApp.toast('Public client checkout URL copied.', 'success');
    });
    previewEl.querySelector('#op-dl-qr').addEventListener('click', () => {
      OMUtils.downloadQRImage(qrBox, `ompay-${reqObj.reference}.png`);
    });
  }

  // PUBLIC CLIENT CHECKOUT PORTAL (BYPASSES ADMIN OTP WHEN ?pay=1)
  function renderPublicPortal(container, params) {
    const s = OMDB.getState();
    const upiId = params.get('upi') || s.settings.upiId || 'ompictures@upi';
    const amtRupees = parseFloat(params.get('amt') || '0') || 0;
    const amtPaise = OMUtils.toPaise(amtRupees);
    const inv = params.get('inv') || 'DIRECT-PAY';
    const clientName = params.get('name') || 'Valued Client';
    const note = params.get('note') || 'OM PICTURES Payment';
    const studio = params.get('studio') || s.settings.studioName || 'OM PICTURES';
    const wa = params.get('wa') || s.settings.whatsapp || '';
    const reqId = params.get('req') || '';

    const upiUri = OMUtils.buildUpiURI({
      upiId,
      payeeName: studio,
      amountPaise: amtPaise,
      referenceId: inv,
      note
    });

    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="checkout-card">
        <div class="flex-between mb-3" style="border-bottom:1px solid #252B35;padding-bottom:0.9rem;">
          <div class="flex-center gap-2">
            <div class="logo-circle-frame">
              <img src="${OMUtils.escapeHTML(s.settings.logoDataUrl)}" alt="${OMUtils.escapeHTML(studio)}" class="brand-logo-img" />
            </div>
            <div>
              <div class="brand-name" style="font-size:1rem;">${OMUtils.escapeHTML(studio)}</div>
              <div class="brand-tag">OM PAY DIRECT CHECKOUT</div>
            </div>
          </div>
          <span class="pill pill-gold">INR UPI</span>
        </div>

        <div style="background:#0B0D12;border:1px solid #252B35;border-radius:10px;padding:0.9rem;margin-bottom:1rem;">
          <div class="flex-between text-xs" style="color:#9CA3AF;">
            <span>Billed To</span>
            <span>Reference</span>
          </div>
          <div class="flex-between font-bold mt-1">
            <span>${OMUtils.escapeHTML(clientName)}</span>
            <span class="mono text-gold">${OMUtils.escapeHTML(inv)}</span>
          </div>
          <div class="text-xs mt-2" style="color:#9CA3AF;">${OMUtils.escapeHTML(note)}</div>
          <div class="mono font-bold text-gold" style="font-size:1.85rem;margin-top:0.5rem;">
            ${OMUtils.formatINR(amtPaise, true)}
          </div>
        </div>

        <div class="text-center mb-3">
          <div id="public-qr-box" class="qr-box-wrap"></div>
          <div class="text-xs mt-2" style="color:#9CA3AF;">Scan with GPay, PhonePe, Paytm, BHIM or any UPI App</div>
          <div class="mono text-sm font-bold mt-1" style="color:#FFFFFF;">UPI ID: ${OMUtils.escapeHTML(upiId)}</div>
        </div>

        <div class="grid-2 mb-3" style="gap:0.6rem;">
          <a href="${upiUri}" class="btn btn-gold">Pay Now via UPI App</a>
          <button type="button" id="pub-copy-upi" class="btn btn-outline" style="color:#FFF;border-color:#2D3442;">Copy UPI ID</button>
        </div>

        <!-- UTR Submission Form -->
        <form id="pub-utr-form" style="background:#0B0D12;border:1px solid #252B35;border-radius:10px;padding:0.9rem;margin-bottom:0.9rem;">
          <label for="pub-utr-input" style="color:#D1D5DB;">Already paid? Submit 12-digit UPI UTR / Reference Number:</label>
          <div class="flex gap-1 mt-1">
            <input type="text" id="pub-utr-input" class="input" style="background:#141821;color:#FFF;border-color:#2D3442;" placeholder="Enter UTR number" required />
            <button type="submit" class="btn btn-emerald btn-sm">Submit UTR</button>
          </div>
          <div id="pub-utr-msg" class="text-xs mt-1 text-emerald"></div>
        </form>

        ${wa ? `
          <a href="${OMUtils.buildWhatsAppURL(wa, `Hi ${studio}, I have initiated payment of ${OMUtils.formatINR(amtPaise)} for Ref: ${inv}.`)}"
             target="_blank" rel="noopener" class="btn btn-whatsapp btn-block">
            Contact ${OMUtils.escapeHTML(studio)} on WhatsApp
          </a>
        ` : ''}
      </div>
    `;

    OMUtils.renderQRCode(container.querySelector('#public-qr-box'), upiUri, 180);

    container.querySelector('#pub-copy-upi').addEventListener('click', () => {
      navigator.clipboard?.writeText(upiId);
      alert(`UPI ID copied: ${upiId}`);
    });

    container.querySelector('#pub-utr-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const utr = container.querySelector('#pub-utr-input').value.trim();
      if (!utr) return;

      // Record UTR submission locally if same browser, and provide WhatsApp confirmation link
      if (reqId) {
        const found = s.paymentRequests.find((r) => r.id === reqId);
        if (found && found.status !== 'Verified / received') {
          found.submittedUtr = utr;
          found.status = 'UTR submitted';
          OMDB.logAudit('PUBLIC_UTR_SUBMITTED', `Client submitted UTR ${utr} for ${inv} (Awaiting bank verification)`);
          OMDB.save(false);
        }
      }

      const msgEl = container.querySelector('#pub-utr-msg');
      msgEl.textContent = `UTR "${utr}" recorded for verification. Payment will be marked verified once confirmed against bank statement.`;
      if (wa) {
        const confirmWa = OMUtils.buildWhatsAppURL(wa, `Payment UTR Submitted for ${inv}\nClient: ${clientName}\nAmount: ${OMUtils.formatINR(amtPaise)}\nUTR: ${utr}`);
        window.open(confirmWa, '_blank', 'noopener');
      }
    });
  }

  return { render, renderPublicPortal };
})();

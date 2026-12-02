/* ==========================================================================
   OM PICTURES — FINANCE & OM PAY UNIFIED WORKSPACE
   Ledger, Precision Paise Accounting, Search/Filters, CSV Export, Audit Trail,
   and Embedded OM PAY Direct UPI Engine.
   ========================================================================== */
window.OMFinance = (() => {
  'use strict';

  let activeTab = 'ledger'; // 'ledger' | 'ompay' | 'audit'
  let filters = { search: '', type: 'all', method: 'all', from: '', to: '' };

  function render(container) {
    const s = OMDB.getState();
    const fin = OMDB.getFinancialSummary();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Finance Ledger & OM PAY</h1>
          <p class="page-subtitle">Integer-paise accounting, verified collections, expenses & direct UPI payment engine</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button type="button" class="btn btn-gold btn-sm" id="btn-new-tx">+ Record Transaction</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-export-csv">↓ Export Ledger CSV</button>
        </div>
      </div>

      <!-- Summary Strip -->
      <div class="grid-4 mb-3">
        <div class="kpi-card">
          <span class="kpi-label">Total Verified Collected</span>
          <span class="kpi-value text-emerald">${OMUtils.formatINR(fin.verifiedIncomePaise)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Total Expenses</span>
          <span class="kpi-value text-crimson">${OMUtils.formatINR(fin.totalExpensesPaise)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Net Cash in Hand</span>
          <span class="kpi-value text-gold">${OMUtils.formatINR(fin.netCashPaise)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Receivables</span>
          <span class="kpi-value">${OMUtils.formatINR(fin.pendingReceivablesPaise)}</span>
        </div>
      </div>

      <!-- Sub-navigation Tabs -->
      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'ledger' ? 'active' : ''}" data-ftab="ledger">Transaction Ledger (${s.transactions.filter(t => !t.voided).length})</button>
        <button type="button" class="tab-btn ${activeTab === 'ompay' ? 'active' : ''}" data-ftab="ompay">OM PAY — Direct UPI & Checkout (${s.paymentRequests.length})</button>
        <button type="button" class="tab-btn ${activeTab === 'audit' ? 'active' : ''}" data-ftab="audit">Payment & Financial Audit Trail (${s.auditLog.length})</button>
      </div>

      <div id="finance-tab-body"></div>
    `;

    container.querySelectorAll('[data-ftab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ftab;
        render(container);
      });
    });

    container.querySelector('#btn-new-tx').addEventListener('click', () => openTxModal());
    container.querySelector('#btn-export-csv').addEventListener('click', exportTransactionsCSV);

    const tabBody = container.querySelector('#finance-tab-body');
    if (activeTab === 'ledger') {
      renderLedgerTab(tabBody);
    } else if (activeTab === 'ompay') {
      window.OMPay.render(tabBody);
    } else {
      renderAuditTab(tabBody);
    }
  }

  function renderLedgerTab(el) {
    const s = OMDB.getState();
    const filtered = s.transactions.filter((tx) => {
      if (tx.voided) return false;
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      if (filters.method !== 'all' && tx.method !== filters.method) return false;
      if (filters.from && tx.date < filters.from) return false;
      if (filters.to && tx.date > filters.to) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = `${tx.partyOrCategory} ${tx.reference} ${tx.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const filteredIn = filtered
      .filter((t) => t.type === 'payment_received' && t.status === 'verified')
      .reduce((a, b) => a + b.amountPaise, 0);
    const filteredOut = filtered
      .filter((t) => t.type === 'expense')
      .reduce((a, b) => a + b.amountPaise, 0);

    el.innerHTML = `
      <div class="card mb-3">
        <div class="form-grid" style="grid-template-columns: 2fr 1fr 1fr 1fr 1fr;">
          <input type="search" id="tx-search" class="input" placeholder="Search client, category, UTR or note..." value="${OMUtils.escapeHTML(filters.search)}" />
          <select id="tx-filter-type" class="input">
            <option value="all" ${filters.type === 'all' ? 'selected' : ''}>All Types</option>
            <option value="payment_received" ${filters.type === 'payment_received' ? 'selected' : ''}>Payment Received</option>
            <option value="expense" ${filters.type === 'expense' ? 'selected' : ''}>Business Expense</option>
            <option value="refund" ${filters.type === 'refund' ? 'selected' : ''}>Refund</option>
            <option value="adjustment" ${filters.type === 'adjustment' ? 'selected' : ''}>Adjustment</option>
          </select>
          <select id="tx-filter-method" class="input">
            <option value="all" ${filters.method === 'all' ? 'selected' : ''}>All Methods</option>
            <option value="UPI" ${filters.method === 'UPI' ? 'selected' : ''}>UPI</option>
            <option value="Cash" ${filters.method === 'Cash' ? 'selected' : ''}>Cash</option>
            <option value="Bank transfer" ${filters.method === 'Bank transfer' ? 'selected' : ''}>Bank Transfer</option>
            <option value="Other" ${filters.method === 'Other' ? 'selected' : ''}>Other</option>
          </select>
          <input type="date" id="tx-filter-from" class="input" value="${filters.from}" title="From Date" />
          <input type="date" id="tx-filter-to" class="input" value="${filters.to}" title="To Date" />
        </div>
        <div class="flex-between mt-2 text-xs text-muted">
          <span>Showing <strong>${filtered.length}</strong> entries</span>
          <span>Filtered Verified Inflow: <strong class="text-emerald mono">${OMUtils.formatINR(filteredIn)}</strong> • Filtered Expenses: <strong class="text-crimson mono">${OMUtils.formatINR(filteredOut)}</strong></span>
        </div>
      </div>

      <div class="table-wrap card" style="padding:0;">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Client / Category</th>
              <th>Method & Ref</th>
              <th>Status</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0
              ? `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No financial transactions match your filter. Click "+ Record Transaction" to log verified payments or studio expenses.</td></tr>`
              : filtered.map((tx) => {
                  const typeLabels = {
                    payment_received: '<span class="pill pill-emerald">Payment Received</span>',
                    expense: '<span class="pill pill-crimson">Business Expense</span>',
                    refund: '<span class="pill pill-gold">Refund</span>',
                    adjustment: '<span class="pill pill-neutral">Adjustment</span>'
                  };
                  const statusPill = tx.status === 'verified'
                    ? '<span class="pill pill-emerald">Verified</span>'
                    : `<span class="pill pill-gold">${OMUtils.escapeHTML(tx.status)}</span>`;
                  return `
                    <tr>
                      <td class="mono text-xs">${OMUtils.formatDisplayDate(tx.date)}</td>
                      <td>${typeLabels[tx.type] || tx.type}</td>
                      <td>
                        <div class="font-bold">${OMUtils.escapeHTML(tx.partyOrCategory)}</div>
                        ${tx.notes ? `<div class="text-xs text-muted">${OMUtils.escapeHTML(tx.notes)}</div>` : ''}
                      </td>
                      <td>
                        <div class="text-sm">${OMUtils.escapeHTML(tx.method)}</div>
                        <div class="mono text-xs text-muted">${OMUtils.escapeHTML(tx.reference || '—')}</div>
                      </td>
                      <td>${statusPill}</td>
                      <td class="mono font-bold ${tx.type === 'expense' || tx.type === 'refund' ? 'text-crimson' : 'text-emerald'}">
                        ${tx.type === 'expense' || tx.type === 'refund' ? '-' : '+'}${OMUtils.formatINR(tx.amountPaise)}
                      </td>
                      <td>
                        <div class="flex gap-1">
                          <button type="button" class="btn btn-outline btn-sm" data-edit-tx="${tx.id}">Edit</button>
                          <button type="button" class="btn btn-crimson btn-sm" data-del-tx="${tx.id}">Void</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')
            }
          </tbody>
        </table>
      </div>
    `;

    el.querySelector('#tx-search').addEventListener('input', OMUtils.debounce((e) => {
      filters.search = e.target.value;
      renderLedgerTab(el);
    }, 200));

    el.querySelector('#tx-filter-type').addEventListener('change', (e) => { filters.type = e.target.value; renderLedgerTab(el); });
    el.querySelector('#tx-filter-method').addEventListener('change', (e) => { filters.method = e.target.value; renderLedgerTab(el); });
    el.querySelector('#tx-filter-from').addEventListener('change', (e) => { filters.from = e.target.value; renderLedgerTab(el); });
    el.querySelector('#tx-filter-to').addEventListener('change', (e) => { filters.to = e.target.value; renderLedgerTab(el); });

    el.querySelectorAll('[data-edit-tx]').forEach((btn) => {
      btn.addEventListener('click', () => openTxModal(btn.dataset.editTx));
    });

    el.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tx = s.transactions.find((t) => t.id === btn.dataset.delTx);
        if (!tx) return;
        if (confirm(`Void this ${OMUtils.formatINR(tx.amountPaise)} transaction (${tx.partyOrCategory})? Audit log will preserve history.`)) {
          tx.voided = true;
          tx.voidedAt = new Date().toISOString();
          if (tx.projectId) OMDB.syncProjectFinancials(tx.projectId);
          OMDB.logAudit('TRANSACTION_VOIDED', `Voided ${OMUtils.formatINR(tx.amountPaise)} (${tx.partyOrCategory})`);
          OMDB.save();
          OMApp.toast('Transaction voided & balances recalculated.', 'success');
        }
      });
    });
  }

  function renderAuditTab(el) {
    const s = OMDB.getState();
    el.innerHTML = `
      <div class="card">
        <h3 style="margin-top:0;">System & Financial Audit Trail</h3>
        <p class="text-sm text-muted">Immutable chronological log of payment verifications, target edits, voids, and backups.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Timestamp</th><th>Action</th><th>Details</th></tr>
            </thead>
            <tbody>
              ${s.auditLog.length === 0
                ? '<tr><td colspan="3" class="text-center text-muted">No audit events recorded yet.</td></tr>'
                : s.auditLog.map((a) => `
                  <tr>
                    <td class="mono text-xs">${new Date(a.timestamp).toLocaleString('en-IN')}</td>
                    <td><span class="pill pill-gold">${OMUtils.escapeHTML(a.action)}</span></td>
                    <td class="text-sm">${OMUtils.escapeHTML(a.details)}</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openTxModal(editId = null) {
    const s = OMDB.getState();
    const existing = editId ? s.transactions.find((t) => t.id === editId) : null;

    OMApp.openModal(existing ? 'Edit Financial Transaction' : 'Record Financial Transaction', `
      <form id="tx-form" class="form-grid">
        <div class="form-group">
          <label for="tx-type">Transaction Type</label>
          <select id="tx-type" class="input" required>
            <option value="payment_received" ${existing?.type === 'payment_received' ? 'selected' : ''}>Payment Received</option>
            <option value="expense" ${existing?.type === 'expense' ? 'selected' : ''}>Business Expense</option>
            <option value="refund" ${existing?.type === 'refund' ? 'selected' : ''}>Refund</option>
            <option value="adjustment" ${existing?.type === 'adjustment' ? 'selected' : ''}>Other Financial Adjustment</option>
          </select>
        </div>
        <div class="form-group">
          <label for="tx-amount">Amount (₹)</label>
          <input type="number" step="0.01" min="0.01" id="tx-amount" class="input" value="${existing ? (existing.amountPaise / 100).toFixed(2) : ''}" required />
        </div>
        <div class="form-group">
          <label for="tx-party">Client Name or Expense Category</label>
          <input type="text" id="tx-party" class="input" list="client-party-list" value="${OMUtils.escapeHTML(existing?.partyOrCategory || '')}" placeholder="e.g. Sarkars Gym or Software / Travel" required />
          <datalist id="client-party-list">
            ${s.clients.map((c) => `<option value="${OMUtils.escapeHTML(c.businessName || c.name)}"></option>`).join('')}
          </datalist>
        </div>
        <div class="form-group">
          <label for="tx-date">Date</label>
          <input type="date" id="tx-date" class="input" value="${existing?.date || OMUtils.todayISO()}" required />
        </div>
        <div class="form-group">
          <label for="tx-method">Payment Method</label>
          <select id="tx-method" class="input">
            <option value="UPI" ${existing?.method === 'UPI' ? 'selected' : ''}>UPI</option>
            <option value="Cash" ${existing?.method === 'Cash' ? 'selected' : ''}>Cash</option>
            <option value="Bank transfer" ${existing?.method === 'Bank transfer' ? 'selected' : ''}>Bank transfer</option>
            <option value="Other" ${existing?.method === 'Other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
        <div class="form-group">
          <label for="tx-status">Verification Status</label>
          <select id="tx-status" class="input">
            <option value="verified" ${!existing || existing.status === 'verified' ? 'selected' : ''}>Verified / Settled</option>
            <option value="pending" ${existing?.status === 'pending' ? 'selected' : ''}>Pending (Excluded from collected income)</option>
          </select>
        </div>
        <div class="form-group">
          <label for="tx-invoice">Link to Invoice (Optional)</label>
          <select id="tx-invoice" class="input">
            <option value="">— None —</option>
            ${s.invoices.map((inv) => `<option value="${inv.id}" ${existing?.invoiceId === inv.id ? 'selected' : ''}>${OMUtils.escapeHTML(inv.invoiceNumber)} (${OMUtils.escapeHTML(inv.clientName)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="tx-project">Link to Project (Optional)</label>
          <select id="tx-project" class="input">
            <option value="">— None —</option>
            ${s.projects.map((p) => `<option value="${p.id}" ${existing?.projectId === p.id ? 'selected' : ''}>${OMUtils.escapeHTML(p.title)} (${OMUtils.escapeHTML(p.businessName || p.clientName)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="tx-ref">UTR / Reference Number</label>
          <input type="text" id="tx-ref" class="input" value="${OMUtils.escapeHTML(existing?.reference || '')}" placeholder="12-digit UTR or receipt ID" />
        </div>
        <div class="form-group">
          <label for="tx-notes">Notes</label>
          <input type="text" id="tx-notes" class="input" value="${OMUtils.escapeHTML(existing?.notes || '')}" placeholder="Optional context" />
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">${existing ? 'Update Transaction' : 'Save Transaction'}</button>
        </div>
      </form>
    `);

    document.getElementById('tx-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amountPaise = OMUtils.toPaise(document.getElementById('tx-amount').value);
      if (amountPaise <= 0) {
        OMApp.toast('Amount must be greater than ₹0.', 'error');
        return;
      }

      const data = {
        type: document.getElementById('tx-type').value,
        amountPaise,
        partyOrCategory: document.getElementById('tx-party').value.trim(),
        date: document.getElementById('tx-date').value,
        method: document.getElementById('tx-method').value,
        status: document.getElementById('tx-status').value,
        invoiceId: document.getElementById('tx-invoice').value,
        projectId: document.getElementById('tx-project').value,
        reference: document.getElementById('tx-ref').value.trim(),
        notes: document.getElementById('tx-notes').value.trim()
      };

      if (existing) {
        const oldStatus = existing.status;
        Object.assign(existing, data);
        if (existing.projectId) OMDB.syncProjectFinancials(existing.projectId);
        if (oldStatus !== data.status) {
          OMDB.logAudit('TX_STATUS_CHANGED', `${existing.partyOrCategory}: ${oldStatus} -> ${data.status} (${OMUtils.formatINR(amountPaise)})`);
        } else {
          OMDB.logAudit('TX_EDITED', `Updated ${existing.partyOrCategory} (${OMUtils.formatINR(amountPaise)})`);
        }
      } else {
        const newTx = {
          id: OMUtils.uid('txn'),
          ...data,
          voided: false,
          createdAt: new Date().toISOString()
        };
        s.transactions.unshift(newTx);
        if (newTx.projectId) OMDB.syncProjectFinancials(newTx.projectId);
        OMDB.logAudit('TX_CREATED', `${newTx.type}: ${OMUtils.formatINR(amountPaise)} — ${newTx.partyOrCategory} [${newTx.status}]`);
      }

      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Financial ledger updated.', 'success');
    });
  }

  function exportTransactionsCSV() {
    const s = OMDB.getState();
    const rows = [['ID', 'Date', 'Type', 'Client/Category', 'Method', 'Reference', 'Status', 'Amount (INR)', 'Notes']];
    s.transactions.filter((t) => !t.voided).forEach((t) => {
      rows.push([
        t.id,
        t.date,
        t.type,
        `"${(t.partyOrCategory || '').replace(/"/g, '""')}"`,
        t.method,
        `"${(t.reference || '').replace(/"/g, '""')}"`,
        t.status,
        (t.amountPaise / 100).toFixed(2),
        `"${(t.notes || '').replace(/"/g, '""')}"`
      ]);
    });
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `om-pictures-finance-ledger-${OMUtils.todayISO()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    OMApp.toast('Finance Ledger CSV exported.', 'success');
  }

  return { render, openTxModal };
})();

/* ==========================================================================
   OM PICTURES — DEALS & PROJECT MANAGEMENT PIPELINE
   7-Stage Deal Flow, Verified Payment Linking & Pending Balance Synchronization
   ========================================================================== */
window.OMProjects = (() => {
  'use strict';

  const STAGES = ['Lead', 'Quote/Demo Sent', 'Advance Paid', 'In Work', 'Delivered', 'Closed', 'Lost'];

  function render(container) {
    const s = OMDB.getState();
    s.projects.forEach((p) => OMDB.syncProjectFinancials(p.id));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Deals & Project Pipeline</h1>
          <p class="page-subtitle">Track active client deliveries, milestone advances & verified pending balances</p>
        </div>
        <button type="button" class="btn btn-gold btn-sm" id="btn-new-project">+ Create Project / Deal</button>
      </div>

      <div class="table-wrap card" style="padding:0;">
        <table>
          <thead>
            <tr>
              <th>Project & Client</th>
              <th>Stage</th>
              <th>Timeline</th>
              <th>Deal Value</th>
              <th>Verified Paid</th>
              <th>Pending Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${s.projects.length === 0
              ? '<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No projects or deals created yet. Click "+ Create Project / Deal" to start tracking delivery.</td></tr>'
              : s.projects.map((p) => `
                <tr>
                  <td>
                    <div class="font-bold">${OMUtils.escapeHTML(p.title)}</div>
                    <div class="text-xs text-muted">${OMUtils.escapeHTML(p.businessName || p.clientName)} • ${OMUtils.escapeHTML(p.service)}</div>
                  </td>
                  <td>
                    <select class="input" style="padding:0.3rem 0.5rem;font-size:0.8rem;width:auto;" data-proj-stage="${p.id}">
                      ${STAGES.map((st) => `<option value="${st}" ${p.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                  <td class="mono text-xs">
                    <div>Start: ${OMUtils.formatDisplayDate(p.startDate)}</div>
                    <div>Due: ${OMUtils.formatDisplayDate(p.dueDate)}</div>
                  </td>
                  <td class="mono font-bold">${OMUtils.formatINR(p.valuePaise)}</td>
                  <td class="mono text-emerald font-bold">${OMUtils.formatINR(p.receivedPaise)}</td>
                  <td class="mono font-bold ${p.pendingPaise > 0 ? 'text-gold' : 'text-emerald'}">${OMUtils.formatINR(p.pendingPaise)}</td>
                  <td>
                    <div class="flex gap-1 flex-wrap">
                      <button type="button" class="btn btn-emerald btn-sm" data-proj-pay="${p.id}">+ Verified Pay</button>
                      <button type="button" class="btn btn-outline btn-sm" data-proj-rem="${p.id}">+ Reminder</button>
                      <button type="button" class="btn btn-outline btn-sm" data-edit-proj="${p.id}">Edit</button>
                      <button type="button" class="btn btn-crimson btn-sm" data-del-proj="${p.id}">Del</button>
                    </div>
                  </td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    `;

    container.querySelector('#btn-new-project').addEventListener('click', () => openProjectModal());

    container.querySelectorAll('[data-proj-stage]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const p = s.projects.find((x) => x.id === sel.dataset.projStage);
        if (p) {
          p.stage = sel.value;
          OMDB.logAudit('PROJECT_STAGE_CHANGED', `${p.title} -> ${p.stage}`);
          OMDB.save();
          OMApp.toast(`Project moved to ${p.stage}.`, 'success');
        }
      });
    });

    container.querySelectorAll('[data-proj-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = s.projects.find((x) => x.id === btn.dataset.projPay);
        if (!p) return;
        OMApp.openModal(`Record Verified Payment — ${p.title}`, `
          <form id="proj-pay-form" class="form-grid">
            <div class="form-group">
              <label>Verified Amount Received (₹)</label>
              <input type="number" step="0.01" min="1" id="pp-amt" class="input" value="${(p.pendingPaise / 100).toFixed(2)}" required />
            </div>
            <div class="form-group">
              <label>Method</label>
              <select id="pp-method" class="input">
                <option value="UPI">UPI</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div class="form-group">
              <label>UTR / Bank Reference</label>
              <input type="text" id="pp-ref" class="input" placeholder="12-digit UTR" required />
            </div>
            <div class="form-group">
              <label>Date</label>
              <input type="date" id="pp-date" class="input" value="${OMUtils.todayISO()}" required />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-emerald btn-block">Post Verified Payment to Project & Ledger</button>
            </div>
          </form>
        `);
        document.getElementById('proj-pay-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const amtPaise = OMUtils.toPaise(document.getElementById('pp-amt').value);
          OMDB.recordVerifiedPayment({
            amountPaise: amtPaise,
            clientId: p.clientId,
            clientName: p.businessName || p.clientName,
            projectId: p.id,
            invoiceId: p.invoiceId,
            method: document.getElementById('pp-method').value,
            reference: document.getElementById('pp-ref').value.trim(),
            date: document.getElementById('pp-date').value,
            notes: `Project payment: ${p.title}`
          });
          OMApp.closeModal();
          OMApp.toast('Verified payment recorded & project balance updated.', 'success');
        });
      });
    });

    container.querySelectorAll('[data-proj-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = s.projects.find((x) => x.id === btn.dataset.projRem);
        if (!p) return;
        s.reminders.unshift({
          id: OMUtils.uid('rem'),
          title: `Deliver / Follow up: ${p.title}`,
          description: `Client: ${p.businessName || p.clientName} | Pending: ${OMUtils.formatINR(p.pendingPaise)}`,
          category: 'Project delivery',
          date: p.dueDate || OMUtils.todayISO(),
          time: '18:00',
          priority: 'High',
          status: 'pending',
          linkedId: p.id
        });
        OMDB.save();
        OMApp.toast('Delivery reminder scheduled.', 'success');
      });
    });

    container.querySelectorAll('[data-edit-proj]').forEach((b) => b.addEventListener('click', () => openProjectModal(b.dataset.editProj)));
    container.querySelectorAll('[data-del-proj]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = s.projects.find((x) => x.id === b.dataset.delProj);
        if (p && confirm(`Delete project "${p.title}"?`)) {
          s.projects = s.projects.filter((x) => x.id !== p.id);
          OMDB.save();
          OMApp.toast('Project deleted.', 'success');
        }
      });
    });
  }

  function openProjectModal(editId = null) {
    const s = OMDB.getState();
    const p = editId ? s.projects.find((x) => x.id === editId) : null;

    OMApp.openModal(p ? 'Edit Project' : 'Create Project / Deal', `
      <form id="project-form" class="form-grid">
        <div class="form-group">
          <label>Select Client (Autofill)</label>
          <select id="pj-client-sel" class="input">
            <option value="">— Manual / New —</option>
            ${s.clients.map((c) => `<option value="${c.id}" ${p?.clientId === c.id ? 'selected' : ''}>${OMUtils.escapeHTML(c.name)} (${OMUtils.escapeHTML(c.businessName || '')})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Pipeline Stage</label>
          <select id="pj-stage" class="input">
            ${STAGES.map((st) => `<option value="${st}" ${p?.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Client Name *</label>
          <input type="text" id="pj-cname" class="input" value="${OMUtils.escapeHTML(p?.clientName || '')}" required />
        </div>
        <div class="form-group">
          <label>Business Name</label>
          <input type="text" id="pj-bname" class="input" value="${OMUtils.escapeHTML(p?.businessName || '')}" />
        </div>
        <div class="form-group">
          <label>Project Title *</label>
          <input type="text" id="pj-title" class="input" value="${OMUtils.escapeHTML(p?.title || '')}" placeholder="e.g. 3D Gym Website + Owner Panel" required />
        </div>
        <div class="form-group">
          <label>Service Category</label>
          <input type="text" id="pj-service" class="input" value="${OMUtils.escapeHTML(p?.service || 'Website Building')}" />
        </div>
        <div class="form-group">
          <label>Total Deal Value (₹) *</label>
          <input type="number" step="0.01" min="0" id="pj-val" class="input" value="${p ? (p.valuePaise / 100).toFixed(2) : ''}" required />
        </div>
        <div class="form-group">
          <label>Link Invoice (Optional)</label>
          <select id="pj-inv" class="input">
            <option value="">— None —</option>
            ${s.invoices.map((i) => `<option value="${i.id}" ${p?.invoiceId === i.id ? 'selected' : ''}>${OMUtils.escapeHTML(i.invoiceNumber)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Start Date</label>
          <input type="date" id="pj-start" class="input" value="${p?.startDate || OMUtils.todayISO()}" />
        </div>
        <div class="form-group">
          <label>Due Date</label>
          <input type="date" id="pj-due" class="input" value="${p?.dueDate || ''}" />
        </div>
        <div class="form-group full">
          <label>Delivery Notes</label>
          <textarea id="pj-notes" rows="2" class="input">${OMUtils.escapeHTML(p?.deliveryNotes || '')}</textarea>
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">${p ? 'Save Project' : 'Create Project'}</button>
        </div>
      </form>
    `);

    document.getElementById('pj-client-sel').addEventListener('change', (e) => {
      const c = s.clients.find((x) => x.id === e.target.value);
      if (!c) return;
      document.getElementById('pj-cname').value = c.name;
      document.getElementById('pj-bname').value = c.businessName;
    });

    document.getElementById('project-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const valPaise = OMUtils.toPaise(document.getElementById('pj-val').value);
      const data = {
        clientId: document.getElementById('pj-client-sel').value,
        stage: document.getElementById('pj-stage').value,
        clientName: document.getElementById('pj-cname').value.trim(),
        businessName: document.getElementById('pj-bname').value.trim(),
        title: document.getElementById('pj-title').value.trim(),
        service: document.getElementById('pj-service').value.trim(),
        valuePaise: valPaise,
        invoiceId: document.getElementById('pj-inv').value,
        startDate: document.getElementById('pj-start').value,
        dueDate: document.getElementById('pj-due').value,
        deliveryNotes: document.getElementById('pj-notes').value.trim()
      };
      if (p) {
        Object.assign(p, data);
        OMDB.syncProjectFinancials(p.id);
      } else {
        const newProj = {
          id: OMUtils.uid('prj'),
          ...data,
          receivedPaise: 0,
          pendingPaise: valPaise,
          createdAt: new Date().toISOString()
        };
        s.projects.unshift(newProj);
      }
      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Project saved.', 'success');
    });
  }

  return { render };
})();

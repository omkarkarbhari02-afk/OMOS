/* ==========================================================================
   OM PICTURES — CLIENT DATABASE MODULE
   Central directory linked to Projects, Invoices, Payments & Outstanding Balances
   ========================================================================== */
window.OMClients = (() => {
  'use strict';

  let searchQ = '';

  function render(container) {
    const s = OMDB.getState();
    const filtered = s.clients.filter((c) => {
      if (!searchQ) return true;
      const hay = `${c.name} ${c.businessName} ${c.phone} ${c.whatsapp} ${c.email} ${c.serviceType}`.toLowerCase();
      return hay.includes(searchQ.toLowerCase());
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Clients Database</h1>
          <p class="page-subtitle">Central directory with linked projects, invoices, verified payments & balances</p>
        </div>
        <button type="button" class="btn btn-gold btn-sm" id="btn-add-client">+ Add Client</button>
      </div>

      <div class="card mb-3">
        <input type="search" id="client-search" class="input" placeholder="Search by client name, business, phone, email or service..." value="${OMUtils.escapeHTML(searchQ)}" />
      </div>

      <div class="table-wrap card" style="padding:0;">
        <table>
          <thead>
            <tr>
              <th>Client & Business</th>
              <th>Contact</th>
              <th>Service Type</th>
              <th>Projects / Invoices</th>
              <th>Verified Paid</th>
              <th>Outstanding Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0
              ? '<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No clients found. Add your first client to autofill invoices, quotations & projects.</td></tr>'
              : filtered.map((c) => {
                  const linkedProjects = s.projects.filter((p) => p.clientId === c.id);
                  const linkedInvoices = s.invoices.filter((i) => i.clientId === c.id && i.status !== 'cancelled');
                  let paidPaise = 0;
                  let duePaise = 0;
                  linkedInvoices.forEach((inv) => {
                    const t = OMDB.computeInvoiceTotals(inv);
                    paidPaise += t.totalPaidPaise;
                    duePaise += t.balanceDuePaise;
                  });
                  return `
                    <tr>
                      <td>
                        <div class="font-bold">${OMUtils.escapeHTML(c.name)}</div>
                        <div class="text-xs text-muted">${OMUtils.escapeHTML(c.businessName || 'Independent')}</div>
                      </td>
                      <td class="text-xs">
                        <div>${OMUtils.escapeHTML(c.whatsapp || c.phone || '—')}</div>
                        <div class="text-muted">${OMUtils.escapeHTML(c.email || '')}</div>
                      </td>
                      <td><span class="pill pill-gold">${OMUtils.escapeHTML(c.serviceType || 'General')}</span></td>
                      <td class="mono text-xs">${linkedProjects.length} Proj • ${linkedInvoices.length} Inv</td>
                      <td class="mono text-emerald font-bold">${OMUtils.formatINR(paidPaise)}</td>
                      <td class="mono font-bold ${duePaise > 0 ? 'text-gold' : 'text-muted'}">${OMUtils.formatINR(duePaise)}</td>
                      <td>
                        <div class="flex gap-1">
                          <button type="button" class="btn btn-outline btn-sm" data-view-client="${c.id}">History</button>
                          <button type="button" class="btn btn-outline btn-sm" data-edit-client="${c.id}">Edit</button>
                          <button type="button" class="btn btn-crimson btn-sm" data-del-client="${c.id}">Del</button>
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

    container.querySelector('#client-search').addEventListener('input', OMUtils.debounce((e) => {
      searchQ = e.target.value;
      render(container);
    }, 200));

    container.querySelector('#btn-add-client').addEventListener('click', () => openClientModal());
    container.querySelectorAll('[data-edit-client]').forEach((b) => b.addEventListener('click', () => openClientModal(b.dataset.editClient)));
    container.querySelectorAll('[data-view-client]').forEach((b) => b.addEventListener('click', () => openClientHistoryModal(b.dataset.viewClient)));
    container.querySelectorAll('[data-del-client]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = s.clients.find((x) => x.id === b.dataset.delClient);
        if (c && confirm(`Delete client "${c.name}"? Existing financial records will remain intact.`)) {
          s.clients = s.clients.filter((x) => x.id !== c.id);
          OMDB.save();
          OMApp.toast('Client removed.', 'success');
        }
      });
    });
  }

  function openClientModal(editId = null) {
    const s = OMDB.getState();
    const c = editId ? s.clients.find((x) => x.id === editId) : null;

    OMApp.openModal(c ? 'Edit Client' : 'Add New Client', `
      <form id="client-form" class="form-grid">
        <div class="form-group">
          <label>Client Full Name *</label>
          <input type="text" id="cl-name" class="input" value="${OMUtils.escapeHTML(c?.name || '')}" required />
        </div>
        <div class="form-group">
          <label>Business / Brand Name</label>
          <input type="text" id="cl-biz" class="input" value="${OMUtils.escapeHTML(c?.businessName || '')}" />
        </div>
        <div class="form-group">
          <label>Phone Number</label>
          <input type="tel" id="cl-phone" class="input" value="${OMUtils.escapeHTML(c?.phone || '')}" />
        </div>
        <div class="form-group">
          <label>WhatsApp Number</label>
          <input type="tel" id="cl-wa" class="input" value="${OMUtils.escapeHTML(c?.whatsapp || '')}" />
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="cl-email" class="input" value="${OMUtils.escapeHTML(c?.email || '')}" />
        </div>
        <div class="form-group">
          <label>Primary Service Type</label>
          <select id="cl-service" class="input">
            <option value="Website Building" ${c?.serviceType === 'Website Building' ? 'selected' : ''}>Website Building</option>
            <option value="Website Redesign" ${c?.serviceType === 'Website Redesign' ? 'selected' : ''}>Website Redesign</option>
            <option value="Video Editing" ${c?.serviceType === 'Video Editing' ? 'selected' : ''}>Video Editing</option>
            <option value="Reels & Social Media" ${c?.serviceType === 'Reels & Social Media' ? 'selected' : ''}>Reels & Social Media</option>
            <option value="Full Brand Package" ${c?.serviceType === 'Full Brand Package' ? 'selected' : ''}>Full Brand Package</option>
          </select>
        </div>
        <div class="form-group full">
          <label>City / Address</label>
          <input type="text" id="cl-addr" class="input" value="${OMUtils.escapeHTML(c?.address || '')}" />
        </div>
        <div class="form-group full">
          <label>Notes</label>
          <textarea id="cl-notes" rows="2" class="input">${OMUtils.escapeHTML(c?.notes || '')}</textarea>
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">${c ? 'Save Changes' : 'Add Client'}</button>
        </div>
      </form>
    `);

    document.getElementById('client-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('cl-name').value.trim(),
        businessName: document.getElementById('cl-biz').value.trim(),
        phone: document.getElementById('cl-phone').value.trim(),
        whatsapp: document.getElementById('cl-wa').value.trim(),
        email: document.getElementById('cl-email').value.trim(),
        serviceType: document.getElementById('cl-service').value,
        address: document.getElementById('cl-addr').value.trim(),
        notes: document.getElementById('cl-notes').value.trim()
      };
      if (c) {
        Object.assign(c, payload);
      } else {
        s.clients.unshift({ id: OMUtils.uid('cli'), ...payload, createdAt: new Date().toISOString() });
      }
      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Client saved.', 'success');
    });
  }

  function openClientHistoryModal(clientId) {
    const s = OMDB.getState();
    const c = s.clients.find((x) => x.id === clientId);
    if (!c) return;
    const projs = s.projects.filter((p) => p.clientId === c.id);
    const invs = s.invoices.filter((i) => i.clientId === c.id);

    OMApp.openModal(`Client 360° — ${c.name}`, `
      <div class="mb-2">
        <strong>${OMUtils.escapeHTML(c.businessName || 'Independent Client')}</strong> • ${OMUtils.escapeHTML(c.whatsapp || c.phone || 'No phone')} • ${OMUtils.escapeHTML(c.email || 'No email')}
        ${c.notes ? `<p class="text-xs text-muted mt-1">${OMUtils.escapeHTML(c.notes)}</p>` : ''}
      </div>
      <h4 class="text-gold mb-1">Linked Projects (${projs.length})</h4>
      <div class="mb-2 text-sm">
        ${projs.length === 0 ? '<span class="text-muted">No projects linked yet.</span>' : projs.map((p) => `
          <div class="flex-between" style="padding:0.4rem 0;border-bottom:1px solid var(--border-color);">
            <span>${OMUtils.escapeHTML(p.title)} <span class="pill pill-gold">${p.stage}</span></span>
            <span class="mono">${OMUtils.formatINR(p.valuePaise)}</span>
          </div>
        `).join('')}
      </div>
      <h4 class="text-gold mb-1">Linked Invoices (${invs.length})</h4>
      <div class="text-sm">
        ${invs.length === 0 ? '<span class="text-muted">No invoices linked yet.</span>' : invs.map((i) => {
          const t = OMDB.computeInvoiceTotals(i);
          return `
            <div class="flex-between" style="padding:0.4rem 0;border-bottom:1px solid var(--border-color);">
              <span class="mono">${OMUtils.escapeHTML(i.invoiceNumber)}</span>
              <span>Total: ${OMUtils.formatINR(t.totalPaise)} • Due: <strong class="text-gold">${OMUtils.formatINR(t.balanceDuePaise)}</strong></span>
            </div>
          `;
        }).join('')}
      </div>
    `);
  }

  return { render };
})();

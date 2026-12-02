/* ==========================================================================
   OM PICTURES — OUTREACH TRACKER CRM
   Prospect pipeline, Call/DM counters, Follow-ups, 91-normalized WhatsApp Outreach
   ========================================================================== */
window.OMOutreach = (() => {
  'use strict';

  let searchQ = '';
  let statusFilter = 'all';

  const STATUSES = ['Lead', 'Called', 'DM Sent', 'Interested', 'Follow-Up', 'Closed', 'Lost'];

  function render(container) {
    const s = OMDB.getState();
    const today = OMUtils.todayISO();

    const callsToday = s.outreach.filter((o) => o.lastCallDate === today).reduce((a, b) => a + (b.callsToday || 0), 0);
    const dmsToday = s.outreach.filter((o) => o.lastDmDate === today).reduce((a, b) => a + (b.dmsToday || 0), 0);
    const totalCalls = s.outreach.reduce((a, b) => a + (b.callCount || 0), 0);
    const totalDms = s.outreach.reduce((a, b) => a + (b.dmCount || 0), 0);

    const filtered = s.outreach.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (searchQ) {
        const hay = `${o.businessName} ${o.contactName} ${o.phone} ${o.location} ${o.serviceCategory}`.toLowerCase();
        if (!hay.includes(searchQ.toLowerCase())) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Outreach Tracker CRM</h1>
          <p class="page-subtitle">Daily cold calling, personalized WhatsApp DMs (91-normalized) & follow-up pipeline</p>
        </div>
        <button type="button" class="btn btn-gold btn-sm" id="btn-add-prospect">+ Add Prospect</button>
      </div>

      <div class="grid-4 mb-3">
        <div class="kpi-card">
          <span class="kpi-label">Calls Today / Target</span>
          <span class="kpi-value text-gold">${callsToday} <span class="text-sm text-muted">/ ${s.dailyTargets.coldCalls}</span></span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">DMs Today / Target</span>
          <span class="kpi-value text-emerald">${dmsToday} <span class="text-sm text-muted">/ ${s.dailyTargets.whatsappDms}</span></span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Lifetime Calls</span>
          <span class="kpi-value">${totalCalls}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Lifetime DMs</span>
          <span class="kpi-value">${totalDms}</span>
        </div>
      </div>

      <div class="card mb-3">
        <div class="form-grid" style="grid-template-columns:2fr 1fr;">
          <input type="search" id="outreach-search" class="input" placeholder="Search business, contact, city or phone..." value="${OMUtils.escapeHTML(searchQ)}" />
          <select id="outreach-status-filter" class="input">
            <option value="all">All Outreach Statuses (${s.outreach.length})</option>
            ${STATUSES.map((st) => `<option value="${st}" ${statusFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="table-wrap card" style="padding:0;">
        <table>
          <thead>
            <tr>
              <th>Business & Contact</th>
              <th>Service Pitch</th>
              <th>Status & Follow-up</th>
              <th>Counters</th>
              <th>Outreach Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0
              ? '<tr><td colspan="5" class="text-center text-muted" style="padding:2rem;">No prospects added yet. Add leads to log calls and launch personalized WhatsApp pitches.</td></tr>'
              : filtered.map((p) => `
                <tr>
                  <td>
                    <div class="font-bold">${OMUtils.escapeHTML(p.businessName)}</div>
                    <div class="text-xs text-muted">${OMUtils.escapeHTML(p.contactName || 'Owner')} • ${OMUtils.escapeHTML(p.location || '')}</div>
                    <div class="mono text-xs">${OMUtils.escapeHTML(p.whatsapp || p.phone || '')}</div>
                  </td>
                  <td>
                    <span class="pill pill-gold">${OMUtils.escapeHTML(p.serviceCategory)}</span>
                    ${p.demoUrl ? `<div class="text-xs mt-1"><a href="${OMUtils.escapeHTML(p.demoUrl)}" target="_blank" rel="noopener" class="text-gold">View Demo Link ↗</a></div>` : ''}
                  </td>
                  <td>
                    <select class="input" style="padding:0.3rem 0.5rem;font-size:0.8rem;width:auto;" data-outreach-status="${p.id}">
                      ${STATUSES.map((st) => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                    ${p.followUpDate ? `<div class="text-xs mt-1 ${p.followUpDate <= today ? 'text-crimson font-bold' : 'text-muted'}">Follow-up: ${OMUtils.formatDisplayDate(p.followUpDate)}</div>` : ''}
                  </td>
                  <td class="mono text-xs">
                    <div>Calls: <strong>${p.callCount || 0}</strong></div>
                    <div>DMs: <strong>${p.dmCount || 0}</strong></div>
                  </td>
                  <td>
                    <div class="flex gap-1 flex-wrap">
                      <button type="button" class="btn btn-outline btn-sm" data-log-call="${p.id}" title="Log Call">+1 Call</button>
                      <button type="button" class="btn btn-whatsapp btn-sm" data-open-wa="${p.id}">WhatsApp</button>
                      <button type="button" class="btn btn-outline btn-sm" data-edit-prospect="${p.id}">Edit</button>
                      <button type="button" class="btn btn-crimson btn-sm" data-del-prospect="${p.id}">Del</button>
                    </div>
                  </td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    `;

    container.querySelector('#outreach-search').addEventListener('input', OMUtils.debounce((e) => {
      searchQ = e.target.value;
      render(container);
    }, 200));

    container.querySelector('#outreach-status-filter').addEventListener('change', (e) => {
      statusFilter = e.target.value;
      render(container);
    });

    container.querySelector('#btn-add-prospect').addEventListener('click', () => openProspectModal());

    container.querySelectorAll('[data-outreach-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const p = s.outreach.find((x) => x.id === sel.dataset.outreachStatus);
        if (p) {
          p.status = sel.value;
          OMDB.save();
          OMApp.toast(`Status updated to ${p.status}.`, 'success');
        }
      });
    });

    container.querySelectorAll('[data-log-call]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = s.outreach.find((x) => x.id === btn.dataset.logCall);
        if (!p) return;
        p.callCount = (p.callCount || 0) + 1;
        if (p.lastCallDate === today) {
          p.callsToday = (p.callsToday || 0) + 1;
        } else {
          p.lastCallDate = today;
          p.callsToday = 1;
        }
        if (p.status === 'Lead') p.status = 'Called';
        OMDB.save();
        OMApp.toast(`Call logged for ${p.businessName}.`, 'success');
      });
    });

    container.querySelectorAll('[data-open-wa]').forEach((btn) => {
      btn.addEventListener('click', () => openWhatsAppPitchModal(btn.dataset.openWa));
    });

    container.querySelectorAll('[data-edit-prospect]').forEach((btn) => {
      btn.addEventListener('click', () => openProspectModal(btn.dataset.editProspect));
    });

    container.querySelectorAll('[data-del-prospect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = s.outreach.find((x) => x.id === btn.dataset.delProspect);
        if (p && confirm(`Delete prospect "${p.businessName}"?`)) {
          s.outreach = s.outreach.filter((x) => x.id !== p.id);
          OMDB.save();
          OMApp.toast('Prospect deleted.', 'success');
        }
      });
    });
  }

  function openProspectModal(editId = null) {
    const s = OMDB.getState();
    const p = editId ? s.outreach.find((x) => x.id === editId) : null;

    OMApp.openModal(p ? 'Edit Prospect' : 'Add Outreach Prospect', `
      <form id="prospect-form" class="form-grid">
        <div class="form-group">
          <label>Business Name *</label>
          <input type="text" id="pr-biz" class="input" value="${OMUtils.escapeHTML(p?.businessName || '')}" required />
        </div>
        <div class="form-group">
          <label>Contact Person Name</label>
          <input type="text" id="pr-contact" class="input" value="${OMUtils.escapeHTML(p?.contactName || '')}" />
        </div>
        <div class="form-group">
          <label>Phone Number</label>
          <input type="tel" id="pr-phone" class="input" value="${OMUtils.escapeHTML(p?.phone || '')}" />
        </div>
        <div class="form-group">
          <label>WhatsApp Number (10-digit Indian mobile auto-adds 91)</label>
          <input type="tel" id="pr-wa" class="input" value="${OMUtils.escapeHTML(p?.whatsapp || '')}" />
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="pr-email" class="input" value="${OMUtils.escapeHTML(p?.email || '')}" />
        </div>
        <div class="form-group">
          <label>City / Location</label>
          <input type="text" id="pr-loc" class="input" value="${OMUtils.escapeHTML(p?.location || '')}" placeholder="e.g. Hyderabad, Pune, Bengaluru" />
        </div>
        <div class="form-group">
          <label>Service Category</label>
          <select id="pr-cat" class="input">
            <option value="Website building" ${p?.serviceCategory === 'Website building' ? 'selected' : ''}>Website building</option>
            <option value="Website redesign" ${p?.serviceCategory === 'Website redesign' ? 'selected' : ''}>Website redesign</option>
            <option value="Video editing" ${p?.serviceCategory === 'Video editing' ? 'selected' : ''}>Video editing</option>
            <option value="Reels and social media" ${p?.serviceCategory === 'Reels and social media' ? 'selected' : ''}>Reels and social media</option>
          </select>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select id="pr-status" class="input">
            ${STATUSES.map((st) => `<option value="${st}" ${p?.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Demo URL</label>
          <input type="url" id="pr-demo" class="input" value="${OMUtils.escapeHTML(p?.demoUrl || '')}" placeholder="https://..." />
        </div>
        <div class="form-group">
          <label>Portfolio URL</label>
          <input type="url" id="pr-port" class="input" value="${OMUtils.escapeHTML(p?.portfolioUrl || '')}" placeholder="https://..." />
        </div>
        <div class="form-group">
          <label>Next Follow-up Date</label>
          <input type="date" id="pr-fup" class="input" value="${p?.followUpDate || ''}" />
        </div>
        <div class="form-group">
          <label>Notes</label>
          <input type="text" id="pr-notes" class="input" value="${OMUtils.escapeHTML(p?.notes || '')}" />
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">${p ? 'Save Prospect' : 'Add Prospect'}</button>
        </div>
      </form>
    `);

    document.getElementById('prospect-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        businessName: document.getElementById('pr-biz').value.trim(),
        contactName: document.getElementById('pr-contact').value.trim(),
        phone: document.getElementById('pr-phone').value.trim(),
        whatsapp: document.getElementById('pr-wa').value.trim(),
        email: document.getElementById('pr-email').value.trim(),
        location: document.getElementById('pr-loc').value.trim(),
        serviceCategory: document.getElementById('pr-cat').value,
        status: document.getElementById('pr-status').value,
        demoUrl: document.getElementById('pr-demo').value.trim(),
        portfolioUrl: document.getElementById('pr-port').value.trim(),
        followUpDate: document.getElementById('pr-fup').value,
        notes: document.getElementById('pr-notes').value.trim()
      };
      if (p) {
        Object.assign(p, data);
      } else {
        s.outreach.unshift({
          id: OMUtils.uid('lead'),
          ...data,
          callCount: 0,
          dmCount: 0,
          callsToday: 0,
          dmsToday: 0,
          dateAdded: OMUtils.todayISO()
        });
      }
      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Prospect saved.', 'success');
    });
  }

  function openWhatsAppPitchModal(prospectId) {
    const s = OMDB.getState();
    const p = s.outreach.find((x) => x.id === prospectId);
    if (!p) return;

    const normalizedNum = OMUtils.normalizeIndianPhone(p.whatsapp || p.phone);
    const linkRef = p.demoUrl || p.portfolioUrl || '';
    const defaultMsg = `Hi ${p.contactName || p.businessName} team,\n\nI'm reaching out from *${s.settings.studioName}*. We specialize in high-converting *${p.serviceCategory}* tailored for businesses like *${p.businessName}*.\n${linkRef ? `\nHere is a quick live preview/portfolio link: ${linkRef}\n` : ''}\nWould you be open to a quick 5-minute call today to walk through how this can bring more clients to ${p.businessName}?`;

    OMApp.openModal(`WhatsApp Outreach — ${p.businessName}`, `
      <div class="mb-2 text-xs text-muted">
        Normalized WhatsApp Target: <strong class="mono">${OMUtils.escapeHTML(normalizedNum || 'No phone number saved')}</strong><br/>
        Note: Clicking "Open WhatsApp & Log Action" launches WhatsApp with your message prefilled and records the outreach attempt.
      </div>
      <div class="form-group mb-2">
        <label>Editable Personalized Pitch Message</label>
        <textarea id="wa-pitch-text" rows="7" class="input">${OMUtils.escapeHTML(defaultMsg)}</textarea>
      </div>
      <button type="button" id="btn-launch-wa" class="btn btn-whatsapp btn-block">Open WhatsApp & Log Action</button>
    `);

    document.getElementById('btn-launch-wa').addEventListener('click', () => {
      const msg = document.getElementById('wa-pitch-text').value;
      const today = OMUtils.todayISO();
      p.dmCount = (p.dmCount || 0) + 1;
      if (p.lastDmDate === today) {
        p.dmsToday = (p.dmsToday || 0) + 1;
      } else {
        p.lastDmDate = today;
        p.dmsToday = 1;
      }
      if (p.status === 'Lead') p.status = 'DM Sent';
      OMDB.save();
      OMApp.closeModal();
      window.open(OMUtils.buildWhatsAppURL(normalizedNum, msg), '_blank', 'noopener');
      OMApp.toast('WhatsApp opened & outreach action logged.', 'info');
    });
  }

  return { render };
})();

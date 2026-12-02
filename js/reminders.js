/* ==========================================================================
   OM PICTURES — REMINDER MANAGEMENT MODULE
   Overdue indicators, Priority sorting, Categories & Linked Client/Project
   ========================================================================== */
window.OMReminders = (() => {
  'use strict';

  let filterStatus = 'open'; // 'open' | 'completed' | 'all'
  let filterCat = 'all';

  const CATEGORIES = ['Financial target', 'Client follow-up', 'Payment collection', 'Project delivery', 'Personal', 'Other'];

  function render(container) {
    const s = OMDB.getState();
    const today = OMUtils.todayISO();

    const filtered = s.reminders
      .filter((r) => {
        if (filterStatus === 'open' && r.status === 'completed') return false;
        if (filterStatus === 'completed' && r.status !== 'completed') return false;
        if (filterCat !== 'all' && r.category !== filterCat) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Reminder Manager</h1>
          <p class="page-subtitle">Follow-ups, payment collections, project deliveries & target milestones</p>
        </div>
        <button type="button" class="btn btn-gold btn-sm" id="btn-add-rem">+ New Reminder</button>
      </div>

      <div class="card mb-3">
        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <select id="rem-filter-status" class="input">
            <option value="open" ${filterStatus === 'open' ? 'selected' : ''}>Active / Upcoming & Overdue</option>
            <option value="completed" ${filterStatus === 'completed' ? 'selected' : ''}>Completed</option>
            <option value="all" ${filterStatus === 'all' ? 'selected' : ''}>All Reminders</option>
          </select>
          <select id="rem-filter-cat" class="input">
            <option value="all">All Categories</option>
            ${CATEGORIES.map((c) => `<option value="${c}" ${filterCat === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:0.65rem;">
        ${filtered.length === 0
          ? '<div class="card text-center text-muted" style="padding:2rem;">No reminders in this view.</div>'
          : filtered.map((r) => {
              const isDone = r.status === 'completed';
              const isOverdue = !isDone && r.date < today;
              const isToday = !isDone && r.date === today;
              const prioPill = r.priority === 'High' ? 'pill-crimson' : (r.priority === 'Medium' ? 'pill-gold' : 'pill-neutral');
              return `
                <div class="card flex-between flex-wrap" style="border-left:4px solid ${isDone ? 'var(--emerald)' : (isOverdue ? 'var(--crimson)' : 'var(--gold)')};opacity:${isDone ? '0.72' : '1'};">
                  <div>
                    <div class="flex gap-1 flex-wrap" style="align-items:center;">
                      <strong style="text-decoration:${isDone ? 'line-through' : 'none'};">${OMUtils.escapeHTML(r.title)}</strong>
                      <span class="pill ${prioPill}">${OMUtils.escapeHTML(r.priority)}</span>
                      <span class="pill pill-neutral">${OMUtils.escapeHTML(r.category)}</span>
                      ${isOverdue ? '<span class="pill pill-crimson">OVERDUE</span>' : ''}
                      ${isToday ? '<span class="pill pill-gold">TODAY</span>' : ''}
                    </div>
                    ${r.description ? `<div class="text-sm text-muted mt-1">${OMUtils.escapeHTML(r.description)}</div>` : ''}
                    <div class="mono text-xs text-muted mt-1">Due: ${OMUtils.formatDisplayDate(r.date)} ${r.time ? `at ${r.time}` : ''}</div>
                  </div>
                  <div class="flex gap-1">
                    ${isDone
                      ? `<button type="button" class="btn btn-outline btn-sm" data-reopen-rem="${r.id}">Reopen</button>`
                      : `<button type="button" class="btn btn-emerald btn-sm" data-done-rem="${r.id}">✓ Complete</button>`
                    }
                    <button type="button" class="btn btn-outline btn-sm" data-edit-rem="${r.id}">Edit</button>
                    <button type="button" class="btn btn-crimson btn-sm" data-del-rem="${r.id}">Del</button>
                  </div>
                </div>
              `;
            }).join('')
        }
      </div>
    `;

    container.querySelector('#rem-filter-status').addEventListener('change', (e) => { filterStatus = e.target.value; render(container); });
    container.querySelector('#rem-filter-cat').addEventListener('change', (e) => { filterCat = e.target.value; render(container); });
    container.querySelector('#btn-add-rem').addEventListener('click', () => openReminderModal());

    container.querySelectorAll('[data-done-rem]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = s.reminders.find((x) => x.id === b.dataset.doneRem);
        if (r) { r.status = 'completed'; OMDB.save(); OMApp.toast('Reminder completed.', 'success'); }
      });
    });
    container.querySelectorAll('[data-reopen-rem]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = s.reminders.find((x) => x.id === b.dataset.reopenRem);
        if (r) { r.status = 'pending'; OMDB.save(); OMApp.toast('Reminder reopened.', 'info'); }
      });
    });
    container.querySelectorAll('[data-edit-rem]').forEach((b) => b.addEventListener('click', () => openReminderModal(b.dataset.editRem)));
    container.querySelectorAll('[data-del-rem]').forEach((b) => {
      b.addEventListener('click', () => {
        s.reminders = s.reminders.filter((x) => x.id !== b.dataset.delRem);
        OMDB.save();
        OMApp.toast('Reminder deleted.', 'success');
      });
    });
  }

  function openReminderModal(editId = null) {
    const s = OMDB.getState();
    const r = editId ? s.reminders.find((x) => x.id === editId) : null;

    OMApp.openModal(r ? 'Edit Reminder' : 'Create Reminder', `
      <form id="rem-form" class="form-grid">
        <div class="form-group full">
          <label>Reminder Title *</label>
          <input type="text" id="rm-title" class="input" value="${OMUtils.escapeHTML(r?.title || '')}" required />
        </div>
        <div class="form-group">
          <label>Category</label>
          <select id="rm-cat" class="input">
            ${CATEGORIES.map((c) => `<option value="${c}" ${r?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Priority</label>
          <select id="rm-prio" class="input">
            <option value="High" ${r?.priority === 'High' ? 'selected' : ''}>High</option>
            <option value="Medium" ${!r || r?.priority === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Low" ${r?.priority === 'Low' ? 'selected' : ''}>Low</option>
          </select>
        </div>
        <div class="form-group">
          <label>Due Date *</label>
          <input type="date" id="rm-date" class="input" value="${r?.date || OMUtils.todayISO()}" required />
        </div>
        <div class="form-group">
          <label>Time</label>
          <input type="time" id="rm-time" class="input" value="${r?.time || '17:30'}" />
        </div>
        <div class="form-group full">
          <label>Description / Context</label>
          <textarea id="rm-desc" rows="2" class="input">${OMUtils.escapeHTML(r?.description || '')}</textarea>
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">${r ? 'Update Reminder' : 'Save Reminder'}</button>
        </div>
      </form>
    `);

    document.getElementById('rem-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        title: document.getElementById('rm-title').value.trim(),
        category: document.getElementById('rm-cat').value,
        priority: document.getElementById('rm-prio').value,
        date: document.getElementById('rm-date').value,
        time: document.getElementById('rm-time').value,
        description: document.getElementById('rm-desc').value.trim()
      };
      if (r) Object.assign(r, data);
      else s.reminders.unshift({ id: OMUtils.uid('rem'), ...data, status: 'pending' });
      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Reminder saved.', 'success');
    });
  }

  return { render };
})();

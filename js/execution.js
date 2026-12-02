/* ==========================================================================
   OM PICTURES — DAILY EXECUTION SYSTEM
   Daily Checklist, Editable Daily Targets (Planned vs Actual), Weekly History &
   Persistent Evening Review.
   ========================================================================== */
window.OMExecution = (() => {
  'use strict';

  function render(container) {
    const s = OMDB.getState();
    const today = OMUtils.todayISO();
    const todayTasks = s.tasks.filter((t) => t.date === today);
    const doneTasks = todayTasks.filter((t) => t.completed);
    const pct = todayTasks.length ? Math.round((doneTasks.length / todayTasks.length) * 100) : 0;

    // Actual metrics from CRM & Projects
    const callsToday = s.outreach.filter((o) => o.lastCallDate === today).reduce((a, b) => a + (b.callsToday || 0), 0);
    const dmsToday = s.outreach.filter((o) => o.lastDmDate === today).reduce((a, b) => a + (b.dmsToday || 0), 0);
    const followUpsDone = s.reminders.filter((r) => r.status === 'completed' && r.date === today).length;
    const deliveriesToday = s.projects.filter((p) => p.stage === 'Delivered' && p.dueDate === today).length;

    const existingReview = s.dailyReviews.find((r) => r.date === today) || {
      date: today,
      completedSummary: '',
      prospectsContacted: callsToday + dmsToday,
      moneyCollected: '',
      pendingWork: '',
      blockers: '',
      tomorrowFirstAction: ''
    };

    // Last 7 days history
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const dayTasks = s.tasks.filter((t) => t.date === d);
      const dayDone = dayTasks.filter((t) => t.completed).length;
      const dayPct = dayTasks.length ? Math.round((dayDone / dayTasks.length) * 100) : 0;
      last7.push({ date: d, total: dayTasks.length, done: dayDone, pct: dayPct });
    }

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Daily Execution OS</h1>
          <p class="page-subtitle">High-discipline daily checklist, planned-vs-actual targets & evening review</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btn-edit-daily-targets">✎ Edit Daily Targets</button>
      </div>

      <!-- Planned vs Actual Targets -->
      <div class="grid-4 mb-3">
        <div class="kpi-card">
          <span class="kpi-label">Cold Calls (Actual / Target)</span>
          <span class="kpi-value text-gold">${callsToday} <span class="text-sm text-muted">/ ${s.dailyTargets.coldCalls}</span></span>
          <div class="progress-track mt-1"><div class="progress-fill" style="width:${Math.min(100, (callsToday / Math.max(1, s.dailyTargets.coldCalls)) * 100)}%;"></div></div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">WhatsApp DMs (Actual / Target)</span>
          <span class="kpi-value text-emerald">${dmsToday} <span class="text-sm text-muted">/ ${s.dailyTargets.whatsappDms}</span></span>
          <div class="progress-track mt-1"><div class="progress-fill" style="width:${Math.min(100, (dmsToday / Math.max(1, s.dailyTargets.whatsappDms)) * 100)}%;"></div></div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Follow-Ups / Meetings</span>
          <span class="kpi-value">${followUpsDone} <span class="text-sm text-muted">/ ${s.dailyTargets.followUps}</span></span>
          <span class="kpi-foot">Meetings target: ${s.dailyTargets.clientMeetings}/day</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Checklist Completion</span>
          <span class="kpi-value text-gold">${pct}%</span>
          <span class="kpi-foot">${doneTasks.length} of ${todayTasks.length} tasks done • Deliveries: ${deliveriesToday}/${s.dailyTargets.deliveries}</span>
        </div>
      </div>

      <div class="grid-2 mb-3">
        <!-- Today's Execution Checklist -->
        <div class="card">
          <h3 style="margin-top:0;">Today's Execution Checklist (${OMUtils.formatDisplayDate(today)})</h3>
          <form id="add-task-form" class="flex gap-1 mb-2 flex-wrap">
            <input type="text" id="task-title-inp" class="input" style="flex:2;min-width:180px;" placeholder="Add high-leverage execution task..." required />
            <select id="task-prio-inp" class="input" style="width:auto;">
              <option value="High">High</option>
              <option value="Medium" selected>Medium</option>
              <option value="Low">Low</option>
            </select>
            <input type="time" id="task-time-inp" class="input" style="width:auto;" value="18:00" />
            <button type="submit" class="btn btn-gold btn-sm">+ Add</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${todayTasks.length === 0
              ? '<p class="text-sm text-muted">No tasks added for today yet.</p>'
              : todayTasks.map((t) => `
                <div class="flex-between" style="padding:0.55rem 0.7rem;border:1px solid var(--border-color);border-radius:8px;background:${t.completed ? 'var(--bg-subtle)' : 'var(--bg-card)'};">
                  <label style="display:flex;align-items:center;gap:0.6rem;cursor:pointer;color:var(--text-primary);margin:0;">
                    <input type="checkbox" data-toggle-task="${t.id}" ${t.completed ? 'checked' : ''} />
                    <span style="text-decoration:${t.completed ? 'line-through' : 'none'};opacity:${t.completed ? '0.65' : '1'};">
                      ${OMUtils.escapeHTML(t.title)}
                    </span>
                  </label>
                  <div class="flex gap-1" style="align-items:center;">
                    <span class="mono text-xs text-muted">${t.dueTime || ''}</span>
                    <span class="pill ${t.priority === 'High' ? 'pill-crimson' : (t.priority === 'Medium' ? 'pill-gold' : 'pill-neutral')}">${t.priority}</span>
                    <button type="button" class="btn btn-crimson btn-sm" data-del-task="${t.id}" style="padding:0.2rem 0.5rem;">✕</button>
                  </div>
                </div>
              `).join('')
            }
          </div>

          <!-- 7-Day Weekly Execution History -->
          <div class="mt-3 pt-2" style="border-top:1px solid var(--border-color);">
            <div class="text-xs font-bold text-muted mb-1">7-DAY EXECUTION CONSISTENCY</div>
            <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0.35rem;text-align:center;">
              ${last7.map((d) => `
                <div style="background:var(--bg-subtle);padding:0.45rem 0.25rem;border-radius:6px;">
                  <div class="text-xs text-muted">${d.date.slice(5)}</div>
                  <div class="mono font-bold text-xs ${d.pct >= 75 ? 'text-emerald' : 'text-gold'}">${d.pct}%</div>
                  <div class="text-xs text-muted">${d.done}/${d.total}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Evening Review Log -->
        <div class="card">
          <h3 style="margin-top:0;">Evening Accountability Review</h3>
          <form id="evening-review-form" class="form-grid">
            <div class="form-group full">
              <label>1. What did I complete today?</label>
              <textarea id="rev-done" rows="2" class="input">${OMUtils.escapeHTML(existingReview.completedSummary)}</textarea>
            </div>
            <div class="form-group">
              <label>2. How many prospects did I contact?</label>
              <input type="text" id="rev-prospects" class="input" value="${OMUtils.escapeHTML(String(existingReview.prospectsContacted))}" />
            </div>
            <div class="form-group">
              <label>3. How much money did I collect?</label>
              <input type="text" id="rev-money" class="input" value="${OMUtils.escapeHTML(existingReview.moneyCollected)}" placeholder="e.g. ₹5,999" />
            </div>
            <div class="form-group full">
              <label>4. What is pending?</label>
              <input type="text" id="rev-pending" class="input" value="${OMUtils.escapeHTML(existingReview.pendingWork)}" />
            </div>
            <div class="form-group full">
              <label>5. What blocked execution?</label>
              <input type="text" id="rev-blockers" class="input" value="${OMUtils.escapeHTML(existingReview.blockers)}" />
            </div>
            <div class="form-group full">
              <label>6. What is tomorrow's #1 first action?</label>
              <input type="text" id="rev-next" class="input" value="${OMUtils.escapeHTML(existingReview.tomorrowFirstAction)}" />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-gold btn-block">Save Evening Review</button>
            </div>
          </form>
        </div>
      </div>
    `;

    container.querySelector('#add-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      s.tasks.unshift({
        id: OMUtils.uid('tsk'),
        date: today,
        title: document.getElementById('task-title-inp').value.trim(),
        priority: document.getElementById('task-prio-inp').value,
        dueTime: document.getElementById('task-time-inp').value,
        completed: false
      });
      OMDB.save();
    });

    container.querySelectorAll('[data-toggle-task]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const t = s.tasks.find((x) => x.id === cb.dataset.toggleTask);
        if (t) { t.completed = cb.checked; OMDB.save(); }
      });
    });

    container.querySelectorAll('[data-del-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.tasks = s.tasks.filter((x) => x.id !== btn.dataset.delTask);
        OMDB.save();
      });
    });

    container.querySelector('#evening-review-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const reviewPayload = {
        date: today,
        completedSummary: document.getElementById('rev-done').value.trim(),
        prospectsContacted: document.getElementById('rev-prospects').value.trim(),
        moneyCollected: document.getElementById('rev-money').value.trim(),
        pendingWork: document.getElementById('rev-pending').value.trim(),
        blockers: document.getElementById('rev-blockers').value.trim(),
        tomorrowFirstAction: document.getElementById('rev-next').value.trim(),
        updatedAt: new Date().toISOString()
      };
      const idx = s.dailyReviews.findIndex((r) => r.date === today);
      if (idx >= 0) s.dailyReviews[idx] = reviewPayload;
      else s.dailyReviews.unshift(reviewPayload);
      OMDB.save();
      OMApp.toast('Evening review persisted locally.', 'success');
    });

    container.querySelector('#btn-edit-daily-targets').addEventListener('click', () => {
      OMApp.openModal('Configure Daily Execution Targets', `
        <form id="dt-form" class="form-grid">
          <div class="form-group"><label>Cold Calls / Day</label><input type="number" id="dt-calls" class="input" value="${s.dailyTargets.coldCalls}" min="0" /></div>
          <div class="form-group"><label>WhatsApp DMs / Day</label><input type="number" id="dt-dms" class="input" value="${s.dailyTargets.whatsappDms}" min="0" /></div>
          <div class="form-group"><label>Follow-Ups / Day</label><input type="number" id="dt-fup" class="input" value="${s.dailyTargets.followUps}" min="0" /></div>
          <div class="form-group"><label>Client Meetings / Day</label><input type="number" id="dt-meet" class="input" value="${s.dailyTargets.clientMeetings}" min="0" /></div>
          <div class="form-group full"><label>Deliveries / Day</label><input type="number" id="dt-del" class="input" value="${s.dailyTargets.deliveries}" min="0" /></div>
          <div class="form-group full"><button type="submit" class="btn btn-gold btn-block">Save Daily Targets</button></div>
        </form>
      `);
      document.getElementById('dt-form').addEventListener('submit', (e) => {
        e.preventDefault();
        s.dailyTargets.coldCalls = Number(document.getElementById('dt-calls').value) || 0;
        s.dailyTargets.whatsappDms = Number(document.getElementById('dt-dms').value) || 0;
        s.dailyTargets.followUps = Number(document.getElementById('dt-fup').value) || 0;
        s.dailyTargets.clientMeetings = Number(document.getElementById('dt-meet').value) || 0;
        s.dailyTargets.deliveries = Number(document.getElementById('dt-del').value) || 0;
        OMDB.save();
        OMApp.closeModal();
        OMApp.toast('Daily targets updated.', 'success');
      });
    });
  }

  return { render };
})();

/* ==========================================================================
   OM PICTURES — DASHBOARD MODULE
   Real-time Financial Target Gauge, 8 Financial KPI Cards, Outreach Stats,
   Execution Snapshot & Reminder Hub.
   ========================================================================== */
window.OMDashboard = (() => {
  'use strict';

  function render(container) {
    const s = OMDB.getState();
    const fin = OMDB.getFinancialSummary();
    const today = OMUtils.todayISO();
    const daysLeft = OMUtils.daysUntil(s.settings.targetDeadline);

    // Outreach stats
    const callsToday = s.outreach.filter((o) => o.lastCallDate === today).reduce((a, b) => a + (b.callsToday || 0), 0);
    const dmsToday = s.outreach.filter((o) => o.lastDmDate === today).reduce((a, b) => a + (b.dmsToday || 0), 0);
    const totalCalls = s.outreach.reduce((a, b) => a + (b.callCount || 0), 0);
    const totalDms = s.outreach.reduce((a, b) => a + (b.dmCount || 0), 0);
    const interestedCount = s.outreach.filter((o) => o.status === 'Interested').length;
    const outreachFollowUpsDue = s.outreach.filter((o) => o.followUpDate && o.followUpDate <= today && o.status !== 'Closed' && o.status !== 'Lost').length;

    // Execution snapshot
    const todayTasks = s.tasks.filter((t) => t.date === today);
    const completedTasks = todayTasks.filter((t) => t.completed);
    const execPct = todayTasks.length ? Math.round((completedTasks.length / todayTasks.length) * 100) : 0;
    const priorityRank = { High: 1, Medium: 2, Low: 3 };
    const topIncomplete = todayTasks
      .filter((t) => !t.completed)
      .sort((a, b) => (priorityRank[a.priority] || 9) - (priorityRank[b.priority] || 9))[0];

    // Reminders hub
    const openReminders = s.reminders
      .filter((r) => r.status !== 'completed')
      .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
    const dueTodayReminders = openReminders.filter((r) => r.date === today).length;
    const visibleReminders = openReminders.slice(0, 6);

    const circumference = 2 * Math.PI * 60;
    const dashOffset = circumference - (fin.targetPercent / 100) * circumference;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Command Center Dashboard</h1>
          <p class="page-subtitle">Unified live telemetry across Finance, OM PAY, Outreach, Projects & Execution</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button type="button" class="btn btn-outline btn-sm" id="dash-edit-target-btn">✎ Edit Target & Boost</button>
          <button type="button" class="btn btn-gold btn-sm" data-nav="finance">+ Quick Payment / OM PAY</button>
        </div>
      </div>

      <!-- FINANCIAL TARGET HERO -->
      <section class="target-hero mb-3" aria-label="Financial Target Progress">
        <div class="circular-gauge">
          <svg viewBox="0 0 140 140">
            <circle cx="70" cy="70" r="60" fill="none" stroke="#252B35" stroke-width="11"></circle>
            <circle cx="70" cy="70" r="60" fill="none" stroke="#D4AF37" stroke-width="11"
              stroke-linecap="round"
              stroke-dasharray="${circumference.toFixed(1)}"
              stroke-dashoffset="${dashOffset.toFixed(1)}"></circle>
          </svg>
          <div class="gauge-center">
            <div class="mono font-bold text-gold" style="font-size:1.3rem;">${fin.targetPercent.toFixed(1)}%</div>
            <div class="text-xs" style="color:#9CA3AF;">Completed</div>
          </div>
        </div>

        <div>
          <div class="flex-between flex-wrap mb-2">
            <div>
              <span class="badge-gold">MISSION TARGET • DEADLINE ${OMUtils.escapeHTML(OMUtils.formatDisplayDate(s.settings.targetDeadline))}</span>
              <h2 style="margin:0.4rem 0 0;font-family:var(--font-mono);font-size:1.55rem;color:#FFFFFF;">
                ${OMUtils.formatINR(fin.targetProgressPaise)} <span style="font-size:0.95rem;color:#9CA3AF;font-weight:400;">/ ${OMUtils.formatINR(fin.targetPaise)}</span>
              </h2>
            </div>
            <div class="pill pill-gold" style="font-size:0.85rem;padding:0.35rem 0.85rem;">
              ${daysLeft} Days Remaining
            </div>
          </div>

          <div class="progress-track mb-2" style="height:11px;">
            <div class="progress-fill" style="width:${fin.targetPercent.toFixed(2)}%;"></div>
          </div>

          <div class="grid-3 mt-2" style="gap:0.75rem;">
            <div style="background:#1B202C;padding:0.65rem 0.85rem;border-radius:8px;border:1px solid #2A3140;">
              <div class="text-xs" style="color:#9CA3AF;">Verified Collected Income</div>
              <div class="mono font-bold text-emerald">${OMUtils.formatINR(fin.netIncomePaise)}</div>
            </div>
            <div style="background:#1B202C;padding:0.65rem 0.85rem;border-radius:8px;border:1px solid #2A3140;">
              <div class="text-xs" style="color:#9CA3AF;">Manual Target Boost (Separate)</div>
              <div class="mono font-bold text-gold">${OMUtils.formatINR(fin.manualBoostPaise)}</div>
            </div>
            <div style="background:#1B202C;padding:0.65rem 0.85rem;border-radius:8px;border:1px solid #2A3140;">
              <div class="text-xs" style="color:#9CA3AF;">Remaining to Target</div>
              <div class="mono font-bold" style="color:#F5F5F5;">${OMUtils.formatINR(fin.targetRemainingPaise)}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 8 FINANCIAL KPI CARDS -->
      <section class="grid-4 mb-3" aria-label="Financial Summary Cards">
        <div class="kpi-card">
          <span class="kpi-label">1. Total Cash Collected</span>
          <span class="kpi-value text-emerald">${OMUtils.formatINR(fin.verifiedIncomePaise)}</span>
          <span class="kpi-foot">Verified recorded income only</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">2. Total Expenses</span>
          <span class="kpi-value text-crimson">${OMUtils.formatINR(fin.totalExpensesPaise)}</span>
          <span class="kpi-foot">Recorded studio outflows</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">3. Net Cash in Hand</span>
          <span class="kpi-value text-gold">${OMUtils.formatINR(fin.netCashPaise)}</span>
          <span class="kpi-foot">Opening (${OMUtils.formatINR(fin.openingPaise)}) + Net − Exp</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">4. Pending Receivables</span>
          <span class="kpi-value">${OMUtils.formatINR(fin.pendingReceivablesPaise)}</span>
          <span class="kpi-foot">Unpaid issued invoice balances</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">5. Financial Target Remaining</span>
          <span class="kpi-value">${OMUtils.formatINR(fin.targetRemainingPaise)}</span>
          <span class="kpi-foot">Target: ${OMUtils.formatINR(fin.targetPaise)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">6. Monthly Revenue</span>
          <span class="kpi-value text-emerald">${OMUtils.formatINR(fin.monthlyRevenuePaise)}</span>
          <span class="kpi-foot">Verified income this month</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">7. Today's Collections</span>
          <span class="kpi-value text-gold">${OMUtils.formatINR(fin.todayCollectionsPaise)}</span>
          <span class="kpi-foot">${OMUtils.formatDisplayDate(today)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">8. Outstanding Project Balances</span>
          <span class="kpi-value">${OMUtils.formatINR(fin.outstandingProjectsPaise)}</span>
          <span class="kpi-foot">Active pipeline pending</span>
        </div>
      </section>

      <!-- OUTREACH, EXECUTION & REMINDER HUB -->
      <div class="grid-3">
        <!-- Outreach Statistics -->
        <section class="card">
          <div class="flex-between mb-2">
            <h3 style="margin:0;font-size:1.05rem;">Outreach Telemetry</h3>
            <button type="button" class="btn btn-outline btn-sm" data-nav="outreach">Open CRM →</button>
          </div>
          <div class="grid-2" style="gap:0.65rem;">
            <div style="background:var(--bg-subtle);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-muted">Calls Today</div>
              <div class="mono font-bold text-lg">${callsToday} <span class="text-xs text-muted">/ ${s.dailyTargets.coldCalls}</span></div>
            </div>
            <div style="background:var(--bg-subtle);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-muted">DMs Today</div>
              <div class="mono font-bold text-lg">${dmsToday} <span class="text-xs text-muted">/ ${s.dailyTargets.whatsappDms}</span></div>
            </div>
            <div style="background:var(--bg-subtle);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-muted">Lifetime Calls</div>
              <div class="mono font-bold">${totalCalls}</div>
            </div>
            <div style="background:var(--bg-subtle);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-muted">Lifetime DMs</div>
              <div class="mono font-bold">${totalDms}</div>
            </div>
            <div style="background:var(--emerald-soft);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-emerald font-bold">Interested Prospects</div>
              <div class="mono font-bold text-emerald">${interestedCount}</div>
            </div>
            <div style="background:var(--gold-soft);padding:0.65rem;border-radius:8px;">
              <div class="text-xs text-gold font-bold">Follow-ups Due</div>
              <div class="mono font-bold text-gold">${outreachFollowUpsDue}</div>
            </div>
          </div>
        </section>

        <!-- Execution Snapshot -->
        <section class="card">
          <div class="flex-between mb-2">
            <h3 style="margin:0;font-size:1.05rem;">Execution Snapshot</h3>
            <button type="button" class="btn btn-outline btn-sm" data-nav="execution">Execute →</button>
          </div>
          <div class="flex-between mb-1">
            <span class="text-sm text-muted">Today's Checklist (${completedTasks.length}/${todayTasks.length})</span>
            <span class="mono font-bold text-gold">${execPct}%</span>
          </div>
          <div class="progress-track mb-3">
            <div class="progress-fill" style="width:${execPct}%;"></div>
          </div>

          <div style="background:var(--bg-subtle);padding:0.75rem;border-radius:8px;margin-bottom:0.75rem;">
            <div class="text-xs text-muted font-bold">HIGHEST-PRIORITY INCOMPLETE TASK</div>
            <div class="mt-1 font-bold text-sm">
              ${topIncomplete
                ? `${OMUtils.escapeHTML(topIncomplete.title)} <span class="pill pill-crimson">${OMUtils.escapeHTML(topIncomplete.priority)}</span>`
                : '<span class="text-muted">All scheduled tasks complete or none added yet.</span>'}
            </div>
          </div>

          <div class="flex-between" style="background:var(--bg-subtle);padding:0.65rem 0.75rem;border-radius:8px;">
            <span class="text-sm">Follow-ups Due Today</span>
            <span class="mono font-bold text-gold">${outreachFollowUpsDue + dueTodayReminders}</span>
          </div>
        </section>

        <!-- Reminder Hub -->
        <section class="card">
          <div class="flex-between mb-2">
            <h3 style="margin:0;font-size:1.05rem;">Reminder Hub</h3>
            <button type="button" class="btn btn-outline btn-sm" data-nav="reminders">+ Add</button>
          </div>
          ${visibleReminders.length === 0
            ? `<p class="text-sm text-muted">No pending or overdue reminders. Stay locked in.</p>`
            : `<div style="display:flex;flex-direction:column;gap:0.5rem;">
                ${visibleReminders.map((r) => {
                  const isOverdue = r.date < today;
                  return `
                    <div class="flex-between" style="padding:0.55rem 0.7rem;border:1px solid var(--border-color);border-radius:8px;border-left:3px solid ${isOverdue ? 'var(--crimson)' : 'var(--gold)'};">
                      <div style="min-width:0;">
                        <div class="text-sm font-bold" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${OMUtils.escapeHTML(r.title)}</div>
                        <div class="text-xs ${isOverdue ? 'text-crimson font-bold' : 'text-muted'}">
                          ${isOverdue ? 'OVERDUE • ' : ''}${OMUtils.formatDisplayDate(r.date)} ${r.time || ''}
                        </div>
                      </div>
                      <button type="button" class="btn btn-emerald btn-sm" data-complete-reminder="${r.id}" title="Mark Complete">✓</button>
                    </div>
                  `;
                }).join('')}
              </div>`
          }
        </section>
      </div>
    `;

    // Event bindings
    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => OMApp.navigate(btn.dataset.nav));
    });

    container.querySelectorAll('[data-complete-reminder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rem = s.reminders.find((r) => r.id === btn.dataset.completeReminder);
        if (rem) {
          rem.status = 'completed';
          rem.completedAt = new Date().toISOString();
          OMDB.save();
          OMApp.toast('Reminder marked completed.', 'success');
        }
      });
    });

    const editTargetBtn = container.querySelector('#dash-edit-target-btn');
    if (editTargetBtn) {
      editTargetBtn.addEventListener('click', openTargetModal);
    }
  }

  function openTargetModal() {
    const s = OMDB.getState();
    OMApp.openModal('Edit Financial Target & Manual Boost', `
      <form id="target-modal-form" class="form-grid">
        <div class="form-group">
          <label for="tm-target">Target Amount (₹)</label>
          <input type="number" step="1" min="1" id="tm-target" class="input" value="${(s.settings.financialTargetPaise / 100).toFixed(0)}" required />
        </div>
        <div class="form-group">
          <label for="tm-deadline">Target Deadline</label>
          <input type="date" id="tm-deadline" class="input" value="${OMUtils.escapeHTML(s.settings.targetDeadline)}" required />
        </div>
        <div class="form-group full">
          <label for="tm-boost">Optional Manual Target Boost (₹) — Tracked separately from verified income</label>
          <input type="number" step="0.01" min="0" id="tm-boost" class="input" value="${(s.settings.manualTargetBoostPaise / 100).toFixed(2)}" />
        </div>
        <div class="form-group full">
          <button type="submit" class="btn btn-gold btn-block">Save Target Settings</button>
        </div>
      </form>
    `);

    document.getElementById('target-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      s.settings.financialTargetPaise = OMUtils.toPaise(document.getElementById('tm-target').value);
      s.settings.targetDeadline = document.getElementById('tm-deadline').value;
      s.settings.manualTargetBoostPaise = OMUtils.toPaise(document.getElementById('tm-boost').value);
      OMDB.logAudit('TARGET_UPDATED', `Target set to ${OMUtils.formatINR(s.settings.financialTargetPaise)}, Boost: ${OMUtils.formatINR(s.settings.manualTargetBoostPaise)}`);
      OMDB.save();
      OMApp.closeModal();
      OMApp.toast('Financial target updated.', 'success');
    });
  }

  return { render };
})();

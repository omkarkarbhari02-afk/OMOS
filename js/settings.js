/* ==========================================================================
   OM PICTURES — SETTINGS & BACKUP VAULT
   Studio Configuration, Logo Upload & Sync, Demo/Production OTP Settings,
   JSON Full Export/Import & Protected Reset.
   ========================================================================== */
window.OMSettings = (() => {
  'use strict';

  function render(container) {
    const s = OMDB.getState();
    const cfg = s.settings;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings & Backup Vault</h1>
          <p class="page-subtitle">Studio identity, logo persistence, UPI & OTP security config, and full JSON backups</p>
        </div>
      </div>

      <div class="grid-2 mb-3">
        <!-- Studio Identity & Financial Config -->
        <div class="card">
          <h3 style="margin-top:0;">Studio Profile & Financial Configuration</h3>
          <form id="settings-main-form" class="form-grid">
            <div class="form-group">
              <label>Studio Name</label>
              <input type="text" id="set-studio" class="input" value="${OMUtils.escapeHTML(cfg.studioName)}" required />
            </div>
            <div class="form-group">
              <label>Direct UPI ID (OM PAY & Invoices)</label>
              <input type="text" id="set-upi" class="input" value="${OMUtils.escapeHTML(cfg.upiId)}" required />
            </div>
            <div class="form-group">
              <label>Studio Email</label>
              <input type="email" id="set-email" class="input" value="${OMUtils.escapeHTML(cfg.email)}" />
            </div>
            <div class="form-group">
              <label>Studio WhatsApp Number</label>
              <input type="tel" id="set-wa" class="input" value="${OMUtils.escapeHTML(cfg.whatsapp)}" placeholder="10-digit Indian mobile" />
            </div>
            <div class="form-group">
              <label>Phone Number</label>
              <input type="tel" id="set-phone" class="input" value="${OMUtils.escapeHTML(cfg.phone)}" />
            </div>
            <div class="form-group">
              <label>Opening Cash Balance (₹)</label>
              <input type="number" step="0.01" id="set-opening" class="input" value="${(cfg.openingBalancePaise / 100).toFixed(2)}" />
            </div>
            <div class="form-group">
              <label>Financial Target (₹)</label>
              <input type="number" step="1" id="set-target" class="input" value="${(cfg.financialTargetPaise / 100).toFixed(0)}" />
            </div>
            <div class="form-group">
              <label>Target Deadline</label>
              <input type="date" id="set-deadline" class="input" value="${cfg.targetDeadline}" />
            </div>
            <div class="form-group">
              <label>Manual Target Boost (₹)</label>
              <input type="number" step="0.01" min="0" id="set-boost" class="input" value="${(cfg.manualTargetBoostPaise / 100).toFixed(2)}" />
            </div>
            <div class="form-group">
              <label>Auto-Lock Inactivity (Minutes)</label>
              <input type="number" min="1" max="240" id="set-lock-mins" class="input" value="${cfg.inactivityLockMinutes}" />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-gold btn-block">Save Studio & Financial Settings</button>
            </div>
          </form>
        </div>

        <!-- Logo Synchronization & Authentication Security -->
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <div class="card">
            <h3 style="margin-top:0;">Circular Metallic Logo Synchronization</h3>
            <div class="flex gap-2" style="align-items:center;">
              <div class="logo-circle-frame" style="width:68px;height:68px;">
                <img src="${OMUtils.escapeHTML(cfg.logoDataUrl)}" alt="Studio Logo Preview" class="brand-logo-img" />
              </div>
              <div style="flex:1;">
                <p class="text-xs text-muted" style="margin:0 0 0.5rem;">Upload a square or circular logo (PNG/JPG/SVG). Automatically persists locally and syncs across Header, Drawer, Lock Screen, Checkout & A4 PDFs without distortion.</p>
                <div class="flex gap-1 flex-wrap">
                  <label class="btn btn-outline btn-sm" style="cursor:pointer;margin:0;">
                    Upload Custom Logo
                    <input type="file" id="set-logo-upload" accept="image/*" class="hidden" />
                  </label>
                  <button type="button" id="set-logo-reset" class="btn btn-outline btn-sm">Restore Default Emblem</button>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">OTP Authentication Architecture</h3>
            <form id="settings-auth-form" class="form-grid">
              <div class="form-group">
                <label>Authorised Admin Email</label>
                <input type="email" id="set-auth-email" class="input" value="${OMUtils.escapeHTML(cfg.authorizedEmail)}" required />
              </div>
              <div class="form-group">
                <label>Authentication Mode</label>
                <select id="set-auth-mode" class="input">
                  <option value="demo" ${cfg.authMode === 'demo' ? 'selected' : ''}>Demo Mode (Local Testing — Insecure)</option>
                  <option value="production" ${cfg.authMode === 'production' ? 'selected' : ''}>Production Mode (Cloudflare Worker OTP API)</option>
                </select>
              </div>
              <div class="form-group full">
                <label>Production OTP Backend Endpoint URL (Cloudflare Worker)</label>
                <input type="url" id="set-otp-url" class="input" value="${OMUtils.escapeHTML(cfg.otpBackendUrl)}" placeholder="https://otp-auth.ompictures.workers.dev/api/otp" />
                <span class="text-xs text-muted">Secrets & email provider API keys stay strictly on your Cloudflare Worker—never in frontend JS.</span>
              </div>
              <div class="form-group full">
                <button type="submit" class="btn btn-dark btn-block">Save Security Configuration</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Backup Vault & Protected Workspace Reset -->
      <div class="card">
        <h3 style="margin-top:0;">Backup Vault & Data Portability</h3>
        <p class="text-sm text-muted">Local storage keeps your data fast and offline-ready on this browser, and does not automatically sync across devices. Export regular JSON backups to protect your records or transfer devices.</p>

        <div class="flex gap-2 flex-wrap mt-2">
          <button type="button" id="btn-export-json" class="btn btn-gold">↓ Export Complete JSON Backup</button>
          <label class="btn btn-outline" style="cursor:pointer;margin:0;">
            ↑ Import & Restore JSON Backup
            <input type="file" id="inp-import-json" accept="application/json,.json" class="hidden" />
          </label>
          <button type="button" id="btn-reset-workspace" class="btn btn-crimson" style="margin-left:auto;">⚠ Reset Workspace</button>
        </div>
      </div>
    `;

    container.querySelector('#settings-main-form').addEventListener('submit', (e) => {
      e.preventDefault();
      cfg.studioName = document.getElementById('set-studio').value.trim() || 'OM PICTURES';
      cfg.upiId = document.getElementById('set-upi').value.trim();
      cfg.email = document.getElementById('set-email').value.trim();
      cfg.whatsapp = document.getElementById('set-wa').value.trim();
      cfg.phone = document.getElementById('set-phone').value.trim();
      cfg.openingBalancePaise = OMUtils.toPaise(document.getElementById('set-opening').value);
      cfg.financialTargetPaise = Math.max(100, OMUtils.toPaise(document.getElementById('set-target').value));
      cfg.targetDeadline = document.getElementById('set-deadline').value;
      cfg.manualTargetBoostPaise = Math.max(0, OMUtils.toPaise(document.getElementById('set-boost').value));
      cfg.inactivityLockMinutes = Math.max(1, Number(document.getElementById('set-lock-mins').value) || 15);
      OMDB.logAudit('SETTINGS_UPDATED', 'Studio and financial settings saved.');
      OMDB.save();
      OMApp.syncBranding();
      OMApp.toast('Studio settings saved & synchronized.', 'success');
    });

    container.querySelector('#set-logo-upload').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1.5 * 1024 * 1024) {
        OMApp.toast('Please choose a logo image under 1.5 MB for fast local persistence.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        cfg.logoDataUrl = reader.result;
        OMDB.save();
        OMApp.syncBranding();
        OMApp.toast('Custom logo uploaded and synchronized across all modules.', 'success');
      };
      reader.readAsDataURL(file);
    });

    container.querySelector('#set-logo-reset').addEventListener('click', () => {
      cfg.logoDataUrl = 'assets/logo/om-emblem.svg';
      OMDB.save();
      OMApp.syncBranding();
      OMApp.toast('Default metallic OM PICTURES emblem restored.', 'info');
    });

    container.querySelector('#settings-auth-form').addEventListener('submit', (e) => {
      e.preventDefault();
      cfg.authorizedEmail = document.getElementById('set-auth-email').value.trim();
      cfg.authMode = document.getElementById('set-auth-mode').value;
      cfg.otpBackendUrl = document.getElementById('set-otp-url').value.trim();
      OMDB.logAudit('SECURITY_CONFIG_UPDATED', `Auth mode: ${cfg.authMode}`);
      OMDB.save();
      OMApp.toast('Security configuration saved.', 'success');
    });

    container.querySelector('#btn-export-json').addEventListener('click', () => {
      const json = OMDB.exportJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `OM-PICTURES-CommandOS-Backup-${OMUtils.todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      OMApp.toast('Full JSON backup downloaded.', 'success');
    });

    container.querySelector('#inp-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          if (!confirm('Importing a backup will overwrite your current workspace data. Continue?')) return;
          OMDB.importJSON(reader.result);
          OMApp.syncBranding();
          OMApp.toast('Workspace backup restored successfully!', 'success');
        } catch (err) {
          OMApp.toast(`Backup restore failed: ${err.message}`, 'error');
        }
      };
      reader.readAsText(file);
    });

    container.querySelector('#btn-reset-workspace').addEventListener('click', () => {
      if (!confirm('WARNING: Export a JSON backup first! Are you sure you want to permanently wipe and reset all OM PICTURES Command OS data?')) return;
      const confirmWord = prompt('Type RESET in capital letters to confirm complete workspace reset:');
      if (confirmWord !== 'RESET') {
        OMApp.toast('Workspace reset cancelled.', 'info');
        return;
      }
      OMDB.resetAll();
      OMApp.syncBranding();
      OMApp.toast('Workspace has been reset to clean defaults.', 'success');
    });
  }

  return { render };
})();

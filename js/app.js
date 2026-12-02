/* ==========================================================================
   OM PICTURES — MAIN APPLICATION CONTROLLER
   Routing, 6-Digit OTP Security Gate, Bounce/Revolve/Burst Unlock Sequence,
   Inactivity Auto-Lock, Theme Switcher, Modal/Toast Manager & PWA Registration.
   ========================================================================== */
window.OMApp = (() => {
  'use strict';

  const SESSION_KEY = 'OM_COMMAND_OS_UNLOCKED_SESSION';
  let currentRoute = 'dashboard';
  let activeOtpCode = '';
  let otpExpiresAt = 0;
  let otpTimerInterval = null;
  let inactivityTimer = null;

  const ROUTES = {
    dashboard: () => window.OMDashboard.render(document.getElementById('main-content')),
    finance: () => window.OMFinance.render(document.getElementById('main-content')),
    documents: () => window.OMDocuments.render(document.getElementById('main-content')),
    outreach: () => window.OMOutreach.render(document.getElementById('main-content')),
    reminders: () => window.OMReminders.render(document.getElementById('main-content')),
    projects: () => window.OMProjects.render(document.getElementById('main-content')),
    clients: () => window.OMClients.render(document.getElementById('main-content')),
    execution: () => window.OMExecution.render(document.getElementById('main-content')),
    settings: () => window.OMSettings.render(document.getElementById('main-content'))
  };

  function init() {
    const s = OMDB.load();
    applyTheme(s.settings.theme || 'light');
    syncBranding();
    updateHeaderDate();
    registerServiceWorker();
    setupNetworkBanner();

    // Check if URL is Public Client Payment Portal (?pay=1)
    const params = new URLSearchParams(window.location.search);
    if (params.get('pay') === '1') {
      document.getElementById('auth-lock-screen').classList.add('hidden');
      document.getElementById('app-shell').classList.add('hidden');
      window.OMPay.renderPublicPortal(document.getElementById('public-pay-portal'), params);
      return;
    }

    setupShellListeners();
    setupAuthListeners();

    // Re-render active module whenever DB updates
    OMDB.subscribe(() => {
      updateSidebarIndicators();
      if (!document.getElementById('app-shell').classList.contains('hidden')) {
        renderCurrentRoute();
      }
    });

    // Check active session or lock screen
    if (sessionStorage.getItem(SESSION_KEY) === '1') {
      showAppShell();
    } else {
      lockApplication(false);
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  function syncBranding() {
    const s = OMDB.getState();
    const logoUrl = s.settings.logoDataUrl || 'assets/logo/om-emblem.svg';
    document.querySelectorAll('.brand-logo-img').forEach((img) => {
      img.src = logoUrl;
    });
    const nameEl = document.getElementById('header-studio-name');
    if (nameEl) nameEl.textContent = s.settings.studioName || 'OM PICTURES';
    const authTitle = document.getElementById('auth-title');
    if (authTitle) authTitle.textContent = s.settings.studioName || 'OM PICTURES';
  }

  function updateHeaderDate() {
    const el = document.getElementById('header-current-date');
    if (!el) return;
    el.textContent = new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function updateSidebarIndicators() {
    const s = OMDB.getState();
    const fin = OMDB.getFinancialSummary();
    const pctEl = document.getElementById('sidebar-target-pct');
    const barEl = document.getElementById('sidebar-target-bar');
    if (pctEl) pctEl.textContent = `${fin.targetPercent.toFixed(1)}%`;
    if (barEl) barEl.style.width = `${fin.targetPercent.toFixed(2)}%`;

    const today = OMUtils.todayISO();
    const dueCount = s.reminders.filter((r) => r.status !== 'completed' && r.date <= today).length;
    const badge = document.getElementById('nav-reminder-badge');
    if (badge) {
      badge.textContent = String(dueCount);
      badge.classList.toggle('hidden', dueCount === 0);
    }
  }

  /* ========================================================================
     OTP AUTHENTICATION & LOCK MANAGEMENT
     ======================================================================== */
  function generateAndDispatchOTP() {
    const s = OMDB.getState();
    const banner = document.getElementById('auth-mode-banner');
    const emailDisp = document.getElementById('auth-email-display');
    const feedback = document.getElementById('auth-feedback');
    feedback.textContent = '';

    emailDisp.textContent = `Verification code for ${s.settings.authorizedEmail}`;
    otpExpiresAt = Date.now() + 5 * 60 * 1000; // 5-minute expiry

    if (s.settings.authMode === 'production' && s.settings.otpBackendUrl) {
      banner.innerHTML = `<strong>PRODUCTION MODE:</strong> Requesting secure OTP via configured backend endpoint...`;
      fetch(`${s.settings.otpBackendUrl.replace(/\/$/, '')}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: s.settings.authorizedEmail })
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          banner.innerHTML = `<strong>PRODUCTION MODE:</strong> OTP dispatched to <strong>${OMUtils.escapeHTML(s.settings.authorizedEmail)}</strong>. Valid for 5 minutes.`;
        })
        .catch((err) => {
          banner.innerHTML = `<strong>BACKEND UNREACHABLE:</strong> Could not reach OTP worker (${OMUtils.escapeHTML(err.message)}). Check endpoint in Settings.`;
        });
    } else {
      // Demo Mode: Explicitly labeled as insecure local preview
      activeOtpCode = String(Math.floor(100000 + Math.random() * 900000));
      banner.innerHTML = `
        <strong>DEMO MODE (INSECURE LOCAL PREVIEW):</strong> For development/testing only — not real email security.<br/>
        Demo OTP Code: <span class="mono font-bold" style="font-size:1.05rem;color:#FFFFFF;letter-spacing:0.15em;">${activeOtpCode}</span>
      `;
    }

    startOtpCountdown();
  }

  function startOtpCountdown() {
    clearInterval(otpTimerInterval);
    const timerEl = document.getElementById('otp-timer');
    const tick = () => {
      const rem = Math.max(0, otpExpiresAt - Date.now());
      const mins = String(Math.floor(rem / 60000)).padStart(2, '0');
      const secs = String(Math.floor((rem % 60000) / 1000)).padStart(2, '0');
      timerEl.textContent = rem > 0 ? `Expires in ${mins}:${secs}` : 'OTP EXPIRED';
      if (rem === 0) clearInterval(otpTimerInterval);
    };
    tick();
    otpTimerInterval = setInterval(tick, 1000);
  }

  function setupAuthListeners() {
    const boxes = Array.from(document.querySelectorAll('.otp-box'));
    const authCard = document.getElementById('auth-card');
    const feedback = document.getElementById('auth-feedback');

    boxes.forEach((box, idx) => {
      box.addEventListener('input', (e) => {
        const val = e.target.value.replace(/\D/g, '');
        box.value = val.slice(-1);
        if (box.value && idx < boxes.length - 1) {
          boxes[idx + 1].focus();
        }
        if (boxes.every((b) => b.value.length === 1)) {
          verifyEnteredOTP();
        }
      });

      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          boxes[idx - 1].focus();
          boxes[idx - 1].value = '';
        }
      });

      box.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        pasted.split('').forEach((ch, i) => {
          if (boxes[i]) boxes[i].value = ch;
        });
        if (pasted.length === 6) verifyEnteredOTP();
      });
    });

    document.getElementById('btn-verify-otp').addEventListener('click', verifyEnteredOTP);

    document.getElementById('btn-resend-otp').addEventListener('click', () => {
      boxes.forEach((b) => { b.value = ''; });
      boxes[0]?.focus();
      generateAndDispatchOTP();
      toast('New OTP generated.', 'info');
    });

    document.getElementById('btn-toggle-email').addEventListener('click', () => {
      const box = document.getElementById('auth-change-email-box');
      const inp = document.getElementById('auth-email-input');
      inp.value = OMDB.getState().settings.authorizedEmail;
      box.classList.toggle('hidden');
    });

    document.getElementById('btn-save-auth-email').addEventListener('click', () => {
      const newEmail = document.getElementById('auth-email-input').value.trim();
      if (!newEmail || !newEmail.includes('@')) {
        feedback.textContent = 'Enter a valid email address.';
        return;
      }
      OMDB.getState().settings.authorizedEmail = newEmail;
      OMDB.save(false);
      document.getElementById('auth-change-email-box').classList.add('hidden');
      generateAndDispatchOTP();
    });

    async function verifyEnteredOTP() {
      const code = boxes.map((b) => b.value).join('');
      if (code.length < 6) {
        feedback.textContent = 'Please enter all 6 digits.';
        return;
      }
      if (Date.now() > otpExpiresAt) {
        feedback.textContent = 'This OTP has expired. Click Resend OTP.';
        triggerAuthShake();
        return;
      }

      const s = OMDB.getState();
      if (s.settings.authMode === 'production' && s.settings.otpBackendUrl) {
        try {
          const res = await fetch(`${s.settings.otpBackendUrl.replace(/\/$/, '')}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: s.settings.authorizedEmail, otp: code })
          });
          if (!res.ok) throw new Error('Invalid or expired OTP');
          playUnlockSequenceAndEnter();
        } catch (err) {
          feedback.textContent = err.message || 'Verification failed.';
          triggerAuthShake();
        }
      } else {
        if (code === activeOtpCode) {
          playUnlockSequenceAndEnter();
        } else {
          feedback.textContent = 'Incorrect OTP code. Please try again.';
          triggerAuthShake();
          boxes.forEach((b) => { b.value = ''; });
          boxes[0]?.focus();
        }
      }
    }

    function triggerAuthShake() {
      authCard.classList.remove('error-shake');
      void authCard.offsetWidth;
      authCard.classList.add('error-shake');
    }
  }

  function playUnlockSequenceAndEnter() {
    clearInterval(otpTimerInterval);
    sessionStorage.setItem(SESSION_KEY, '1');
    const lockScreen = document.getElementById('auth-lock-screen');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      lockScreen.classList.add('hidden');
      showAppShell();
      return;
    }

    lockScreen.classList.add('unlocking');
    setTimeout(() => {
      lockScreen.classList.remove('unlocking');
      lockScreen.classList.add('hidden');
      showAppShell();
    }, 1050); // 950–1150ms Bounce -> Revolve -> Burst sequence
  }

  function showAppShell() {
    document.getElementById('app-shell').classList.remove('hidden');
    updateSidebarIndicators();
    renderCurrentRoute();
    resetInactivityTimer();
  }

  function lockApplication(showToastMsg = true) {
    sessionStorage.removeItem(SESSION_KEY);
    clearTimeout(inactivityTimer);
    document.getElementById('app-shell').classList.add('hidden');
    const lockScreen = document.getElementById('auth-lock-screen');
    lockScreen.classList.remove('hidden', 'unlocking');
    document.querySelectorAll('.otp-box').forEach((b) => { b.value = ''; });
    generateAndDispatchOTP();
    setTimeout(() => document.querySelector('.otp-box')?.focus(), 50);
    if (showToastMsg) toast('Command OS locked.', 'info');
  }

  function resetInactivityTimer() {
    clearTimeout(inactivityTimer);
    const mins = Math.max(1, Number(OMDB.getState().settings.inactivityLockMinutes) || 15);
    inactivityTimer = setTimeout(() => {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        lockApplication(true);
      }
    }, mins * 60 * 1000);
  }

  /* ========================================================================
     NAVIGATION & SHELL CONTROLS
     ======================================================================== */
  function setupShellListeners() {
    const sideNav = document.getElementById('side-nav');
    const backdrop = document.getElementById('drawer-backdrop');

    // Top-left three vertical bars (|||) menu toggle
    document.getElementById('btn-menu-toggle').addEventListener('click', () => {
      if (window.innerWidth <= 820) {
        sideNav.classList.toggle('mobile-open');
        backdrop.classList.toggle('hidden', !sideNav.classList.contains('mobile-open'));
      } else {
        sideNav.classList.toggle('collapsed');
      }
    });

    const closeMobileDrawer = () => {
      sideNav.classList.remove('mobile-open');
      backdrop.classList.add('hidden');
    };

    document.getElementById('btn-close-drawer').addEventListener('click', closeMobileDrawer);
    backdrop.addEventListener('click', closeMobileDrawer);

    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.dataset.route);
        closeMobileDrawer();
      });
    });

    document.getElementById('header-brand-click').addEventListener('click', () => navigate('dashboard'));
    document.getElementById('btn-header-settings').addEventListener('click', () => navigate('settings'));
    document.getElementById('btn-lock-app').addEventListener('click', () => lockApplication(true));

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const s = OMDB.getState();
      s.settings.theme = s.settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(s.settings.theme);
      OMDB.save(false);
    });

    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('global-modal').addEventListener('click', (e) => {
      if (e.target.id === 'global-modal') closeModal();
    });

    ['click', 'keydown', 'touchstart'].forEach((evt) => {
      document.addEventListener(evt, resetInactivityTimer, { passive: true });
    });
  }

  function navigate(route) {
    if (!ROUTES[route]) return;
    currentRoute = route;
    document.querySelectorAll('[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === route);
    });
    renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrentRoute() {
    const fn = ROUTES[currentRoute] || ROUTES.dashboard;
    fn();
  }

  function openModal(title, htmlContent) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = htmlContent;
    document.getElementById('global-modal').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('global-modal').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function setupNetworkBanner() {
    const pill = document.getElementById('offline-indicator');
    const syncNet = () => pill?.classList.toggle('hidden', navigator.onLine);
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);
    syncNet();
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    navigate,
    openModal,
    closeModal,
    toast,
    syncBranding,
    lockApplication
  };
})();

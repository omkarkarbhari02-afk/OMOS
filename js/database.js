/* ==========================================================================
   OM PICTURES — CENTRAL DATA ARCHITECTURE & PERSISTENCE ENGINE
   Single Source of Truth across Finance, OM PAY, Documents, Clients, Projects,
   Outreach, Reminders, Execution & Settings.
   ========================================================================== */
window.OMDB = (() => {
  'use strict';

  const STORAGE_KEY = 'OM_PICTURES_COMMAND_OS_DB_V1';
  const SCHEMA_VERSION = 1;

  const DEFAULT_RATE_CARD = {
    websitePackages: [
      {
        id: 'rc_web_1',
        name: 'Business Website',
        pricePaise: 999900,
        description: 'Custom responsive multi-page corporate or local business website.',
        deliverables: 'Up to 5 pages, mobile-first UI, WhatsApp lead button, SEO setup, Cloudflare deployment',
        notes: '50% advance, 50% before final launch.'
      },
      {
        id: 'rc_web_2',
        name: 'Gym Website (3D Signature)',
        pricePaise: 1499900,
        description: 'High-impact fitness club website with interactive 3D visuals & owner panel.',
        deliverables: 'Interactive 3D showcase, membership plans, trial booking CTA, self-service owner editor',
        notes: 'Includes 30 days complimentary launch support.'
      },
      {
        id: 'rc_web_3',
        name: 'High-Converting Landing Page',
        pricePaise: 599900,
        description: 'Single-page campaign or product launch page engineered for conversions.',
        deliverables: 'Custom copy structure, fast load speed, direct WhatsApp/UPI CTA, analytics ready',
        notes: 'Delivery within 3–4 working days.'
      },
      {
        id: 'rc_web_4',
        name: 'Website Redesign & Speed Overhaul',
        pricePaise: 799900,
        description: 'Modern visual transformation and mobile optimization for outdated websites.',
        deliverables: 'UI/UX overhaul, mobile responsiveness fix, Core Web Vitals optimization',
        notes: 'Content migration included.'
      },
      {
        id: 'rc_web_5',
        name: 'Monthly Care & Maintenance',
        pricePaise: 199900,
        description: 'Ongoing content updates, uptime monitoring, and security backups.',
        deliverables: 'Up to 4 content/banner updates/month, SSL & DNS monitoring, priority support',
        notes: 'Billed monthly.'
      }
    ],
    videoPackages: [
      {
        id: 'rc_vid_1',
        name: 'High-Retention Reels Pack (4 Reels)',
        pricePaise: 399900,
        description: 'Dynamic vertical edits with kinetic captions, sound design, and pacing.',
        deliverables: '4 edited vertical 1080x1920 reels, colour grade, SFX, 2 revision rounds',
        notes: 'Raw footage provided by client.'
      },
      {
        id: 'rc_vid_2',
        name: 'Promotional Brand Film / Ad',
        pricePaise: 699900,
        description: 'Cinematic commercial promo video for gyms, clinics, and local brands.',
        deliverables: '45–90 sec master cut, motion titles, licensed music, colour grading',
        notes: 'Includes vertical + widescreen exports.'
      },
      {
        id: 'rc_vid_3',
        name: 'Business Explainer / Corporate Video',
        pricePaise: 899900,
        description: 'Structured brand story, founder intro, or product showcase video.',
        deliverables: '2–3 min 4K/1080p master, lower thirds, B-roll pacing, clean audio mix',
        notes: 'Script structure guidance included.'
      },
      {
        id: 'rc_vid_4',
        name: 'Custom Motion / SaaS Promo Edit',
        pricePaise: 499900,
        description: 'UI showcase, app promo, or custom typography motion edit.',
        deliverables: '30–60 sec high-FPS motion edit, custom transitions, brand palette sync',
        notes: '50% advance required.'
      }
    ]
  };

  function getDefaultState() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        studioName: 'OM PICTURES',
        logoDataUrl: 'assets/logo/om-emblem.svg',
        email: 'studio@ompictures.in',
        phone: '',
        whatsapp: '',
        upiId: 'ompictures@upi',
        authorizedEmail: 'studio@ompictures.in',
        authMode: 'demo', // 'demo' | 'production'
        otpBackendUrl: '',
        inactivityLockMinutes: 15,
        theme: 'light',
        financialTargetPaise: 44100000, // ₹4,41,000
        targetDeadline: '2027-01-15',
        openingBalancePaise: 0,
        manualTargetBoostPaise: 0,
        defaultPaymentNote: 'OM PICTURES Creative & Web Services',
        invoicePrefix: 'OMP-INV-',
        quotePrefix: 'OMP-QTN-',
        nextInvoiceSeq: 101,
        nextQuoteSeq: 101
      },
      clients: [],
      projects: [],
      quotations: [],
      invoices: [],
      paymentRequests: [],
      transactions: [],
      outreach: [],
      reminders: [],
      tasks: [],
      dailyTargets: {
        coldCalls: 40,
        whatsappDms: 25,
        followUps: 10,
        clientMeetings: 2,
        deliveries: 1
      },
      dailyReviews: [],
      rateCard: JSON.parse(JSON.stringify(DEFAULT_RATE_CARD)),
      auditLog: []
    };
  }

  let state = null;
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = getDefaultState();
        save(false);
        return state;
      }
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      state = {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) },
        dailyTargets: { ...def.dailyTargets, ...(parsed.dailyTargets || {}) },
        rateCard: {
          websitePackages: Array.isArray(parsed?.rateCard?.websitePackages)
            ? parsed.rateCard.websitePackages
            : def.rateCard.websitePackages,
          videoPackages: Array.isArray(parsed?.rateCard?.videoPackages)
            ? parsed.rateCard.videoPackages
            : def.rateCard.videoPackages
        },
        clients: Array.isArray(parsed.clients) ? parsed.clients : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        quotations: Array.isArray(parsed.quotations) ? parsed.quotations : [],
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
        paymentRequests: Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        outreach: Array.isArray(parsed.outreach) ? parsed.outreach : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        dailyReviews: Array.isArray(parsed.dailyReviews) ? parsed.dailyReviews : [],
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : []
      };
    } catch (err) {
      console.error('Corrupted local database recovered safely:', err);
      state = getDefaultState();
    }
    return state;
  }

  function save(notify = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist state to localStorage:', err);
      if (window.OMApp) {
        window.OMApp.toast('Storage warning: Browser storage limit reached. Export a JSON backup.', 'error');
      }
    }
    if (notify) {
      listeners.forEach((fn) => {
        try { fn(state); } catch (e) { console.error(e); }
      });
    }
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function logAudit(action, details) {
    const s = getState();
    s.auditLog.unshift({
      id: OMUtils.uid('aud'),
      timestamp: new Date().toISOString(),
      action,
      details
    });
    if (s.auditLog.length > 250) s.auditLog.length = 250;
  }

  // Calculate pure invoice financials in integer paise
  function computeInvoiceTotals(inv) {
    const items = Array.isArray(inv.items) ? inv.items : [];
    let subtotalPaise = 0;
    items.forEach((item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const ratePaise = Math.max(0, Math.round(Number(item.ratePaise) || 0));
      subtotalPaise += Math.round(qty * ratePaise);
    });
    const discountPaise = Math.min(subtotalPaise, Math.max(0, Math.round(Number(inv.discountPaise) || 0)));
    const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
    const taxRate = Math.max(0, Number(inv.taxPercent) || 0);
    const taxPaise = Math.round((taxablePaise * taxRate) / 100);
    const totalPaise = taxablePaise + taxPaise;

    // Sum verified payments linked to this invoice + verified advance
    const s = getState();
    const linkedTxPaise = s.transactions
      .filter((t) => t.type === 'payment_received' && t.status === 'verified' && t.invoiceId === inv.id && !t.voided)
      .reduce((sum, t) => sum + Math.max(0, Math.round(t.amountPaise || 0)), 0);

    const advancePaise = Math.max(0, Math.round(Number(inv.advancePaidPaise) || 0));
    const totalPaidPaise = advancePaise + linkedTxPaise;
    const balanceDuePaise = Math.max(0, totalPaise - totalPaidPaise);

    return {
      subtotalPaise,
      discountPaise,
      taxablePaise,
      taxPaise,
      totalPaise,
      totalPaidPaise,
      balanceDuePaise,
      isPaid: totalPaise > 0 && balanceDuePaise === 0
    };
  }

  // Recompute project received and pending balances from verified transactions
  function syncProjectFinancials(projectId) {
    if (!projectId) return;
    const s = getState();
    const proj = s.projects.find((p) => p.id === projectId);
    if (!proj) return;

    const verifiedReceived = s.transactions
      .filter((t) => t.type === 'payment_received' && t.status === 'verified' && !t.voided && t.projectId === projectId)
      .reduce((sum, t) => sum + Math.max(0, Math.round(t.amountPaise || 0)), 0);

    proj.receivedPaise = verifiedReceived;
    proj.pendingPaise = Math.max(0, Math.round(proj.valuePaise || 0) - verifiedReceived);
  }

  // Record a verified payment safely without duplicates
  function recordVerifiedPayment({
    amountPaise,
    clientId = '',
    clientName = '',
    projectId = '',
    invoiceId = '',
    paymentRequestId = '',
    method = 'UPI',
    reference = '',
    date = OMUtils.todayISO(),
    notes = ''
  }) {
    const s = getState();
    const cleanAmt = Math.max(0, Math.round(Number(amountPaise) || 0));
    if (cleanAmt <= 0) return null;

    // Prevent duplicate posting for the same paymentRequestId
    if (paymentRequestId) {
      const existing = s.transactions.find(
        (t) => t.paymentRequestId === paymentRequestId && t.type === 'payment_received' && !t.voided
      );
      if (existing) return existing;
    }

    const tx = {
      id: OMUtils.uid('txn'),
      type: 'payment_received',
      amountPaise: cleanAmt,
      clientId,
      partyOrCategory: clientName || 'Client Payment',
      projectId,
      invoiceId,
      paymentRequestId,
      date,
      method,
      reference,
      notes,
      status: 'verified',
      voided: false,
      createdAt: new Date().toISOString()
    };

    s.transactions.unshift(tx);
    if (projectId) syncProjectFinancials(projectId);
    logAudit('VERIFIED_PAYMENT_RECORDED', `${OMUtils.formatINR(cleanAmt)} from ${tx.partyOrCategory} (Ref: ${reference || 'N/A'})`);
    save();
    return tx;
  }

  // Central Financial KPIs Calculator (Strict separation of verified cash vs pending)
  function getFinancialSummary() {
    const s = getState();
    const today = OMUtils.todayISO();
    const monthPrefix = today.slice(0, 7);

    let verifiedIncomePaise = 0;
    let totalExpensesPaise = 0;
    let totalRefundsPaise = 0;
    let adjustmentsPaise = 0;
    let monthlyRevenuePaise = 0;
    let todayCollectionsPaise = 0;

    s.transactions.forEach((tx) => {
      if (tx.voided) return;
      const amt = Math.round(Number(tx.amountPaise) || 0);
      if (tx.type === 'payment_received' && tx.status === 'verified') {
        verifiedIncomePaise += amt;
        if ((tx.date || '').startsWith(monthPrefix)) monthlyRevenuePaise += amt;
        if (tx.date === today) todayCollectionsPaise += amt;
      } else if (tx.type === 'expense' && tx.status !== 'cancelled') {
        totalExpensesPaise += amt;
      } else if (tx.type === 'refund' && tx.status === 'verified') {
        totalRefundsPaise += amt;
      } else if (tx.type === 'adjustment' && tx.status === 'verified') {
        adjustmentsPaise += amt;
      }
    });

    const netIncomePaise = verifiedIncomePaise - totalRefundsPaise + adjustmentsPaise;
    const openingPaise = Math.round(Number(s.settings.openingBalancePaise) || 0);
    const netCashPaise = openingPaise + netIncomePaise - totalExpensesPaise;

    // Pending receivables from invoices
    let pendingReceivablesPaise = 0;
    s.invoices.forEach((inv) => {
      if (inv.status === 'cancelled' || inv.status === 'draft') return;
      const totals = computeInvoiceTotals(inv);
      pendingReceivablesPaise += totals.balanceDuePaise;
    });

    // Outstanding project balances
    let outstandingProjectsPaise = 0;
    s.projects.forEach((p) => {
      if (p.stage === 'Lost') return;
      syncProjectFinancials(p.id);
      outstandingProjectsPaise += Math.max(0, p.pendingPaise || 0);
    });

    const targetPaise = Math.max(100, Math.round(Number(s.settings.financialTargetPaise) || 44100000));
    const manualBoostPaise = Math.max(0, Math.round(Number(s.settings.manualTargetBoostPaise) || 0));
    const targetProgressPaise = netIncomePaise + manualBoostPaise;
    const targetRemainingPaise = Math.max(0, targetPaise - targetProgressPaise);
    const targetPercent = Math.min(100, Math.max(0, (targetProgressPaise / targetPaise) * 100));

    return {
      verifiedIncomePaise,
      netIncomePaise,
      totalExpensesPaise,
      totalRefundsPaise,
      openingPaise,
      netCashPaise,
      pendingReceivablesPaise,
      outstandingProjectsPaise,
      monthlyRevenuePaise,
      todayCollectionsPaise,
      targetPaise,
      manualBoostPaise,
      targetProgressPaise,
      targetRemainingPaise,
      targetPercent
    };
  }

  function exportJSON() {
    return JSON.stringify(getState(), null, 2);
  }

  function importJSON(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !Array.isArray(parsed.transactions)) {
      throw new Error('Invalid OM PICTURES Command OS backup file structure.');
    }
    const def = getDefaultState();
    state = {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...parsed.settings },
      dailyTargets: { ...def.dailyTargets, ...(parsed.dailyTargets || {}) }
    };
    logAudit('BACKUP_IMPORTED', 'Full workspace JSON backup restored.');
    save();
    return state;
  }

  function resetAll() {
    state = getDefaultState();
    logAudit('WORKSPACE_RESET', 'Complete workspace reset performed by user.');
    save();
    return state;
  }

  return {
    load,
    save,
    getState,
    subscribe,
    logAudit,
    computeInvoiceTotals,
    syncProjectFinancials,
    recordVerifiedPayment,
    getFinancialSummary,
    exportJSON,
    importJSON,
    resetAll
  };
})();

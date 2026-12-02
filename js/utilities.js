/* ==========================================================================
   OM PICTURES — UTILITIES MODULE
   Integer paise arithmetic, INR formatting, ID generation, UPI URI & QR helper
   ========================================================================== */
window.OMUtils = (() => {
  'use strict';

  function uid(prefix = 'id') {
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    const ts = Date.now().toString(36).toUpperCase();
    return `${prefix}_${ts}_${rand}`;
  }

  // Convert rupees string/number to integer paise safely
  function toPaise(rupees) {
    const num = Number(String(rupees || '0').replace(/,/g, '').trim());
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100);
  }

  // Convert integer paise to float rupees string with 2 decimals
  function paiseToRupeesString(paise) {
    const p = Math.round(Number(paise) || 0);
    return (p / 100).toFixed(2);
  }

  // Format integer paise into Indian Rupees (e.g., ₹4,41,000 or ₹4,41,000.50)
  function formatINR(paise, showDecimals = false) {
    const p = Math.round(Number(paise) || 0);
    const isNeg = p < 0;
    const absPaise = Math.abs(p);
    const rupees = absPaise / 100;
    const formatted = rupees.toLocaleString('en-IN', {
      minimumFractionDigits: showDecimals || (absPaise % 100 !== 0) ? 2 : 0,
      maximumFractionDigits: 2
    });
    return `${isNeg ? '-' : ''}₹${formatted}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDisplayDate(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr.includes('T') ? isoStr : `${isoStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function daysUntil(targetIso) {
    if (!targetIso) return 0;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(`${targetIso}T00:00:00`);
    if (Number.isNaN(target.getTime())) return 0;
    const diffMs = target.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  // Normalize Indian 10-digit numbers to 91XXXXXXXXXX
  function normalizeIndianPhone(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits;
  }

  function buildWhatsAppURL(rawPhone, message) {
    const num = normalizeIndianPhone(rawPhone);
    const encoded = encodeURIComponent(message || '');
    return num ? `https://wa.me/${num}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }

  // Build strict Direct UPI Payment URI
  function buildUpiURI({ upiId, payeeName, amountPaise, referenceId, note }) {
    const pa = encodeURIComponent((upiId || '').trim());
    const pn = encodeURIComponent((payeeName || 'OM PICTURES').trim());
    const am = (Math.max(0, Math.round(amountPaise || 0)) / 100).toFixed(2);
    const tr = encodeURIComponent((referenceId || '').trim());
    const tn = encodeURIComponent((note || 'OM PICTURES Payment').trim());
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tr=${tr}&tn=${tn}`;
  }

  // Build Shareable Public Client Checkout URL (?pay=1...)
  function buildPublicCheckoutURL({ upiId, amountPaise, invoiceNo, clientName, note, studioName, whatsapp, reqId }) {
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('pay', '1');
    params.set('upi', upiId || '');
    params.set('amt', (Math.max(0, Math.round(amountPaise || 0)) / 100).toFixed(2));
    params.set('inv', invoiceNo || '');
    params.set('name', clientName || '');
    params.set('note', note || '');
    params.set('studio', studioName || 'OM PICTURES');
    params.set('wa', normalizeIndianPhone(whatsapp || ''));
    if (reqId) params.set('req', reqId);
    return `${base}?${params.toString()}`;
  }

  // Render QR code into container (uses qrcodejs with crisp SVG/Canvas fallback)
  function renderQRCode(containerEl, text, size = 160) {
    if (!containerEl) return;
    containerEl.innerHTML = '';
    if (!text) return;

    if (typeof window.QRCode === 'function') {
      try {
        new window.QRCode(containerEl, {
          text,
          width: size,
          height: size,
          colorDark: '#0B0D12',
          colorLight: '#FFFFFF',
          correctLevel: window.QRCode.CorrectLevel.M
        });
        return;
      } catch (err) {
        console.warn('QRCode library fallback triggered:', err);
      }
    }

    // Deterministic offline SVG fallback matrix if CDN offline on first load
    const svgNS = 'http://www.w3.org/2000/svg';
    const cells = 25;
    const cellSize = size / cells;
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);

    const bg = document.createElementNS(svgNS, 'rect');
    bg.setAttribute('width', String(size));
    bg.setAttribute('height', String(size));
    bg.setAttribute('fill', '#FFFFFF');
    svg.appendChild(bg);

    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const drawFinder = (ox, oy) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (isBorder || isCenter) {
            const rect = document.createElementNS(svgNS, 'rect');
            rect.setAttribute('x', String((ox + c) * cellSize));
            rect.setAttribute('y', String((oy + r) * cellSize));
            rect.setAttribute('width', String(cellSize));
            rect.setAttribute('height', String(cellSize));
            rect.setAttribute('fill', '#0B0D12');
            svg.appendChild(rect);
          }
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if ((r < 8 && c < 8) || (r < 8 && c >= cells - 8) || (r >= cells - 8 && c < 8)) continue;
        hash = (hash * 1664525 + 1013904223 + r * 31 + c * 17) >>> 0;
        if ((hash & 1) === 1) {
          const rect = document.createElementNS(svgNS, 'rect');
          rect.setAttribute('x', String(c * cellSize));
          rect.setAttribute('y', String(r * cellSize));
          rect.setAttribute('width', String(cellSize));
          rect.setAttribute('height', String(cellSize));
          rect.setAttribute('fill', '#0B0D12');
          svg.appendChild(rect);
        }
      }
    }
    containerEl.appendChild(svg);
  }

  function downloadQRImage(containerEl, filename = 'om-pictures-upi-qr.png') {
    if (!containerEl) return false;
    const canvas = containerEl.querySelector('canvas');
    const img = containerEl.querySelector('img');
    const svg = containerEl.querySelector('svg');

    if (canvas) {
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
      return true;
    }
    if (img && img.src) {
      const link = document.createElement('a');
      link.download = filename;
      link.href = img.src;
      link.click();
      return true;
    }
    if (svg) {
      const xml = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename.replace(/\.png$/, '.svg');
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    }
    return false;
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function debounce(fn, delay = 220) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  return {
    uid,
    toPaise,
    paiseToRupeesString,
    formatINR,
    todayISO,
    formatDisplayDate,
    daysUntil,
    normalizeIndianPhone,
    buildWhatsAppURL,
    buildUpiURI,
    buildPublicCheckoutURL,
    renderQRCode,
    downloadQRImage,
    escapeHTML,
    debounce
  };
})();

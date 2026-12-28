// ProjectForge AI - Minimal Editorial SVG Charts Module
// Lightweight, zero-dependency, accessible, real-data-only visualizations
// matching the monochrome charcoal & off-white BizLink aesthetic.
// (Note: Recharts requires React; this module delivers equivalent interactive
// analytics directly inside Flask/Jinja without rebuilding the frontend.)

const PFCharts = {
  tooltipEl: null,

  ensureTooltip() {
    if (!this.tooltipEl) {
      const tip = document.createElement('div');
      tip.className = 'pf-chart-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.id = 'pfChartTooltip';
      document.body.appendChild(tip);
      this.tooltipEl = tip;
    }
    return this.tooltipEl;
  },

  showTooltip(e, title, detail) {
    const tip = this.ensureTooltip();
    tip.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = title;
    const span = document.createElement('span');
    span.textContent = detail;
    tip.appendChild(strong);
    tip.appendChild(span);

    let x = e.clientX;
    let y = e.clientY;
    if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
      const rect = e.target.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top;
    }
    tip.style.left = `${x}px`;
    tip.style.top = `${y - 8}px`;
    tip.classList.add('visible');
  },

  hideTooltip() {
    if (this.tooltipEl) {
      this.tooltipEl.classList.remove('visible');
    }
  },

  shouldAnimate() {
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  },

  truncate(str, maxLen = 12) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
  },

  // ── 1. Vertical Bar Chart (SVG) ────────────────────────────────────────────
  // data: [{ label: string, value: number, sublabel?: string, secondary?: boolean }]
  renderBarChart(containerOrId, data, options = {}) {
    const el = typeof containerOrId === 'string' ? document.getElementById(containerOrId) : containerOrId;
    if (!el) return;
    el.innerHTML = '';

    if (!Array.isArray(data) || data.length === 0) {
      el.innerHTML = '<div style="color:var(--text-muted);font-size:12.5px;padding:32px 0;text-align:center;">No data available for chart.</div>';
      return;
    }

    const width = options.width || 560;
    const height = options.height || 195;
    const padTop = 18;
    const padRight = 14;
    const padBottom = 38;
    const padLeft = 40;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const maxVal = Math.max(...data.map(d => Number(d.value) || 0), 1);
    const yTickCount = 4;
    const unitPrefix = options.unitPrefix || '';
    const unitSuffix = options.unitSuffix || '';
    const formatVal = options.formatValue || (v => `${unitPrefix}${v.toLocaleString('en-IN')}${unitSuffix}`);

    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('class', 'pf-chart-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.ariaLabel || 'Bar chart');

    // Hatched pattern for secondary bars (matches reference graphic)
    const patId = 'pfHatch_' + Math.random().toString(36).slice(2, 8);
    const defs = document.createElementNS(ns, 'defs');
    defs.innerHTML = `
      <pattern id="${patId}" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#f1f2e9"/>
        <line x1="0" y1="0" x2="0" y2="6" stroke="#b9b9b1" stroke-width="2"/>
      </pattern>
    `;
    svg.appendChild(defs);

    // Gridlines + Y labels
    for (let i = 0; i <= yTickCount; i++) {
      const ratio = i / yTickCount;
      const y = padTop + plotH - ratio * plotH;
      const tickVal = Math.round(maxVal * ratio);

      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', padLeft);
      line.setAttribute('x2', width - padRight);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', i === 0 ? '#d8d8d2' : '#efefeb');
      line.setAttribute('stroke-width', '1');
      svg.appendChild(line);

      const txt = document.createElementNS(ns, 'text');
      txt.setAttribute('x', padLeft - 8);
      txt.setAttribute('y', y + 3.5);
      txt.setAttribute('text-anchor', 'end');
      txt.setAttribute('font-size', '10');
      txt.setAttribute('fill', '#8a8a83');
      txt.setAttribute('font-family', 'JetBrains Mono, monospace');
      txt.textContent = tickVal >= 1000 ? `${(tickVal / 1000).toFixed(tickVal % 1000 === 0 ? 0 : 1)}k` : `${tickVal}`;
      svg.appendChild(txt);
    }

    const slotW = plotW / data.length;
    const barW = Math.min(34, Math.max(12, slotW * 0.56));
    const bars = [];

    data.forEach((d, idx) => {
      const val = Number(d.value) || 0;
      const h = Math.max(val > 0 ? 3 : 0, (val / maxVal) * plotH);
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + plotH - h;

      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', y);
      rect.setAttribute('width', barW);
      rect.setAttribute('height', h);
      rect.setAttribute('rx', '4');
      rect.setAttribute('fill', d.secondary ? `url(#${patId})` : (d.color || '#1b1c1a'));
      if (d.secondary) {
        rect.setAttribute('stroke', '#c9c9c2');
        rect.setAttribute('stroke-width', '1');
      }
      rect.setAttribute('class', 'pf-chart-bar');
      rect.setAttribute('tabindex', '0');
      rect.setAttribute('aria-label', `${d.label}: ${formatVal(val)}`);
      rect.style.transformBox = 'fill-box';
      rect.style.transformOrigin = 'bottom center';

      const detailText = d.sublabel ? `${formatVal(val)} · ${d.sublabel}` : formatVal(val);
      rect.addEventListener('mouseenter', e => this.showTooltip(e, d.label, detailText));
      rect.addEventListener('mousemove', e => this.showTooltip(e, d.label, detailText));
      rect.addEventListener('mouseleave', () => this.hideTooltip());
      rect.addEventListener('focus', e => this.showTooltip(e, d.label, detailText));
      rect.addEventListener('blur', () => this.hideTooltip());
      svg.appendChild(rect);
      bars.push(rect);

      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', x + barW / 2);
      label.setAttribute('y', padTop + plotH + 17);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-size', '10');
      label.setAttribute('fill', '#5c5c57');
      label.setAttribute('font-family', 'Plus Jakarta Sans, Inter, sans-serif');
      label.textContent = this.truncate(d.label, data.length >= 8 ? 7 : (data.length > 5 ? 11 : 16));
      svg.appendChild(label);
    });

    el.appendChild(svg);

    if (this.shouldAnimate() && bars.length > 0) {
      if (window.Motion && typeof window.Motion.animate === 'function') {
        try {
          window.Motion.animate(
            bars,
            { transform: ['scaleY(0.06)', 'scaleY(1)'], opacity: [0.35, 1] },
            { duration: 0.36, delay: window.Motion.stagger ? window.Motion.stagger(0.03) : 0, easing: [0.22, 1, 0.36, 1] }
          );
        } catch (err) {
          // Non-blocking fallback
        }
      }
    }
  },

  // ── 2. Donut / Ring Chart (SVG) ────────────────────────────────────────────
  // segments: [{ label: string, value: number, color: string }]
  renderDonutChart(containerOrId, segments, options = {}) {
    const el = typeof containerOrId === 'string' ? document.getElementById(containerOrId) : containerOrId;
    if (!el) return;
    el.innerHTML = '';

    const clean = (segments || []).filter(s => (Number(s.value) || 0) > 0);
    const total = clean.reduce((sum, s) => sum + Number(s.value), 0);

    if (total === 0) {
      el.innerHTML = '<div style="color:var(--text-muted);font-size:12.5px;padding:32px 0;text-align:center;">No items to visualize.</div>';
      return;
    }

    const size = 148;
    const stroke = 18;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const ns = 'http://www.w3.org/2000/svg';

    const wrap = document.createElement('div');
    wrap.className = 'pf-donut-wrap';

    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.ariaLabel || 'Distribution chart');

    // Track ring
    const track = document.createElementNS(ns, 'circle');
    track.setAttribute('cx', size / 2);
    track.setAttribute('cy', size / 2);
    track.setAttribute('r', r);
    track.setAttribute('fill', 'none');
    track.setAttribute('stroke', '#f1f2e9');
    track.setAttribute('stroke-width', stroke);
    svg.appendChild(track);

    let offset = 0;
    clean.forEach(seg => {
      const val = Number(seg.value);
      const frac = val / total;
      const dash = Math.max(0, frac * circ - 2);
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', size / 2);
      circle.setAttribute('cy', size / 2);
      circle.setAttribute('r', r);
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke', seg.color || '#1b1c1a');
      circle.setAttribute('stroke-width', stroke);
      circle.setAttribute('stroke-dasharray', `${dash} ${circ}`);
      circle.setAttribute('stroke-dashoffset', `${-offset}`);
      circle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
      circle.setAttribute('class', 'pf-chart-bar');
      circle.setAttribute('tabindex', '0');

      const pct = Math.round(frac * 100);
      const detail = `${val} (${pct}%)`;
      circle.addEventListener('mouseenter', e => this.showTooltip(e, seg.label, detail));
      circle.addEventListener('mousemove', e => this.showTooltip(e, seg.label, detail));
      circle.addEventListener('mouseleave', () => this.hideTooltip());
      circle.addEventListener('focus', e => this.showTooltip(e, seg.label, detail));
      circle.addEventListener('blur', () => this.hideTooltip());
      svg.appendChild(circle);
      offset += frac * circ;
    });

    // Center total label
    const centerVal = document.createElementNS(ns, 'text');
    centerVal.setAttribute('x', size / 2);
    centerVal.setAttribute('y', size / 2 + 2);
    centerVal.setAttribute('text-anchor', 'middle');
    centerVal.setAttribute('font-size', '22');
    centerVal.setAttribute('font-weight', '700');
    centerVal.setAttribute('fill', '#181817');
    centerVal.setAttribute('font-family', 'Plus Jakarta Sans, Inter, sans-serif');
    centerVal.textContent = options.centerValue !== undefined ? String(options.centerValue) : String(total);
    svg.appendChild(centerVal);

    const centerSub = document.createElementNS(ns, 'text');
    centerSub.setAttribute('x', size / 2);
    centerSub.setAttribute('y', size / 2 + 18);
    centerSub.setAttribute('text-anchor', 'middle');
    centerSub.setAttribute('font-size', '10');
    centerSub.setAttribute('fill', '#8a8a83');
    centerSub.setAttribute('font-family', 'Plus Jakarta Sans, Inter, sans-serif');
    centerSub.textContent = options.centerLabel || 'total';
    svg.appendChild(centerSub);

    const legend = document.createElement('div');
    legend.className = 'pf-donut-legend';
    (segments || []).forEach(seg => {
      const row = document.createElement('div');
      row.className = 'pf-donut-row';
      row.innerHTML = `
        <span class="pf-donut-label">
          <span class="pf-donut-swatch" style="background:${seg.color || '#1b1c1a'};"></span>
          <span>${seg.label}</span>
        </span>
        <span class="pf-donut-count">${seg.value}</span>
      `;
      legend.appendChild(row);
    });

    wrap.appendChild(svg);
    wrap.appendChild(legend);
    el.appendChild(wrap);
  },

  // ── 3. Horizontal Distribution Bars (HTML/CSS) ─────────────────────────────
  // items: [{ label: string, value: number, display?: string, muted?: boolean }]
  renderHorizontalBars(containerOrId, items) {
    const el = typeof containerOrId === 'string' ? document.getElementById(containerOrId) : containerOrId;
    if (!el) return;
    el.innerHTML = '';

    if (!Array.isArray(items) || items.length === 0) {
      el.innerHTML = '<div style="color:var(--text-muted);font-size:12.5px;padding:18px 0;text-align:center;">No breakdown available.</div>';
      return;
    }

    const max = Math.max(...items.map(i => Number(i.value) || 0), 1);
    const list = document.createElement('div');
    list.className = 'pf-hbar-list';

    items.forEach(item => {
      const val = Number(item.value) || 0;
      const pct = Math.max(val > 0 ? 4 : 0, Math.round((val / max) * 100));
      const row = document.createElement('div');
      row.className = 'pf-hbar-row';
      row.title = `${item.label}: ${item.display !== undefined ? item.display : val}`;

      const name = document.createElement('span');
      name.className = 'pf-hbar-name';
      name.textContent = item.label;

      const track = document.createElement('div');
      track.className = 'pf-hbar-track';

      const fill = document.createElement('div');
      fill.className = 'pf-hbar-fill' + (item.muted ? ' muted' : '');
      fill.style.width = this.shouldAnimate() ? '0%' : `${pct}%`;
      track.appendChild(fill);

      const num = document.createElement('span');
      num.className = 'pf-hbar-val';
      num.textContent = item.display !== undefined ? String(item.display) : String(val);

      row.appendChild(name);
      row.appendChild(track);
      row.appendChild(num);
      list.appendChild(row);

      if (this.shouldAnimate()) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            fill.style.width = `${pct}%`;
          });
        });
      }
    });

    el.appendChild(list);
  }
};

window.PFCharts = PFCharts;

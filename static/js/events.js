// ProjectForge AI - Hackathons & Events Client

const EventsApp = {
  domain: 'All',
  events: [],

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  async init() {
    this.refreshIcons();
    await this.loadEvents();

    // Check for active blueprint to personalize AI recommendations
    try {
      const activeBp = localStorage.getItem('projectforge_active_blueprint');
      let title = 'IoT Smart System';
      let dom = 'IoT';
      let platform = 'ESP32';

      if (activeBp) {
        const bp = JSON.parse(activeBp);
        title = bp.project_name || title;
        dom = bp.domain || dom;
        platform = bp.platform || platform;
      }

      document.getElementById('aiRecSub').textContent = `Personalized matches for "${title}"`;

      const res = await fetch('/api/events/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_title: title,
          domain: dom,
          platform: platform
        })
      });
      const recData = await res.json();
      if (recData.success && recData.recommendations) {
        this.renderAIRecommendations(recData.recommendations);
      }
    } catch (e) {
      console.error('Failed to load AI recommendations:', e);
    }
  },

  async loadEvents() {
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      if (data.success) {
        this.events = data.events || [];
        this.render(this.events);
      }
    } catch (e) {
      console.error('Failed to load events:', e);
    }
  },

  renderAIRecommendations(recs) {
    const grid = document.getElementById('aiRecGrid');
    if (!grid) return;
    grid.innerHTML = '';

    recs.forEach(r => {
      const el = document.createElement('div');
      el.className = 'ai-rec-item';
      el.innerHTML = `
        <span class="ai-rec-score">${r.ai_match_score || 95}% Match</span>
        <h4 style="font-size:13.5px;margin:0 0 4px 0;color:#181817;">${r.title}</h4>
        <p style="font-size:11.5px;color:#5c5c57;margin:0 0 10px 0;line-height:1.45;">${r.ai_match_reason || 'Great domain alignment'}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="color:#237a57;font-weight:600;font-size:11.5px;">${r.prize_pool ? r.prize_pool.split('+')[0] : 'Prizes'}</span>
          <a href="${r.registration_url}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" style="font-size:11px;padding:3px 8px;">
            <span>Apply</span>
            <i data-lucide="external-link" class="icon-xs"></i>
          </a>
        </div>
      `;
      grid.appendChild(el);
    });

    this.refreshIcons();
    if (window.PFAnimations) {
      PFAnimations.staggerItems(grid, '.ai-rec-item', 200, 40);
    }
  },

  setDomain(dom, btn) {
    this.domain = dom;
    document.querySelectorAll('.ev-cat-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    this.filter();
  },

  filter() {
    const q = (document.getElementById('eventsSearch').value || '').toLowerCase().trim();
    const dom = this.domain;

    const filtered = this.events.filter(ev => {
      const matchDom = (dom === 'All' || (ev.domain && ev.domain.toLowerCase().includes(dom.toLowerCase())) || (ev.tags && ev.tags.some(t => t.toLowerCase().includes(dom.toLowerCase()))));
      const matchQ = (!q || (ev.title && ev.title.toLowerCase().includes(q)) || (ev.organizer && ev.organizer.toLowerCase().includes(q)) || (ev.summary && ev.summary.toLowerCase().includes(q)));
      return matchDom && matchQ;
    });

    this.render(filtered);
  },

  renderAnalytics(list) {
    const grid = document.getElementById('eventsAnalyticsGrid');
    const badge = document.getElementById('eventsAnalyticsBadge');
    if (!grid || !window.PFCharts) return;
    if (!list || list.length === 0) {
      grid.style.display = 'none';
      return;
    }

    grid.style.display = 'grid';
    if (badge) badge.textContent = `${list.length} Events`;

    const barData = list.map((ev, idx) => ({
      label: (ev.title || 'Event').split('(')[0].trim().split(' ').slice(0, 2).join(' '),
      value: Math.max(0, Number(ev.days_left) || 0),
      sublabel: ev.deadline ? `Due ${ev.deadline}` : ev.location || '',
      secondary: idx % 2 === 1
    }));
    PFCharts.renderBarChart('eventsTimelineChart', barData, {
      unitSuffix: ' days',
      ariaLabel: 'Days left until event registration deadline'
    });

    const modes = {};
    list.forEach(ev => {
      const m = ev.mode || 'Hybrid';
      modes[m] = (modes[m] || 0) + 1;
    });
    const palette = ['#1b1c1a', '#237a57', '#8f5e0a', '#7c7c75'];
    const segments = Object.keys(modes).map((m, idx) => ({
      label: m,
      value: modes[m],
      color: palette[idx % palette.length]
    }));
    PFCharts.renderDonutChart('eventsModeChart', segments, {
      centerValue: list.length,
      centerLabel: 'events',
      ariaLabel: 'Events grouped by participation mode'
    });
  },

  render(list) {
    this.renderAnalytics(list);
    const grid = document.getElementById('eventsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!list || list.length === 0) {
      grid.innerHTML = '<div class="card text-center" style="grid-column:1/-1;padding:40px;"><p class="text-muted">No hackathons or events found matching this filter.</p></div>';
      return;
    }

    list.forEach(ev => {
      const card = document.createElement('div');
      card.className = 'event-item-card';

      card.innerHTML = `
        <div>
          <div class="event-item-top">
            <span class="badge badge-purple" style="font-size:11px;">${ev.mode || 'Hybrid'}</span>
            <span class="badge ${ev.days_left <= 15 ? 'badge-outline' : 'badge-cyan'}" style="font-size:11px;">
              <i data-lucide="clock" class="icon-xs"></i>
              <span>${ev.days_left || 20} days left</span>
            </span>
          </div>

          <h3 class="event-item-title">${ev.title}</h3>
          <div class="event-item-org"><i data-lucide="building" class="icon-xs"></i> <span>${ev.organizer} &bull; ${ev.location}</span></div>

          <div class="event-meta-box">
            <div><span class="text-muted">Dates:</span> <strong>${ev.event_date}</strong></div>
            <div><span class="text-muted">Deadline:</span> <strong style="color:#b42318;">${ev.deadline}</strong></div>
            <div style="grid-column:1/-1;"><span class="text-muted">Prize Pool:</span> <span style="color:#237a57;font-weight:600;">${ev.prize_pool}</span></div>
          </div>

          <p class="event-summary">${ev.summary}</p>
        </div>

        <div class="event-item-footer">
          <span class="text-muted" style="font-size:11px;">Source: ${ev.source || 'Official Portal'}</span>
          <a href="${ev.registration_url}" target="_blank" rel="noopener" class="btn btn-sm btn-primary">
            <span>Register Now</span>
            <i data-lucide="arrow-up-right" class="icon-xs"></i>
          </a>
        </div>
      `;
      grid.appendChild(card);
    });

    this.refreshIcons();
    if (window.PFAnimations) {
      PFAnimations.staggerItems(grid, '.event-item-card', 220, 35);
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  EventsApp.init();
});

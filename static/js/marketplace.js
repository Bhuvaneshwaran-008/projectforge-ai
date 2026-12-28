// ProjectForge AI - Component Marketplace Client

const MarketplaceApp = {
  category: 'All',
  components: [],

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  async init() {
    this.refreshIcons();

    // Check for active BOM in localStorage
    try {
      const bomData = localStorage.getItem('projectforge_active_bom');
      if (bomData) {
        const parsed = JSON.parse(bomData);
        if (parsed && parsed.components && parsed.components.length > 0) {
          document.getElementById('bomBanner').style.display = 'flex';
          document.getElementById('bomProjectTitle').textContent = parsed.project_name || 'Active Blueprint';
          document.getElementById('bomItemCount').textContent = `Showing matched prices for ${parsed.components.length} required BOM items`;

          const res = await fetch('/api/marketplace/bom-compare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bom: parsed.components })
          });
          const bomPricing = await res.json();
          if (bomPricing.success) {
            const totalEl = document.getElementById('bomTotalPrice');
            const totalVal = Number(bomPricing.total_best_online_cost);
            if (window.PFAnimations && Number.isFinite(totalVal) && totalVal > 0) {
              PFAnimations.animateNumber(totalEl, totalVal, n => `₹${n.toLocaleString('en-IN')}`);
            } else {
              totalEl.textContent = bomPricing.formatted_total_cost || `Rs.${bomPricing.total_best_online_cost}`;
            }
            this.components = bomPricing.components || [];
            this.render(this.components, true);
            return;
          }
        }
      }
    } catch (e) {
      console.error('BOM check failed:', e);
    }

    // Default: Load general catalog
    this.loadCatalog();
  },

  async loadCatalog() {
    try {
      const res = await fetch('/api/marketplace/components');
      const data = await res.json();
      if (data.success) {
        this.components = data.components || [];
        this.render(this.components);
      }
    } catch (e) {
      console.error('Failed to load components:', e);
    }
  },

  setCategory(cat, btn) {
    this.category = cat;
    document.querySelectorAll('.mp-cat-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    this.filter();
  },

  filter() {
    const q = (document.getElementById('marketplaceSearch').value || '').toLowerCase().trim();
    const cat = this.category;

    const filtered = this.components.filter(c => {
      const matchCat = (cat === 'All' || (c.category && c.category.toLowerCase() === cat.toLowerCase()));
      const matchQ = (!q || (c.name && c.name.toLowerCase().includes(q)) || (c.specs && c.specs.toLowerCase().includes(q)) || (c.display_name && c.display_name.toLowerCase().includes(q)));
      return matchCat && matchQ;
    });

    this.render(filtered);
  },

  renderAnalytics(list) {
    const grid = document.getElementById('mpAnalyticsGrid');
    const countBadge = document.getElementById('mpAnalyticsCount');
    if (!grid || !window.PFCharts) return;
    if (!list || list.length === 0) {
      grid.style.display = 'none';
      return;
    }

    grid.style.display = 'grid';
    if (countBadge) countBadge.textContent = `${list.length} Components`;

    // Aggregate real best prices & counts per category
    const buckets = {};
    list.forEach(item => {
      const cat = item.category || 'Hardware';
      if (!buckets[cat]) buckets[cat] = { count: 0, bestSum: 0, priced: 0 };
      buckets[cat].count += 1;
      const prices = (item.stores || []).map(s => Number(s.price)).filter(p => Number.isFinite(p) && p > 0);
      if (prices.length > 0) {
        buckets[cat].bestSum += Math.min(...prices);
        buckets[cat].priced += 1;
      }
    });

    const cats = Object.keys(buckets).sort((a, b) => buckets[b].count - buckets[a].count);
    const barData = cats.map((cat, idx) => ({
      label: cat,
      value: buckets[cat].priced > 0 ? Math.round(buckets[cat].bestSum / buckets[cat].priced) : 0,
      sublabel: `${buckets[cat].count} items`,
      secondary: idx % 2 === 1
    }));
    PFCharts.renderBarChart('mpPriceChart', barData, {
      unitPrefix: '₹',
      ariaLabel: 'Average best online price by category'
    });

    const hbars = cats.map((cat, idx) => ({
      label: cat,
      value: buckets[cat].count,
      display: `${buckets[cat].count}`,
      muted: idx % 2 === 1
    }));
    PFCharts.renderHorizontalBars('mpCategoryBars', hbars);
  },

  render(list, isBOM = false) {
    this.renderAnalytics(list);
    const grid = document.getElementById('marketplaceGrid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!list || list.length === 0) {
      grid.innerHTML = '<div class="card text-center" style="grid-column:1/-1;padding:40px;"><p class="text-muted">No components match your search filter.</p></div>';
      return;
    }

    list.forEach(item => {
      const card = document.createElement('div');
      card.className = 'mp-item-card';

      const stores = item.stores || [];
      const bestPrice = Math.min(...stores.map(s => s.price || 999999));

      let storeRows = '';
      stores.forEach(s => {
        const isBest = s.price === bestPrice;
        storeRows += `
          <tr class="${isBest ? 'mp-best-row' : ''}">
            <td><strong>${s.seller}</strong></td>
            <td>&#8377;${s.price}</td>
            <td><span class="badge ${s.stock.includes('In Stock') ? 'badge-green' : 'badge-outline'}" style="font-size:10px;">${s.stock}</span></td>
            <td>${s.delivery || '2-3 Days'}</td>
            <td style="text-align:right;">
              <a href="${s.url}" target="_blank" rel="noopener" class="btn btn-sm ${isBest ? 'btn-primary' : 'btn-outline'}" style="font-size:11px;padding:3px 8px;gap:4px;">
                <span>Buy</span>
                <i data-lucide="external-link" class="icon-xs"></i>
              </a>
            </td>
          </tr>
        `;
      });

      card.innerHTML = `
        <div>
          <div class="mp-card-top">
            <div class="mp-icon-badge">
              <i data-lucide="${item.image_icon || 'cpu'}" class="icon-sm"></i>
            </div>
            <span class="badge badge-purple" style="font-size:11px;">${item.category || 'Hardware'}</span>
          </div>
          <h3 class="mp-title">${item.display_name || item.name}</h3>
          <div class="mp-specs">${item.specs || 'Standard electronic module.'}</div>
          ${isBOM ? `<div style="font-size:12px;color:#181817;margin-bottom:8px;"><strong>Required Quantity:</strong> ${item.quantity || 1} unit(s)</div>` : ''}

          <table class="mp-stores-table">
            <thead>
              <tr>
                <th>Seller</th>
                <th>Price</th>
                <th>Status</th>
                <th>Delivery</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${storeRows}
            </tbody>
          </table>
        </div>

        <div class="mp-card-footer">
          <div>
            <span class="text-muted" style="font-size:11px;">Best Online:</span>
            <strong style="font-size:15px;color:#237a57;margin-left:4px;">&#8377;${bestPrice < 999999 ? bestPrice : '-'}</strong>
          </div>
          <a href="/stores?component=${encodeURIComponent(item.name || item.display_name)}" class="btn btn-sm btn-outline">
            <i data-lucide="store" class="icon-xs"></i>
            <span>Check Offline</span>
          </a>
        </div>
      `;
      grid.appendChild(card);
    });

    this.refreshIcons();
    if (window.PFAnimations) {
      PFAnimations.staggerItems(grid, '.mp-item-card', 220, 30);
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  MarketplaceApp.init();
});

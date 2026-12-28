// ProjectForge AI - Nearby Stores Client

const StoresApp = {
  stores: [],

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  async init() {
    this.refreshIcons();

    // Check query params for pre-filtered component
    const params = new URLSearchParams(window.location.search);
    const compParam = params.get('component');
    if (compParam) {
      document.getElementById('storeComponent').value = compParam;
    }

    await this.loadStores();
    if (compParam) {
      this.updatePriceMatch(compParam);
    }
  },

  async loadStores() {
    try {
      const res = await fetch('/api/stores/search');
      const data = await res.json();
      if (data.success) {
        this.stores = data.stores || [];
        this.filter();
      }
    } catch (e) {
      console.error('Failed to load stores:', e);
    }
  },

  filter() {
    const city = document.getElementById('storeCity').value;
    const comp = (document.getElementById('storeComponent').value || '').toLowerCase().trim();

    const filtered = this.stores.filter(s => {
      const matchCity = (city === 'all' || s.city.toLowerCase().includes(city.toLowerCase()));
      let matchComp = true;
      if (comp) {
        matchComp = s.inventory && s.inventory.some(it =>
          it.component_name.toLowerCase().includes(comp) || it.component_id.toLowerCase().includes(comp)
        );
      }
      return matchCity && matchComp;
    });

    this.render(filtered, comp);
    if (comp) {
      this.updatePriceMatch(comp);
    }
  },

  async updatePriceMatch(componentQuery) {
    try {
      const res = await fetch('/api/stores/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ component: componentQuery })
      });
      const data = await res.json();
      if (data.success) {
        document.getElementById('pmComponentName').textContent = data.matched_component || componentQuery;
        const onEl = document.getElementById('pmOnlinePrice');
        const onVal = Number(data.online_deal.price || 419);
        if (window.PFAnimations) {
          PFAnimations.animateNumber(onEl, onVal, n => `₹${n}`);
        } else {
          onEl.textContent = `Rs.${onVal}`;
        }
        document.getElementById('pmOnlineSeller').textContent = `${data.online_deal.seller || 'Online'} (3-4 Days)`;

        if (data.offline_offers && data.offline_offers.length > 0) {
          const bestOff = data.offline_offers[0];
          const offEl = document.getElementById('pmOfflinePrice');
          const offVal = Number(bestOff.price);
          if (window.PFAnimations) {
            PFAnimations.animateNumber(offEl, offVal, n => `₹${n}`);
          } else {
            offEl.textContent = `Rs.${bestOff.price}`;
          }
          document.getElementById('pmOfflineStore').textContent = `${bestOff.store_name} (${bestOff.area} • ${bestOff.distance_km} km)`;
        }

        const bestText = document.getElementById('pmBestDealText');
        if (data.best_deal && bestText) {
          if (data.best_deal.type === 'offline') {
            bestText.textContent = `Nearby Offline Stores are Rs.${data.best_deal.savings} Cheaper!`;
          } else {
            bestText.textContent = `Online has the Best Price (Rs.${data.best_deal.price})`;
          }
        }
        if (window.PFAnimations) {
          PFAnimations.pulseElement(document.getElementById('priceMatchCard'));
        }
      }
    } catch (e) {
      console.error('Failed to match prices:', e);
    }
  },

  renderAnalytics(list) {
    const grid = document.getElementById('storesAnalyticsGrid');
    const badge = document.getElementById('storesAnalyticsBadge');
    if (!grid || !window.PFCharts) return;
    if (!list || list.length === 0) {
      grid.style.display = 'none';
      return;
    }

    grid.style.display = 'grid';
    if (badge) badge.textContent = `${list.length} Stores`;

    const barData = list.map((store, idx) => {
      const inv = store.inventory || [];
      const totalUnits = inv.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
      const shortName = (store.store_name || store.city || 'Store').split(' ').slice(0, 2).join(' ');
      return {
        label: shortName,
        value: totalUnits,
        sublabel: `${inv.length} SKUs · ${store.city}`,
        secondary: idx % 2 === 1
      };
    });

    PFCharts.renderBarChart('storesStockChart', barData, {
      unitSuffix: ' units',
      ariaLabel: 'Available in-store stock units by retailer'
    });
  },

  render(list, highlightComp = '') {
    this.renderAnalytics(list);
    const grid = document.getElementById('storesGrid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!list || list.length === 0) {
      grid.innerHTML = '<div class="card text-center" style="grid-column:1/-1;padding:40px;"><p class="text-muted">No electronics retail stores found matching this city or component.</p></div>';
      return;
    }

    list.forEach(store => {
      const card = document.createElement('div');
      card.className = 'local-store-card';

      let invRows = '';
      (store.inventory || []).slice(0, 5).forEach(inv => {
        const isMatched = highlightComp && inv.component_name.toLowerCase().includes(highlightComp.toLowerCase());
        invRows += `
          <tr style="${isMatched ? 'background:#f1f2e9;font-weight:600;' : ''}">
            <td>${inv.component_name}</td>
            <td style="color:#181817;font-weight:600;">&#8377;${inv.price}</td>
            <td><span class="badge ${inv.status === 'In Stock' ? 'badge-green' : 'badge-outline'}" style="font-size:10px;">${inv.status} (${inv.stock})</span></td>
          </tr>
        `;
      });

      card.innerHTML = `
        <div>
          <div class="local-store-header">
            <div>
              <h3 class="local-store-name">${store.store_name}</h3>
              <div class="local-store-meta">
                <i data-lucide="map-pin" class="icon-xs"></i>
                <span>${store.area}, ${store.city} &bull; <span style="color:#237a57;font-weight:500;">${store.distance_km} km away</span></span>
              </div>
            </div>
            <div class="badge badge-outline" style="font-size:11px;color:#181817;">
              <i data-lucide="star" class="icon-xs" style="fill:#d97706;stroke:#d97706;"></i>
              <span>${store.rating} (${store.review_count})</span>
            </div>
          </div>

          <p class="text-muted" style="font-size:12px;margin:0 0 10px 0;">${store.address}</p>
          <div style="font-size:11px;color:#8a8a83;margin-bottom:8px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span><i data-lucide="clock" class="icon-xs"></i> ${store.operating_hours || '10:00 AM - 8:30 PM'}</span>
            <span>Updated ${store.last_updated || 'Today'}</span>
          </div>

          <table class="local-store-inv-table">
            <thead>
              <tr>
                <th style="text-align:left;">Component</th>
                <th style="text-align:left;">Price</th>
                <th style="text-align:left;">Stock</th>
              </tr>
            </thead>
            <tbody>
              ${invRows}
            </tbody>
          </table>
        </div>

        <div class="local-store-footer">
          <a href="tel:${store.phone}" class="btn btn-sm btn-outline">
            <i data-lucide="phone" class="icon-xs"></i>
            <span>${store.phone}</span>
          </a>
          <button class="btn btn-sm btn-primary" onclick="alert('Calling store for directions...')">
            <i data-lucide="navigation" class="icon-xs"></i>
            <span>Directions</span>
          </button>
        </div>
      `;
      grid.appendChild(card);
    });

    this.refreshIcons();
    if (window.PFAnimations) {
      PFAnimations.staggerItems(grid, '.local-store-card', 220, 35);
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  StoresApp.init();
});

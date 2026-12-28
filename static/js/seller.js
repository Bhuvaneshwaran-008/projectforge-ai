// ProjectForge AI - Seller Portal Client
// Enhanced with real-time store analytics charts & TanStack Table Core v8

const SellerApp = {
  stores: [],
  table: null,
  _lastSavedName: null,

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  async init() {
    this.refreshIcons();
    await this.loadStores();
  },

  async loadStores() {
    try {
      const res = await fetch('/api/stores/search');
      const data = await res.json();
      if (data.success) {
        this.stores = data.stores || [];
        this.handleStoreChange();
      }
    } catch (e) {
      console.error('Failed to load stores:', e);
    }
  },

  renderAnalytics(store, inv) {
    const totalItems = inv.length;
    const totalUnits = inv.reduce((sum, it) => sum + (Number(it.stock) || 0), 0);
    const totalValue = inv.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.stock) || 0), 0);
    const avgPrice = totalItems > 0
      ? Math.round(inv.reduce((sum, it) => sum + (Number(it.price) || 0), 0) / totalItems)
      : 0;

    const kItems = document.getElementById('sellerKpiItems');
    const kUnits = document.getElementById('sellerKpiUnits');
    const kAvg = document.getElementById('sellerKpiAvgPrice');
    const kVal = document.getElementById('sellerKpiValue');
    const storeSubtitle = document.getElementById('sellerChartStoreName');

    if (storeSubtitle && store) {
      storeSubtitle.textContent = `${store.store_name} · ${store.city}`;
    }

    if (window.PFAnimations) {
      PFAnimations.animateNumber(kItems, totalItems, n => `${n}`);
      PFAnimations.animateNumber(kUnits, totalUnits, n => n.toLocaleString('en-IN'));
      PFAnimations.animateNumber(kAvg, avgPrice, n => `₹${n.toLocaleString('en-IN')}`);
      PFAnimations.animateNumber(kVal, totalValue, n => `₹${n.toLocaleString('en-IN')}`);
    } else {
      if (kItems) kItems.textContent = `${totalItems}`;
      if (kUnits) kUnits.textContent = totalUnits.toLocaleString('en-IN');
      if (kAvg) kAvg.textContent = `₹${avgPrice.toLocaleString('en-IN')}`;
      if (kVal) kVal.textContent = `₹${totalValue.toLocaleString('en-IN')}`;
    }

    if (!window.PFCharts) return;

    const barData = inv.slice(0, 12).map((item, idx) => ({
      label: (item.component_name || 'Item').split(' ').slice(0, 2).join(' '),
      value: Number(item.stock) || 0,
      sublabel: `₹${item.price} · ${item.status || 'In Stock'}`,
      secondary: idx % 2 === 1
    }));
    PFCharts.renderBarChart('sellerStockChart', barData, {
      unitSuffix: ' units',
      ariaLabel: `Stock levels by component for ${store ? store.store_name : 'store'}`
    });

    const statusCounts = { 'In Stock': 0, 'Limited Stock': 0, 'Out of Stock': 0 };
    inv.forEach(item => {
      const st = item.status || 'In Stock';
      statusCounts[st] = (statusCounts[st] || 0) + 1;
    });
    const segments = [
      { label: 'In Stock', value: statusCounts['In Stock'] || 0, color: '#237a57' },
      { label: 'Limited Stock', value: statusCounts['Limited Stock'] || 0, color: '#8f5e0a' },
      { label: 'Out of Stock', value: statusCounts['Out of Stock'] || 0, color: '#b42318' }
    ];
    PFCharts.renderDonutChart('sellerStatusChart', segments, {
      centerValue: totalItems,
      centerLabel: 'SKUs',
      ariaLabel: 'Inventory availability status breakdown'
    });
  },

  handleStoreChange() {
    const storeId = document.getElementById('sellerStore').value;
    const store = this.stores.find(s => s.id === storeId);
    if (!store) return;

    const countBadge = document.getElementById('sellerInvCount');
    const inv = store.inventory || [];
    if (countBadge) countBadge.textContent = `${inv.length} Items Listed`;

    this.renderAnalytics(store, inv);

    const lastSaved = this._lastSavedName;
    if (window.PFDataTable && document.getElementById('sellerTable')) {
      const cols = [
        { id: 'component_name', render: r => `<strong>${r.component_name}</strong>` },
        { id: 'price', accessorFn: r => Number(r.price) || 0, sortingFn: 'basic', render: r => `<span style="color:#181817;font-weight:600;font-variant-numeric:tabular-nums;">&#8377;${r.price}</span>` },
        { id: 'stock', accessorFn: r => Number(r.stock) || 0, sortingFn: 'basic', render: r => `${r.stock} units` },
        { id: 'status', render: r => `<span class="badge ${r.status === 'In Stock' ? 'badge-green' : (r.status === 'Out of Stock' ? 'badge-red' : 'badge-yellow')}" style="font-size:10px;">${r.status}</span>` }
      ];

      if (!this.table) {
        this.table = new PFDataTable({
          table: '#sellerTable',
          tbody: '#sellerInventoryTable',
          columns: cols,
          data: inv,
          pageSize: 8,
          filterKey: 'status',
          filterLabel: 'All Statuses',
          searchPlaceholder: 'Search inventory...',
          onRowRender: (tr, item) => {
            if (this._lastSavedName && item.component_name.toLowerCase() === this._lastSavedName.toLowerCase()) {
              tr.classList.add('pf-row-highlight');
            }
          }
        });
      } else {
        this.table.setData(inv);
      }
      this._lastSavedName = null;
      this.refreshIcons();
      return;
    }

    // Fallback plain render
    const tbody = document.getElementById('sellerInventoryTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    inv.forEach(item => {
      const tr = document.createElement('tr');
      if (lastSaved && item.component_name.toLowerCase() === lastSaved.toLowerCase()) {
        tr.classList.add('pf-row-highlight');
      }
      tr.innerHTML = `
        <td><strong>${item.component_name}</strong></td>
        <td style="color:#181817;font-weight:600;font-variant-numeric:tabular-nums;">&#8377;${item.price}</td>
        <td>${item.stock} units</td>
        <td><span class="badge ${item.status === 'In Stock' ? 'badge-green' : 'badge-outline'}" style="font-size:10px;">${item.status}</span></td>
      `;
      tbody.appendChild(tr);
    });
    this._lastSavedName = null;

    if (window.PFAnimations) {
      PFAnimations.staggerItems(tbody, 'tr', 220, 28);
    }
    this.refreshIcons();
  },

  async handleSubmit(e) {
    e.preventDefault();
    const storeId = document.getElementById('sellerStore').value;
    const compName = document.getElementById('sellerCompName').value.trim();
    const price = parseInt(document.getElementById('sellerPrice').value);
    const stock = parseInt(document.getElementById('sellerStock').value);
    const status = document.getElementById('sellerStatus').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.classList.add('pf-btn-busy');

    try {
      const res = await fetch('/api/stores/seller/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_id: storeId,
          component_name: compName,
          price: price,
          stock: stock,
          status: status
        })
      });
      const data = await res.json();
      if (data.success) {
        this._lastSavedName = compName;
        this.showToast('Listing updated and published live!', 'success');
        document.getElementById('sellerCompName').value = '';
        document.getElementById('sellerPrice').value = '';
        document.getElementById('sellerStock').value = '';
        await this.loadStores();
      } else {
        this.showToast(data.error || 'Update failed', 'error');
      }
    } catch (err) {
      this.showToast('Network error saving listing.', 'error');
    } finally {
      if (submitBtn) submitBtn.classList.remove('pf-btn-busy');
    }
  },

  showToast(msg, type = 'success') {
    const t = document.getElementById('sellerToast');
    const txt = document.getElementById('sellerToastText');
    const icon = t ? t.querySelector('.toast-icon') : null;
    if (!t) return;
    t.className = `toast ${type}`;
    if (icon) {
      icon.innerHTML = type === 'error'
        ? '<i data-lucide="alert-circle" class="icon-sm text-red"></i>'
        : '<i data-lucide="check-circle-2" class="icon-sm text-green"></i>';
    }
    if (txt) txt.textContent = msg;
    this.refreshIcons();
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  SellerApp.init();
});

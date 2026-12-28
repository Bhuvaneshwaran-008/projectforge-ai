// ProjectForge AI - Reusable Data Table powered by @tanstack/table-core v8
// Provides sorting, global/select filtering, pagination & keyboard accessibility
// without requiring React or altering existing table DOM IDs.

class PFDataTable {
  constructor(config) {
    this.tableEl = typeof config.table === 'string' ? document.querySelector(config.table) : config.table;
    if (!this.tableEl) return;

    this.tbodyEl = config.tbody
      ? (typeof config.tbody === 'string' ? document.querySelector(config.tbody) : config.tbody)
      : this.tableEl.querySelector('tbody');
    this.theadEl = this.tableEl.querySelector('thead');
    this.columns = config.columns || [];
    this.data = config.data || [];
    this.pageSize = config.pageSize || 8;
    this.pageSizes = config.pageSizes || [5, 8, 12, 25];
    this.filterKey = config.filterKey || null;
    this.filterLabel = config.filterLabel || 'All';
    this.searchPlaceholder = config.searchPlaceholder || 'Search table...';
    this.emptyText = config.emptyText || 'No matching records found.';
    this.onRowRender = config.onRowRender || null;

    this.state = {
      sorting: [],
      globalFilter: '',
      columnFilters: [],
      pagination: { pageIndex: 0, pageSize: this.pageSize }
    };

    this.buildChrome();
    this.bindHeaders();
    this.render();
  }

  buildChrome() {
    const responsiveWrap = this.tableEl.closest('.table-responsive') || this.tableEl;
    const parent = responsiveWrap.parentNode;

    // Toolbar above table
    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'pf-table-toolbar';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'pf-table-search';
    searchWrap.innerHTML = `<i data-lucide="search" class="icon-xs" aria-hidden="true"></i>`;
    this.searchInput = document.createElement('input');
    this.searchInput.type = 'search';
    this.searchInput.className = 'form-control';
    this.searchInput.placeholder = this.searchPlaceholder;
    this.searchInput.setAttribute('aria-label', this.searchPlaceholder);
    this.searchInput.addEventListener('input', () => {
      this.state.globalFilter = this.searchInput.value.trim();
      this.state.pagination.pageIndex = 0;
      this.render();
    });
    searchWrap.appendChild(this.searchInput);
    this.toolbarEl.appendChild(searchWrap);

    const filterGroup = document.createElement('div');
    filterGroup.className = 'pf-table-filter-group';

    if (this.filterKey) {
      this.filterSelect = document.createElement('select');
      this.filterSelect.className = 'pf-table-select';
      this.filterSelect.setAttribute('aria-label', `Filter by ${this.filterKey}`);
      this.filterSelect.addEventListener('change', () => {
        const val = this.filterSelect.value;
        this.state.columnFilters = val ? [{ id: this.filterKey, value: val }] : [];
        this.state.pagination.pageIndex = 0;
        this.render();
      });
      filterGroup.appendChild(this.filterSelect);
      this.updateFilterOptions();
    }

    this.pageSizeSelect = document.createElement('select');
    this.pageSizeSelect.className = 'pf-table-select';
    this.pageSizeSelect.setAttribute('aria-label', 'Rows per page');
    this.pageSizes.forEach(sz => {
      const opt = document.createElement('option');
      opt.value = sz;
      opt.textContent = `${sz} / page`;
      if (sz === this.pageSize) opt.selected = true;
      this.pageSizeSelect.appendChild(opt);
    });
    this.pageSizeSelect.addEventListener('change', () => {
      this.state.pagination.pageSize = parseInt(this.pageSizeSelect.value, 10) || this.pageSize;
      this.state.pagination.pageIndex = 0;
      this.render();
    });
    filterGroup.appendChild(this.pageSizeSelect);

    this.toolbarEl.appendChild(filterGroup);
    parent.insertBefore(this.toolbarEl, responsiveWrap);

    // Pagination footer below table
    this.footerEl = document.createElement('div');
    this.footerEl.className = 'pf-table-footer';
    this.infoEl = document.createElement('span');
    this.infoEl.setAttribute('aria-live', 'polite');

    const controls = document.createElement('div');
    controls.className = 'pf-page-controls';

    this.prevBtn = document.createElement('button');
    this.prevBtn.type = 'button';
    this.prevBtn.className = 'pf-page-btn';
    this.prevBtn.setAttribute('aria-label', 'Previous page');
    this.prevBtn.innerHTML = `<i data-lucide="chevron-left" class="icon-xs"></i>`;
    this.prevBtn.addEventListener('click', () => {
      if (this.state.pagination.pageIndex > 0) {
        this.state.pagination.pageIndex--;
        this.render();
      }
    });

    this.pageIndicator = document.createElement('span');
    this.pageIndicator.className = 'pf-page-indicator';

    this.nextBtn = document.createElement('button');
    this.nextBtn.type = 'button';
    this.nextBtn.className = 'pf-page-btn';
    this.nextBtn.setAttribute('aria-label', 'Next page');
    this.nextBtn.innerHTML = `<i data-lucide="chevron-right" class="icon-xs"></i>`;
    this.nextBtn.addEventListener('click', () => {
      const totalPages = this.getTotalPages();
      if (this.state.pagination.pageIndex < totalPages - 1) {
        this.state.pagination.pageIndex++;
        this.render();
      }
    });

    controls.appendChild(this.prevBtn);
    controls.appendChild(this.pageIndicator);
    controls.appendChild(this.nextBtn);
    this.footerEl.appendChild(this.infoEl);
    this.footerEl.appendChild(controls);

    if (responsiveWrap.nextSibling) {
      parent.insertBefore(this.footerEl, responsiveWrap.nextSibling);
    } else {
      parent.appendChild(this.footerEl);
    }
  }

  updateFilterOptions() {
    if (!this.filterSelect || !this.filterKey) return;
    const prevVal = this.filterSelect.value;
    const values = Array.from(new Set(
      this.data.map(r => r[this.filterKey]).filter(v => v !== undefined && v !== null && v !== '')
    )).sort();

    this.filterSelect.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = this.filterLabel;
    this.filterSelect.appendChild(allOpt);

    values.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      if (v === prevVal) opt.selected = true;
      this.filterSelect.appendChild(opt);
    });
  }

  bindHeaders() {
    if (!this.theadEl) return;
    const ths = this.theadEl.querySelectorAll('th');
    this.columns.forEach((col, idx) => {
      const th = ths[idx];
      if (!th || col.sortable === false) return;

      th.classList.add('pf-sortable');
      th.setAttribute('tabindex', '0');
      th.setAttribute('aria-sort', 'none');
      const label = th.textContent.trim();
      th.innerHTML = `<span class="pf-sort-inner"><span>${label}</span><span class="pf-sort-icon" aria-hidden="true"><i data-lucide="chevrons-up-down" class="icon-xs"></i></span></span>`;

      const toggleSort = () => {
        const cur = this.state.sorting.find(s => s.id === col.id);
        if (!cur) {
          this.state.sorting = [{ id: col.id, desc: false }];
        } else if (!cur.desc) {
          this.state.sorting = [{ id: col.id, desc: true }];
        } else {
          this.state.sorting = [];
        }
        this.state.pagination.pageIndex = 0;
        this.render();
      };

      th.addEventListener('click', toggleSort);
      th.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSort();
        }
      });
    });
  }

  setData(newData) {
    this.data = Array.isArray(newData) ? newData : [];
    this.state.pagination.pageIndex = 0;
    this.updateFilterOptions();
    this.render();
  }

  createTanStackInstance() {
    const TC = window.TableCore;
    if (!TC || typeof TC.createTable !== 'function') return null;

    const columnDefs = this.columns.map(col => ({
      id: col.id,
      accessorFn: col.accessorFn || (row => row[col.id]),
      sortingFn: col.sortingFn || 'alphanumeric',
      enableSorting: col.sortable !== false,
      filterFn: col.filterFn || 'equals'
    }));

    return TC.createTable({
      data: this.data,
      columns: columnDefs,
      state: this.state,
      onStateChange: () => {},
      getCoreRowModel: TC.getCoreRowModel(),
      getFilteredRowModel: TC.getFilteredRowModel(),
      getSortedRowModel: TC.getSortedRowModel(),
      getPaginationRowModel: TC.getPaginationRowModel(),
      globalFilterFn: (row, columnId, filterValue) => {
        const q = String(filterValue || '').toLowerCase();
        if (!q) return true;
        return String(row.getValue(columnId) ?? '').toLowerCase().includes(q);
      }
    });
  }

  getFallbackRows() {
    let rows = this.data.slice();
    if (this.state.globalFilter) {
      const q = this.state.globalFilter.toLowerCase();
      rows = rows.filter(r => this.columns.some(col => {
        const val = col.accessorFn ? col.accessorFn(r) : r[col.id];
        return String(val ?? '').toLowerCase().includes(q);
      }));
    }
    this.state.columnFilters.forEach(f => {
      rows = rows.filter(r => String(r[f.id] ?? '') === String(f.value));
    });
    if (this.state.sorting.length > 0) {
      const { id, desc } = this.state.sorting[0];
      const col = this.columns.find(c => c.id === id);
      rows.sort((a, b) => {
        const va = col && col.accessorFn ? col.accessorFn(a) : a[id];
        const vb = col && col.accessorFn ? col.accessorFn(b) : b[id];
        const cmp = (typeof va === 'number' && typeof vb === 'number')
          ? va - vb
          : String(va ?? '').localeCompare(String(vb ?? ''), undefined, { numeric: true });
        return desc ? -cmp : cmp;
      });
    }
    return rows;
  }

  getTotalPages() {
    const table = this.createTanStackInstance();
    if (table) return Math.max(1, table.getPageCount());
    return Math.max(1, Math.ceil(this.getFallbackRows().length / this.state.pagination.pageSize));
  }

  render() {
    if (!this.tbodyEl) return;

    const table = this.createTanStackInstance();
    let pageRowsData = [];
    let filteredCount = 0;
    let totalPages = 1;

    if (table) {
      filteredCount = table.getFilteredRowModel().rows.length;
      totalPages = Math.max(1, table.getPageCount());
      if (this.state.pagination.pageIndex >= totalPages) {
        this.state.pagination.pageIndex = totalPages - 1;
      }
      const updated = this.createTanStackInstance();
      pageRowsData = updated.getRowModel().rows.map(r => r.original);
    } else {
      const allFiltered = this.getFallbackRows();
      filteredCount = allFiltered.length;
      totalPages = Math.max(1, Math.ceil(filteredCount / this.state.pagination.pageSize));
      const start = this.state.pagination.pageIndex * this.state.pagination.pageSize;
      pageRowsData = allFiltered.slice(start, start + this.state.pagination.pageSize);
    }

    // Update header aria-sort & sort icon
    if (this.theadEl) {
      const ths = this.theadEl.querySelectorAll('th');
      this.columns.forEach((col, idx) => {
        const th = ths[idx];
        if (!th || col.sortable === false) return;
        const active = this.state.sorting.find(s => s.id === col.id);
        const iconWrap = th.querySelector('.pf-sort-icon');
        if (!active) {
          th.setAttribute('aria-sort', 'none');
          if (iconWrap) iconWrap.innerHTML = '<i data-lucide="chevrons-up-down" class="icon-xs"></i>';
        } else {
          th.setAttribute('aria-sort', active.desc ? 'descending' : 'ascending');
          if (iconWrap) {
            iconWrap.innerHTML = `<i data-lucide="${active.desc ? 'chevron-down' : 'chevron-up'}" class="icon-xs"></i>`;
          }
        }
      });
    }

    // Render tbody
    this.tbodyEl.innerHTML = '';
    if (pageRowsData.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="${this.columns.length}" class="pf-table-empty">${this.emptyText}</td>`;
      this.tbodyEl.appendChild(tr);
    } else {
      pageRowsData.forEach(item => {
        const tr = document.createElement('tr');
        this.columns.forEach(col => {
          const td = document.createElement('td');
          if (col.render) {
            td.innerHTML = col.render(item);
          } else {
            td.textContent = String(item[col.id] ?? '-');
          }
          tr.appendChild(td);
        });
        if (typeof this.onRowRender === 'function') {
          this.onRowRender(tr, item);
        }
        this.tbodyEl.appendChild(tr);
      });
    }

    // Update pagination summary
    const startIdx = filteredCount === 0 ? 0 : this.state.pagination.pageIndex * this.state.pagination.pageSize + 1;
    const endIdx = Math.min(filteredCount, (this.state.pagination.pageIndex + 1) * this.state.pagination.pageSize);
    this.infoEl.textContent = filteredCount === 0
      ? '0 records'
      : `Showing ${startIdx}–${endIdx} of ${filteredCount}${table ? ' (TanStack Table)' : ''}`;
    this.pageIndicator.textContent = `${this.state.pagination.pageIndex + 1} / ${totalPages}`;
    this.prevBtn.disabled = this.state.pagination.pageIndex <= 0;
    this.nextBtn.disabled = this.state.pagination.pageIndex >= totalPages - 1;

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
    if (window.PFAnimations && pageRowsData.length > 0) {
      PFAnimations.staggerItems(this.tbodyEl, 'tr', 180, 24);
    }
  }
}

window.PFDataTable = PFDataTable;

// ProjectForge AI - Main Application JavaScript (Approved Original Architecture)

const App = {
  currentView: 'landing',
  blueprint: null,
  completedSteps: new Set(),
  lastPayload: null,

  // ── Helper: Refresh Lucide Icons ─────────────────────────────────────────────
  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  // ── Router ──────────────────────────────────────────────────────────────────
  showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const v = document.getElementById(viewId);
    if (v) { 
      v.classList.add('active'); 
      this.currentView = viewId; 
    }
    document.querySelectorAll('.navbar-nav .nav-link[data-view]').forEach(link => {
      const isActive = link.getAttribute('data-view') === viewId;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const navEl = document.querySelector('.navbar');
    const backdrop = document.querySelector('.sidebar-backdrop');
    if (navEl) navEl.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    window.scrollTo(0, 0);
    this.refreshIcons();
  },

  // ── Toast Notifications ─────────────────────────────────────────────────────
  toast(msg, type = 'info', duration = 3000) {
    const t = document.getElementById('toast');
    const toastIcon = document.getElementById('toastIcon');
    const toastText = document.getElementById('toastText');
    if (!t) return;

    t.className = `toast ${type}`;
    if (toastText) toastText.textContent = msg;

    const iconMap = {
      success: '<i data-lucide="check-circle-2" class="icon-sm text-green"></i>',
      error: '<i data-lucide="alert-circle" class="icon-sm text-red"></i>',
      info: '<i data-lucide="info" class="icon-sm text-cyan"></i>'
    };

    if (toastIcon) toastIcon.innerHTML = iconMap[type] || iconMap.info;
    t.classList.add('show');
    this.refreshIcons();

    setTimeout(() => {
      t.classList.remove('show');
    }, duration);
  },

  // ── Modal Controls ──────────────────────────────────────────────────────────
  confirmRegenerate() {
    const modal = document.getElementById('confirmModal');
    if (modal) {
      modal.classList.add('active');
      this.refreshIcons();
    }
  },

  closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.remove('active');
  },

  executeRegenerate() {
    this.closeConfirmModal();
    if (this.lastPayload) {
      this.runAnalysisPipeline(this.lastPayload);
    } else {
      this.toast('No previous project data found to regenerate.', 'info');
    }
  },

  // ── Presets Loader ──────────────────────────────────────────────────────────
  async loadPresets() {
    try {
      const res = await fetch('/api/presets');
      const data = await res.json();
      const grid = document.getElementById('presetsGrid');
      const genRow = document.getElementById('generatorPresetsRow');
      if (grid) grid.innerHTML = '';
      if (genRow) genRow.innerHTML = '';

      (data.presets || []).forEach(p => {
        if (grid) {
          const card = document.createElement('div');
          card.className = 'preset-card';
          card.innerHTML = `
            <div class="preset-badge"><i data-lucide="cpu" class="icon-xs"></i> <span>${p.platform}</span></div>
            <div class="preset-title">${p.name}</div>
            <div class="preset-meta">
              <span><i data-lucide="tag" class="icon-xs"></i> ${p.domain}</span>
              <span><i data-lucide="clock" class="icon-xs"></i> ${p.build_time}</span>
            </div>
            <div class="preset-price"><span>Est. ${p.cost}</span><i data-lucide="arrow-right" class="icon-xs text-muted"></i></div>
          `;
          card.onclick = () => this.launchPreset(p.id, p.name);
          grid.appendChild(card);
        }

        if (genRow) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn btn-sm btn-outline';
          btn.style.margin = '0 4px 6px 0';
          btn.textContent = p.name;
          btn.onclick = () => this.launchPreset(p.id, p.name);
          genRow.appendChild(btn);
        }
      });
      this.refreshIcons();
      if (window.PFAnimations) {
        PFAnimations.staggerItems(grid, '.preset-card', 220, 40);
      }
    } catch (e) {
      console.error('Failed to load presets:', e);
    }
  },

  launchPreset(presetId, presetName) {
    document.getElementById('projectIdea').value = presetName;
    const payload = {
      idea: presetName,
      domain: 'IoT',
      budget: 2000,
      difficulty: 'Beginner',
      platform: 'ESP32'
    };
    this.runAnalysisPipeline(payload);
  },

  // ── Form Handler ────────────────────────────────────────────────────────────
  handleGenerate(e) {
    e.preventDefault();
    const idea = document.getElementById('projectIdea').value.trim();
    if (!idea) {
      this.toast('Please describe your project idea.', 'error');
      return;
    }

    const payload = {
      idea,
      domain: document.getElementById('projectDomain').value,
      budget: parseInt(document.getElementById('projectBudget').value),
      difficulty: document.getElementById('projectDifficulty').value,
      platform: document.getElementById('projectPlatform').value
    };

    this.runAnalysisPipeline(payload);
  },

  // ── Sequential 7-Stage Pipeline (Strictly Centered UI) ──────────────────────
  async runAnalysisPipeline(payload) {
    this.lastPayload = payload;
    this.showView('loadingView');

    const stages = [
      { id: 'stage1', label: 'Parsing project requirements' },
      { id: 'stage2', label: 'Selecting optimal components' },
      { id: 'stage3', label: 'Calculating BOM and costs' },
      { id: 'stage4', label: 'Generating circuit guidance' },
      { id: 'stage5', label: 'Writing sample code' },
      { id: 'stage6', label: 'Analyzing market opportunities' },
      { id: 'stage7', label: 'Assembling final blueprint' }
    ];

    stages.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) {
        el.className = 'loader-stage';
        el.querySelector('.stage-icon').innerHTML = '<i data-lucide="circle" class="icon-xs"></i>';
      }
    });

    const progressFill = document.getElementById('progressFill');
    const progressPercent = document.getElementById('progressPercent');
    const progressStatusText = document.getElementById('progressStatusText');
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) generateBtn.classList.add('pf-btn-busy');

    const waitMessages = [
      'Analysing your project idea...',
      'Identifying required components...',
      'Preparing the engineering blueprint...',
      'Calculating estimated budget...'
    ];
    let waitMsgIdx = 0;
    let ticksWaiting = 0;

    let currentStageIndex = 0;
    let apiDone = false;
    let apiResult = null;
    let apiError = null;

    fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
      apiDone = true;
      if (data.success) {
        apiResult = data;
      } else {
        apiError = data.error || 'Blueprint generation failed.';
      }
    })
    .catch(err => {
      apiDone = true;
      apiError = err.message || 'Network error.';
    });

    const interval = setInterval(() => {
      if (currentStageIndex < stages.length) {
        const curStage = stages[currentStageIndex];

        if (currentStageIndex > 0) {
          const prevStage = stages[currentStageIndex - 1];
          const prevEl = document.getElementById(prevStage.id);
          if (prevEl) {
            prevEl.className = 'loader-stage completed';
            prevEl.querySelector('.stage-icon').innerHTML = '<i data-lucide="check" class="icon-xs text-green"></i>';
          }
        }

        const curEl = document.getElementById(curStage.id);
        if (curEl) {
          curEl.className = 'loader-stage active';
          curEl.querySelector('.stage-icon').innerHTML = '<div class="spinner-dot"></div>';
        }

        const pct = Math.round(((currentStageIndex + 1) / stages.length) * 90);
        if (progressFill) progressFill.style.width = pct + '%';
        if (progressPercent) progressPercent.textContent = pct + '%';
        if (progressStatusText) {
          const msg = curStage.label + '...';
          if (window.PFAnimations) PFAnimations.setStatusText(progressStatusText, msg);
          else progressStatusText.textContent = msg;
        }
        this.refreshIcons();

        currentStageIndex++;
      } else {
        if (apiDone) {
          clearInterval(interval);
          if (generateBtn) generateBtn.classList.remove('pf-btn-busy');

          const lastEl = document.getElementById('stage7');
          if (lastEl) {
            lastEl.className = 'loader-stage completed';
            lastEl.querySelector('.stage-icon').innerHTML = '<i data-lucide="check" class="icon-xs text-green"></i>';
          }
          if (progressFill) progressFill.style.width = '100%';
          if (progressPercent) progressPercent.textContent = '100%';
          if (progressStatusText) {
            if (window.PFAnimations) PFAnimations.setStatusText(progressStatusText, 'Blueprint complete!');
            else progressStatusText.textContent = 'Blueprint complete!';
          }
          this.refreshIcons();

          setTimeout(() => {
            if (apiResult && apiResult.blueprint) {
              this.renderBlueprint(apiResult.blueprint, apiResult.mode);
            } else {
              this.toast(apiError || 'Failed to generate blueprint. Please try again.', 'error');
              this.showView('generatorView');
            }
          }, 360);
        } else {
          ticksWaiting++;
          if (ticksWaiting % 7 === 0 && progressStatusText) {
            const msg = waitMessages[waitMsgIdx % waitMessages.length];
            waitMsgIdx++;
            if (window.PFAnimations) PFAnimations.setStatusText(progressStatusText, msg);
            else progressStatusText.textContent = msg;
          }
        }
      }
    }, 450);
  },

  // ── Render Blueprint ────────────────────────────────────────────────────────
  renderBlueprint(bp, mode = 'ai') {
    this.blueprint = bp;

    // Save active blueprint to localStorage for separate pages to access
    try {
      localStorage.setItem('projectforge_active_blueprint', JSON.stringify(bp));
    } catch(e){}

    // Header & Meta
    document.getElementById('bpTitle').textContent = bp.project_name || 'Generated Project';
    document.getElementById('bpDomain').textContent = bp.domain || '-';
    document.getElementById('bpPlatform').textContent = bp.platform || '-';
    document.getElementById('bpDifficulty').textContent = bp.difficulty || '-';
    document.getElementById('bpCost').textContent = bp.estimated_cost || '-';
    document.getElementById('bpTime').textContent = bp.build_time_hours || '-';
    document.getElementById('bpFeasibility').textContent = (bp.feasibility_score || 95) + '%';

    const modeText = document.getElementById('bpModeText');
    const modeBadge = document.getElementById('blueprintModeBadge');
    if (mode === 'demo') {
      if (modeText) modeText.textContent = 'Demo Mode';
      if (modeBadge) modeBadge.className = 'badge badge-cyan';
    } else {
      if (modeText) modeText.textContent = 'AI Generated';
      if (modeBadge) modeBadge.className = 'badge badge-purple';
    }

    // Dynamic Section Count
    let generatedSections = 0;
    if (bp.overview) generatedSections++;
    if (bp.requirements && (bp.requirements.hardware || bp.requirements.software)) generatedSections++;
    if (bp.components && bp.components.length > 0) generatedSections++;
    if (bp.circuit_guidance) generatedSections++;
    if (bp.implementation_steps && bp.implementation_steps.length > 0) generatedSections++;
    if (bp.sample_code && bp.sample_code.code) generatedSections++;
    if (bp.market_analysis) generatedSections++;

    const compText = document.getElementById('blueprintCompletionText');
    if (compText) compText.textContent = `Blueprint Complete • ${generatedSections} / 7 Sections Generated`;

    // 1. Overview
    const ov = bp.overview || {};
    document.getElementById('bpObjective').textContent = ov.objective || '-';
    document.getElementById('bpProblem').textContent = ov.problem_solved || '-';
    document.getElementById('bpUsers').textContent = ov.target_users || '-';
    document.getElementById('bpHow').textContent = ov.how_it_works || '-';

    // 2. Requirements
    const reqs = bp.requirements || {};
    this.renderList('bpHardwareReqs', reqs.hardware || []);
    this.renderList('bpSoftwareReqs', reqs.software || []);
    this.renderList('bpFuncReqs', reqs.functional || []);
    this.renderList('bpNonFuncReqs', reqs.non_functional || []);

    // 3. BOM & Costs (TanStack Table + Real Cost Breakdown Chart)
    const bomItems = (bp.components || []).map(c => {
      const rawCost = String(c.estimated_cost || '0');
      const numMatch = rawCost.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
      const costNum = numMatch ? parseFloat(numMatch[1]) : 0;
      return {
        component: c.component || c.name || '-',
        quantity: Number(c.quantity) || 1,
        purpose: c.purpose || '-',
        estimated_cost: c.estimated_cost || '-',
        cost_num: costNum,
        alternative: c.alternative || 'Standard'
      };
    });

    const parseBomBody = () => {
      const bomBody = document.getElementById('bomTableBody');
      if (!bomBody) return;
      bomBody.innerHTML = '';
      bomItems.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${c.component}</strong></td>
          <td>${c.quantity}</td>
          <td>${c.purpose}</td>
          <td style="color:#181817;font-weight:600;font-variant-numeric:tabular-nums;">${c.estimated_cost}</td>
          <td class="text-muted" style="font-size:12px;">${c.alternative}</td>
        `;
        bomBody.appendChild(tr);
      });
    };

    if (window.PFDataTable && document.getElementById('bomTable')) {
      const bomCols = [
        { id: 'component', accessorFn: r => r.component, render: r => `<strong>${r.component}</strong>` },
        { id: 'quantity', accessorFn: r => r.quantity, sortingFn: 'basic', render: r => `${r.quantity}` },
        { id: 'purpose', accessorFn: r => r.purpose, render: r => r.purpose },
        { id: 'cost_num', accessorFn: r => r.cost_num, sortingFn: 'basic', render: r => `<span style="color:#181817;font-weight:600;font-variant-numeric:tabular-nums;">${r.estimated_cost}</span>` },
        { id: 'alternative', accessorFn: r => r.alternative, render: r => `<span class="text-muted" style="font-size:12px;">${r.alternative}</span>` }
      ];
      if (!this._bomTable) {
        this._bomTable = new PFDataTable({
          table: '#bomTable',
          tbody: '#bomTableBody',
          columns: bomCols,
          data: bomItems,
          pageSize: 8,
          searchPlaceholder: 'Filter BOM components...'
        });
      } else {
        this._bomTable.setData(bomItems);
      }
    } else {
      parseBomBody();
    }

    // Real BOM Cost Breakdown Chart
    const bomChartCard = document.getElementById('bomChartCard');
    const bomChartCount = document.getElementById('bomChartCount');
    if (bomChartCard && window.PFCharts && bomItems.some(i => i.cost_num > 0)) {
      bomChartCard.style.display = 'block';
      if (bomChartCount) bomChartCount.textContent = `${bomItems.length} Items`;
      const chartData = bomItems
        .filter(i => i.cost_num > 0)
        .slice(0, 10)
        .map((i, idx) => ({
          label: i.component.split('(')[0].trim().slice(0, 14),
          value: i.cost_num,
          sublabel: `Qty ${i.quantity}`,
          secondary: idx % 2 === 1
        }));
      PFCharts.renderBarChart('bomCostChart', chartData, {
        unitPrefix: '₹',
        ariaLabel: 'BOM component cost breakdown in INR'
      });
    } else if (bomChartCard) {
      bomChartCard.style.display = 'none';
    }

    const ba = bp.budget_analysis || {};
    document.getElementById('bpTotalCost').textContent = ba.total_cost || bp.estimated_cost || '-';
    const bStatus = document.getElementById('bpBudgetStatus');
    if (bStatus) {
      bStatus.textContent = ba.status || 'Within Budget';
      bStatus.className = 'badge ' + ((ba.status || '').toLowerCase().includes('exceed') ? 'badge-outline' : 'badge-green');
    }
    this.renderList('bpCostTips', ba.cost_saving_tips || ['Buy components in multipacks to save ~15%', 'Use clones for non-critical sensors during initial prototyping']);

    // 4. Circuit Diagram & Wiring Guide
    const cg = bp.circuit_guidance || bp.circuit || {};
    const mcu = cg.microcontroller || bp.platform || 'ESP32 DevKit V1';
    document.getElementById('bpCircuitMCU').textContent = mcu;

    // Render Safety Warnings
    const safetyList = document.getElementById('circuitSafetyList');
    if (safetyList) {
      safetyList.innerHTML = '';
      const warnings = cg.safety_warnings || [
        'Common Ground Requirement: Ensure all sensors, actuators, and external power supplies share a unified GND.',
        'Voltage Compatibility: Verify 3.3V vs 5V logic tolerances on sensor input pins before powering.',
        'High-Current Load Warning: Power motors and servos from dedicated rails rather than MCU LDO pins.'
      ];
      warnings.forEach(w => {
        const li = document.createElement('li');
        li.textContent = w;
        safetyList.appendChild(li);
      });
    }

    // Auto-synthesize connections if backend list is empty
    if ((!cg.connections || cg.connections.length === 0) && window.CircuitVisualizer && typeof CircuitVisualizer.synthesizeConnections === 'function') {
      cg.connections = CircuitVisualizer.synthesizeConnections(mcu, bp.components);
    }

    const conns = cg.connections || [];
    const pinRows = conns.map(conn => ({
      source: conn.source || '-',
      pin: conn.pin || '-',
      target: conn.target || mcu,
      target_pin: conn.target_pin || '-',
      wire_color: conn.wire_color || 'Standard',
      wire_hex: conn.wire_color || conn.color || '#4a5568',
      description: conn.description || 'Interconnect'
    }));

    if (window.PFDataTable && document.getElementById('pinTable') && pinRows.length > 0) {
      const pinCols = [
        { id: 'source', render: r => `<strong>${r.source}</strong>` },
        { id: 'pin', render: r => `<span class="badge badge-outline">${r.pin}</span>` },
        { id: 'target', render: r => `<strong>${r.target}</strong>` },
        { id: 'target_pin', render: r => `<span class="badge badge-outline">${r.target_pin}</span>` },
        { id: 'wire_color', render: r => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${r.wire_hex};margin-right:6px;vertical-align:middle;"></span>${r.wire_color}` },
        { id: 'description', render: r => `<span class="text-muted">${r.description}</span>` }
      ];
      if (!this._pinTable) {
        this._pinTable = new PFDataTable({
          table: '#pinTable',
          tbody: '#pinTableBody',
          columns: pinCols,
          data: pinRows,
          pageSize: 8,
          filterKey: 'source',
          filterLabel: 'All Components',
          searchPlaceholder: 'Filter pin connections...'
        });
      } else {
        this._pinTable.setData(pinRows);
      }
    } else {
      const pinBody = document.getElementById('pinTableBody');
      pinBody.innerHTML = '';
      if (pinRows.length === 0) {
        pinBody.innerHTML = '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:16px;">Detailed wiring specifications available in component datasheets.</td></tr>';
      } else {
        pinRows.forEach(conn => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${conn.source}</strong></td>
            <td><span class="badge badge-outline">${conn.pin}</span></td>
            <td><strong>${conn.target}</strong></td>
            <td><span class="badge badge-outline">${conn.target_pin}</span></td>
            <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${conn.wire_hex};margin-right:6px;vertical-align:middle;"></span>${conn.wire_color}</td>
            <td class="text-muted">${conn.description}</td>
          `;
          pinBody.appendChild(tr);
        });
      }
    }

    const signalFlowGrid = document.getElementById('signalFlowGrid');
    if (signalFlowGrid) {
      signalFlowGrid.innerHTML = '';
      if (conns.length > 0) {
        conns.forEach(conn => {
          const card = document.createElement('div');
          card.className = 'signal-flow-card';
          card.innerHTML = `
            <div class="signal-node">
              <span class="node-name">${conn.source || 'MCU'}</span>
              <span class="node-pin">${conn.pin || 'Pin'}</span>
            </div>
            <div class="signal-arrow">
              <i data-lucide="arrow-right" class="icon-xs"></i>
            </div>
            <div class="signal-node" style="text-align:right;">
              <span class="node-name">${conn.target || mcu}</span>
              <span class="node-pin">${conn.target_pin || 'Pin'}</span>
            </div>
          `;
          signalFlowGrid.appendChild(card);
        });
      } else {
        signalFlowGrid.innerHTML = '<div style="color:#64748b;font-size:12px;padding:8px;">Detailed pin connection table provided below.</div>';
      }
    }

    // Render Interactive SVG Circuit Diagram
    if (window.CircuitVisualizer && typeof CircuitVisualizer.render === 'function') {
      try {
        CircuitVisualizer.render('circuitSvg', cg, bp.components);
      } catch (err) {
        console.error('Circuit SVG render error:', err);
      }
    }

    // 5. Checklist
    this.completedSteps.clear();
    const clContainer = document.getElementById('bpChecklist');
    clContainer.innerHTML = '';
    const steps = bp.implementation_steps || [];
    steps.forEach((step, idx) => {
      const item = document.createElement('div');
      item.className = 'checklist-item';
      item.id = `step_${idx}`;
      item.innerHTML = `
        <div class="chk-box" onclick="App.toggleChecklist(${idx})">
          <i data-lucide="check" class="icon-xs"></i>
        </div>
        <div class="chk-content">
          <div class="chk-title">Step ${step.step || idx + 1}: ${step.title || 'Phase'} <span class="chk-time">${step.time_est || ''}</span></div>
          <div class="chk-desc">${step.description || ''}</div>
        </div>
      `;
      clContainer.appendChild(item);
    });
    this.updateChecklistProgress(steps.length);

    // 6. Code
    const sc = bp.sample_code || {};
    document.getElementById('bpCodeLang').textContent = sc.language || 'C++';
    document.getElementById('bpCodeFilename').textContent = sc.filename || 'firmware.ino';
    document.getElementById('bpCodeBlock').textContent = sc.code || '// No sample code generated';

    // 7. Market Analysis
    const ma = bp.market_analysis || {};
    this.renderList('bpExistingSol', ma.existing_projects || []);
    this.renderList('bpMarketGaps', ma.market_gaps || []);
    this.renderList('bpInnovations', ma.innovation_opportunities || []);

    this.showView('resultsView');
    if (window.PFAnimations) {
      document.querySelectorAll('#resultsView .dashboard-section').forEach((sec, idx) => {
        sec.style.setProperty('--pf-delay', `${Math.min(idx * 45, 270)}ms`);
      });
      const feasEl = document.getElementById('bpFeasibility');
      const feasNum = parseInt(bp.feasibility_score || 95, 10);
      if (feasEl && Number.isFinite(feasNum)) {
        PFAnimations.animateNumber(feasEl, feasNum, n => `${n}%`, 360);
      }
    }
  },

  renderList(elementId, items) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = '';
    if (!items || items.length === 0) {
      el.innerHTML = '<li class="text-muted">Standard specifications apply.</li>';
      return;
    }
    items.forEach(it => {
      const li = document.createElement('li');
      li.textContent = it;
      el.appendChild(li);
    });
  },

  toggleChecklist(idx) {
    const item = document.getElementById(`step_${idx}`);
    if (!item) return;
    if (this.completedSteps.has(idx)) {
      this.completedSteps.delete(idx);
      item.classList.remove('completed');
    } else {
      this.completedSteps.add(idx);
      item.classList.add('completed');
      const box = item.querySelector('.chk-box');
      if (box) {
        box.classList.remove('pf-check-pop');
        void box.offsetWidth;
        box.classList.add('pf-check-pop');
      }
    }
    const total = (this.blueprint && this.blueprint.implementation_steps) ? this.blueprint.implementation_steps.length : 0;
    this.updateChecklistProgress(total);
    this.refreshIcons();
  },

  updateChecklistProgress(total) {
    const el = document.getElementById('checklistProgress');
    if (el) el.textContent = `${this.completedSteps.size} / ${total} completed`;
  },

  copyCode() {
    const code = document.getElementById('bpCodeBlock').textContent;
    navigator.clipboard.writeText(code).then(() => {
      const btnText = document.getElementById('copyBtnText');
      if (btnText) btnText.textContent = 'Copied!';
      this.toast('Firmware code copied to clipboard.', 'success');
      setTimeout(() => {
        if (btnText) btnText.textContent = 'Copy Code';
      }, 2000);
    });
  },

  downloadCode() {
    if (!this.blueprint || !this.blueprint.sample_code) return;
    const sc = this.blueprint.sample_code;
    const blob = new Blob([sc.code || ''], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = sc.filename || 'project_firmware.ino';
    a.click();
    this.toast(`Downloaded ${a.download}`, 'success');
  },

  async exportMarkdown() {
    if (!this.blueprint) return;
    try {
      const res = await fetch('/api/export/markdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprint: this.blueprint })
      });
      const data = await res.json();
      if (data.success) {
        const blob = new Blob([data.markdown], { type: 'text/markdown' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (this.blueprint.project_name || 'project').toLowerCase().replace(/[^a-z0-9]/g, '_') + '_blueprint.md';
        a.click();
        this.toast('Markdown blueprint downloaded.', 'success');
      }
    } catch (e) {
      this.toast('Export failed.', 'error');
    }
  },

  exportJSON() {
    if (!this.blueprint) return;
    const blob = new Blob([JSON.stringify(this.blueprint, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (this.blueprint.project_name || 'project').toLowerCase().replace(/[^a-z0-9]/g, '_') + '_data.json';
    a.click();
    this.toast('JSON data exported.', 'success');
  },

  // ── Live Ecosystem Summary (100% real counts from existing APIs) ────────────
  async loadLiveSummary() {
    const el = document.getElementById('homeLiveSummary');
    if (!el) return;
    try {
      const [mpRes, stRes, evRes, prRes] = await Promise.allSettled([
        fetch('/api/marketplace/components').then(r => r.json()),
        fetch('/api/stores/search').then(r => r.json()),
        fetch('/api/events').then(r => r.json()),
        fetch('/api/presets').then(r => r.json())
      ]);
      const mpCount = mpRes.status === 'fulfilled' && mpRes.value.components ? mpRes.value.components.length : 0;
      const stCount = stRes.status === 'fulfilled' && stRes.value.stores ? stRes.value.stores.length : 0;
      const evCount = evRes.status === 'fulfilled' && evRes.value.events ? evRes.value.events.length : 0;
      const prCount = prRes.status === 'fulfilled' && prRes.value.presets ? prRes.value.presets.length : 0;
      el.innerHTML = `<span class="status-dot green"></span><span>Live catalog: <strong>${prCount}</strong> presets &middot; <strong>${mpCount}</strong> components &middot; <strong>${stCount}</strong> stores &middot; <strong>${evCount}</strong> events</span>`;
    } catch (e) {
      el.innerHTML = `<span class="status-dot green"></span><span>Live catalog ready</span>`;
    }
  },

  // ── Project to Marketplace Connection ───────────────────────────────────────
  findComponentsAndCompare() {
    if (this.blueprint && this.blueprint.components) {
      try {
        localStorage.setItem('projectforge_active_bom', JSON.stringify({
          project_name: this.blueprint.project_name,
          components: this.blueprint.components
        }));
      } catch (e) {}
    }
    window.location.href = '/marketplace';
  }
};

document.addEventListener('DOMContentLoaded', () => {
    // Add click handler to Circuit sidebar item to guarantee rendering
    document.querySelectorAll('.sidebar-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (item.getAttribute('href') === '#secCircuit' && window.CircuitVisualizer) {
          setTimeout(() => {
            if (App.blueprint && App.blueprint.circuit_guidance) {
              CircuitVisualizer.render('circuitSvg', App.blueprint.circuit_guidance, App.blueprint.components);
            }
          }, 50);
        }
      });
    });
  App.refreshIcons();
  App.loadPresets();
  App.loadLiveSummary();
  if (window.location.hash === '#generate') {
    App.showView('generatorView');
  }
});

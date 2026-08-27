
// ProjectForge AI - Main Application JavaScript (Professional SaaS Interface)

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
    if (v) { v.classList.add('active'); this.currentView = viewId; }
    window.scrollTo(0, 0);
    this.refreshIcons();
  },

  // ── Toast Notifications (Clean SaaS Style) ──────────────────────────────────
  toast(msg, type = 'info', duration = 3000) {
    const t = document.getElementById('toast');
    const toastIcon = document.getElementById('toastIcon');
    const toastText = document.getElementById('toastText');
    if (!t) return;

    t.className = `toast ${type}`;
    if (toastText) toastText.textContent = msg;

    const iconMap = {
      success: '<i data-lucide="check-circle-2" class="icon-sm"></i>',
      error: '<i data-lucide="alert-circle" class="icon-sm"></i>',
      info: '<i data-lucide="info" class="icon-sm"></i>'
    };

    if (toastIcon) {
      toastIcon.innerHTML = iconMap[type] || iconMap.info;
    }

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

  closeModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.remove('active');
  },

  executeRegenerate() {
    this.closeModal();
    if (this.lastPayload) {
      this.generateProject(null, this.lastPayload);
    } else {
      this.showView('generatorView');
    }
  },

  // ── Generate Project with Real Step Progress ─────────────────────────────────
  async generateProject(e, customPayload = null) {
    e && e.preventDefault();

    let payload = customPayload;
    if (!payload) {
      const idea = document.getElementById('ideaInput')?.value?.trim();
      if (!idea) { this.toast('Please enter a project idea.', 'error'); return; }

      payload = {
        idea,
        domain: document.getElementById('domainSelect')?.value || 'IoT',
        budget: parseInt(document.getElementById('budgetInput')?.value) || 2000,
        difficulty: document.getElementById('difficultySelect')?.value || 'Beginner',
        platform: document.getElementById('platformSelect')?.value || 'Arduino Uno'
      };
    }

    this.lastPayload = payload;

    // Switch to generator view if not already there
    this.showView('generatorView');

    const form = document.getElementById('generatorForm');
    const loader = document.getElementById('aiLoader');
    const submitBtn = document.getElementById('submitBtn');
    const progressFill = document.getElementById('progressFill');
    const progressPercent = document.getElementById('progressPercent');

    form.style.display = 'none';
    loader.classList.add('visible');
    submitBtn.disabled = true;

    // Initialize 7-step pipeline states: 1=active, 2..7=pending
    const totalStages = 7;
    const stageItems = [
      document.getElementById('s1'),
      document.getElementById('s2'),
      document.getElementById('s3'),
      document.getElementById('s4'),
      document.getElementById('s5'),
      document.getElementById('s6'),
      document.getElementById('s7')
    ];

    const updateStageUI = (currentStageIndex) => {
      stageItems.forEach((item, idx) => {
        if (!item) return;
        const indicator = item.querySelector('.stage-indicator');
        if (idx < currentStageIndex) {
          // Completed
          item.className = 'stage-item completed';
          if (indicator) indicator.innerHTML = '<i data-lucide="check" class="stage-check-icon"></i>';
        } else if (idx === currentStageIndex) {
          // Active
          item.className = 'stage-item active';
          if (indicator) indicator.innerHTML = '<span class="stage-spinner"></span>';
        } else {
          // Pending
          item.className = 'stage-item pending';
          if (indicator) indicator.innerHTML = '<span class="indicator-dot"></span>';
        }
      });

      const pct = Math.min(100, Math.round(((currentStageIndex + 0.5) / totalStages) * 100));
      if (progressFill) progressFill.style.width = `${pct}%`;
      if (progressPercent) progressPercent.textContent = `${pct}%`;
      this.refreshIcons();
    };

    let currentStep = 0;
    updateStageUI(0);

    // Sequential stage timer
    let isApiDone = false;
    let apiData = null;
    let apiError = null;

    const stepTimer = setInterval(() => {
      if (currentStep < 5) {
        currentStep++;
        updateStageUI(currentStep);
      } else if (currentStep === 5 && isApiDone) {
        currentStep = 6;
        updateStageUI(6);
      }
    }, 700);

    // Fetch API
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        apiData = data;
        isApiDone = true;
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    } catch (err) {
      apiError = err;
      isApiDone = true;
    }

    // Wait until animation catches up with API completion
    const checkCompletion = setInterval(() => {
      if (isApiDone) {
        clearInterval(stepTimer);
        clearInterval(checkCompletion);

        if (apiError) {
          this.toast(apiError.message || 'Generation failed. Please try again.', 'error');
          form.style.display = 'block';
          loader.classList.remove('visible');
          submitBtn.disabled = false;
          return;
        }

        // Complete final step to 100%
        stageItems.forEach(item => {
          if (item) {
            item.className = 'stage-item completed';
            const indicator = item.querySelector('.stage-indicator');
            if (indicator) indicator.innerHTML = '<i data-lucide="check" class="stage-check-icon"></i>';
          }
        });
        if (progressFill) progressFill.style.width = '100%';
        if (progressPercent) progressPercent.textContent = '100%';
        this.refreshIcons();

        this.blueprint = apiData;
        setTimeout(() => {
          this.renderBlueprint(apiData);
          this.showView('blueprintView');
          form.style.display = 'block';
          loader.classList.remove('visible');
          submitBtn.disabled = false;
          this.toast('Blueprint generated successfully.', 'success');
        }, 500);
      }
    }, 200);
  },

  // ── Render Blueprint ─────────────────────────────────────────────────────────
  renderBlueprint(data) {
    const bp = data.blueprint;
    if (!bp) return;
    this.completedSteps = new Set();

    // Header Mode Badge
    const modeEl = document.getElementById('blueprintModeBadge');
    if (modeEl) {
      const isAI = data.mode === 'ai';
      modeEl.className = `blueprint-mode-badge${!isAI ? ' demo' : ''}`;
      modeEl.innerHTML = isAI
        ? '<i data-lucide="sparkles" class="icon-xs"></i> <span>AI Generated</span>'
        : '<i data-lucide="wrench" class="icon-xs"></i> <span>Demo Mode</span>';
    }

    // Dynamic Section Completion Count
    let sectionCount = 0;
    if (bp.overview && Object.keys(bp.overview).length > 0) sectionCount++;
    if (bp.requirements && Object.keys(bp.requirements).length > 0) sectionCount++;
    if (bp.components && bp.components.length > 0) sectionCount++;
    if (bp.circuit_guidance) sectionCount++;
    if (bp.implementation_steps && bp.implementation_steps.length > 0) sectionCount++;
    if (bp.sample_code && bp.sample_code.code) sectionCount++;
    if (bp.market_analysis && Object.keys(bp.market_analysis).length > 0) sectionCount++;

    this.setEl('completionText', `Blueprint Complete • ${sectionCount} / 7 Sections Generated`);

    this.setEl('blueprintTitle', bp.project_name || 'Project Blueprint');
    this.setEl('bpDomain', bp.domain || '–');
    this.setEl('bpPlatform', bp.platform || '–');
    this.setEl('bpDifficulty', bp.difficulty || '–');
    this.setEl('bpCost', bp.estimated_cost || '–');
    this.setEl('bpTime', bp.build_time_hours || '–');
    this.setEl('bpFeasibility', (bp.feasibility_score || 0) + '%');

    // Overview
    const ov = bp.overview || {};
    this.setEl('bpObjective', ov.objective || '–');
    this.setEl('bpProblem', ov.problem_solved || '–');
    this.setEl('bpTargetUsers', ov.target_users || '–');
    this.setEl('bpHowItWorks', ov.how_it_works || '–');

    // Requirements
    this.renderList('hwList', (bp.requirements || {}).hardware || [], 'cpu', '#6366f1');
    this.renderList('swList', (bp.requirements || {}).software || [], 'code-2', '#06b6d4');
    this.renderList('funcList', (bp.requirements || {}).functional || [], 'check-circle-2', '#10b981');
    this.renderList('nonfuncList', (bp.requirements || {}).non_functional || [], 'shield-check', '#8b5cf6');

    // BOM Table
    this.renderBOM(bp.components || [], bp.budget_analysis || {});

    // Circuit
    const cg = bp.circuit_guidance || {};
    this.setEl('bpMCU', cg.microcontroller || '–');
    this.setEl('circuitNotes', cg.notes || 'Always double-check supply voltage compatibility before powering on.');
    CircuitViz.render('circuitDiagram', cg);
    this.renderConnectionTable(cg.connections || []);
    this.renderSignalFlow(cg.connections || []);

    // Checklist
    this.renderChecklist(bp.implementation_steps || []);

    // Sample Code
    const sc = bp.sample_code || {};
    this.setEl('codeLang', sc.language || 'C++ (Arduino)');
    this.setEl('codeFilename', sc.filename || 'project.ino');
    const codeEl = document.getElementById('sampleCode');
    if (codeEl) { codeEl.textContent = sc.code || '// No code generated'; }

    // Market Analysis
    const ma = bp.market_analysis || {};
    this.renderMarketList('existingProjectsList', ma.existing_projects || []);
    this.renderMarketList('marketGapsList', ma.market_gaps || []);
    this.renderMarketList('innovationList', ma.innovation_opportunities || []);

    this.refreshIcons();
  },

  setEl(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  },

  renderList(containerId, items, iconName, color = '#6366f1') {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = items.map(item => `
      <li class="req-item">
        <span class="req-icon" style="color:${color};"><i data-lucide="${iconName}" class="icon-xs"></i></span>
        <span>${item}</span>
      </li>
    `).join('');
  },

  renderBOM(components, budget) {
    const tbody = document.getElementById('bomTableBody');
    const totalEl = document.getElementById('bomTotal');
    const savingsEl = document.getElementById('bomSavings');
    const tipsEl = document.getElementById('costSavingTips');

    if (tbody) {
      const total = components.reduce((s, c) => s + (c.cost_num || 0), 0);
      tbody.innerHTML = components.map(c => `
        <tr>
          <td><strong>${c.component}</strong></td>
          <td style="text-align:center">${c.quantity || 1}</td>
          <td style="color:#94a3b8;font-size:0.82rem">${c.purpose}</td>
          <td><span class="cost-badge">${c.estimated_cost}</span></td>
          <td><span class="alt-text">${c.alternative || 'N/A'}</span></td>
        </tr>
      `).join('') + `
        <tr class="bom-total-row">
          <td colspan="3"><strong>Total Bill of Materials</strong></td>
          <td><span class="cost-badge">Rs.${total.toLocaleString('en-IN')}</span></td>
          <td></td>
        </tr>
      `;
    }

    if (totalEl) totalEl.textContent = budget.total_cost || '–';
    if (savingsEl) savingsEl.textContent = budget.status || '–';
    if (tipsEl) {
      tipsEl.innerHTML = (budget.cost_saving_tips || []).map(tip => `
        <li class="req-item">
          <span class="req-icon" style="color:#eab308;"><i data-lucide="lightbulb" class="icon-xs"></i></span>
          <span>${tip}</span>
        </li>
      `).join('');
    }
  },

  renderConnectionTable(connections) {
    const el = document.getElementById('connectionTableBody');
    if (!el) return;
    el.innerHTML = connections.map(c => `
      <tr>
        <td>${c.source}</td>
        <td><span class="pin-chip">${c.pin}</span></td>
        <td><span class="color-dot" style="background:${c.color || '#6366f1'}"></span>${c.target}</td>
        <td><span class="pin-chip">${c.target_pin}</span></td>
        <td style="color:#94a3b8;font-size:0.8rem">${c.description || ''}</td>
      </tr>
    `).join('');
  },

  renderSignalFlow(connections) {
    const el = document.getElementById('signalFlowGrid');
    if (!el) return;
    if (!connections || connections.length === 0) {
      el.innerHTML = '<div style="color:#94a3b8;font-size:0.82rem;padding:12px;">Detailed circuit visualization requires additional component validation.</div>';
      return;
    }

    el.innerHTML = connections.slice(0, 8).map(c => `
      <div class="signal-flow-card">
        <div class="flow-source">
          <span class="flow-node">${c.source}</span>
          <span class="flow-pin">${c.pin}</span>
        </div>
        <div class="flow-arrow">
          <i data-lucide="arrow-right" class="icon-xs" style="color:${c.color || '#6366f1'}"></i>
        </div>
        <div class="flow-target">
          <span class="flow-node">${c.target}</span>
          <span class="flow-pin">${c.target_pin}</span>
        </div>
      </div>
    `).join('');
  },

  renderChecklist(steps) {
    const el = document.getElementById('checklistContainer');
    if (!el) return;
    el.innerHTML = steps.map(step => `
      <div class="checklist-item" data-step="${step.step}" onclick="App.toggleStep(${step.step}, this)">
        <div class="check-toggle" id="check-${step.step}">
          <i data-lucide="check" class="check-icon"></i>
        </div>
        <div class="step-info">
          <div class="step-title">Step ${step.step}: ${step.title}</div>
          <div class="step-desc">${step.description}</div>
          <div class="step-time">Estimated: ${step.time_est}</div>
        </div>
      </div>
    `).join('');
    this.refreshIcons();
  },

  toggleStep(stepNum, el) {
    if (this.completedSteps.has(stepNum)) {
      this.completedSteps.delete(stepNum);
      el.classList.remove('done');
    } else {
      this.completedSteps.add(stepNum);
      el.classList.add('done');
    }
    const total = document.querySelectorAll('.checklist-item').length;
    const done = this.completedSteps.size;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    this.setEl('progressLabel', `${done}/${total} steps (${pct}%)`);
    this.toast(
      done === total && total > 0 ? 'All steps completed.' : `Step ${stepNum} updated.`,
      done === total && total > 0 ? 'success' : 'info',
      2000
    );
  },

  renderMarketList(id, items) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = items.map(item => `<li>${item}</li>`).join('');
  },

  // ── Preset Launcher ──────────────────────────────────────────────────────────
  async loadPresets() {
    const grid = document.getElementById('presetsGrid');
    if (!grid) return;

    const presetData = [
      { id: 'smart_irrigation', icon: 'sprout', name: 'Smart Irrigation System', domain: 'IoT / Agriculture', cost: 'Rs.1,410', diff: 'Beginner', idea: 'automated soil moisture smart irrigation system for plants' },
      { id: 'gas_leak_detector', icon: 'flame', name: 'Gas Leak Detector', domain: 'Safety / IoT', cost: 'Rs.990', diff: 'Beginner', idea: 'gas leak detection and alarm system for home safety' },
      { id: 'home_automation', icon: 'home', name: 'Home Automation', domain: 'IoT / Smart Home', cost: 'Rs.1,200', diff: 'Intermediate', idea: 'home automation system with relay control and IoT dashboard' },
      { id: 'rfid_attendance', icon: 'id-card', name: 'RFID Attendance', domain: 'Embedded Systems', cost: 'Rs.1,100', diff: 'Beginner', idea: 'RFID card-based attendance tracking system' },
      { id: 'obstacle_robot', icon: 'bot', name: 'Obstacle Avoiding Robot', domain: 'Robotics', cost: 'Rs.1,500', diff: 'Intermediate', idea: 'autonomous obstacle avoiding robot car with ultrasonic sensors' },
      { id: 'health_monitor', icon: 'heart-pulse', name: 'Health Monitor Band', domain: 'Healthcare / IoT', cost: 'Rs.1,800', diff: 'Intermediate', idea: 'wearable health monitoring band with heart rate and SpO2 sensor' }
    ];

    grid.innerHTML = presetData.map(p => `
      <div class="preset-card" onclick="App.launchPreset('${p.idea}', '${p.domain}')">
        <div class="preset-icon"><i data-lucide="${p.icon}"></i></div>
        <div class="preset-name">${p.name}</div>
        <div class="preset-meta">
          <span class="badge badge-domain">${p.domain}</span>
          <span class="badge badge-cost">${p.cost}</span>
          <span class="badge badge-diff">${p.diff}</span>
        </div>
      </div>
    `).join('');

    this.refreshIcons();
  },

  launchPreset(idea, domain) {
    const ideaInput = document.getElementById('ideaInput');
    const domainSelect = document.getElementById('domainSelect');
    if (ideaInput) ideaInput.value = idea;
    if (domainSelect) domainSelect.value = domain.split('/')[0].trim();
    this.showView('generatorView');
    setTimeout(() => {
      document.getElementById('generatorForm') && this.generateProject();
    }, 300);
  },

  // ── Export ───────────────────────────────────────────────────────────────────
  async exportMarkdown() {
    if (!this.blueprint) { this.toast('No blueprint to export.', 'error'); return; }
    try {
      const res = await fetch('/api/export/markdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprint: this.blueprint.blueprint })
      });
      const data = await res.json();
      if (data.success) {
        const blob = new Blob([data.markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = data.filename || 'blueprint.md'; a.click();
        URL.revokeObjectURL(url);
        this.toast('Markdown exported.', 'success');
      }
    } catch (e) { this.toast('Export failed.', 'error'); }
  },

  exportJSON() {
    if (!this.blueprint) { this.toast('No blueprint to export.', 'error'); return; }
    const blob = new Blob([JSON.stringify(this.blueprint.blueprint, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = 'blueprint.json'; a.click(); URL.revokeObjectURL(url);
    this.toast('JSON exported.', 'success');
  },

  printPDF() {
    window.print();
  },

  copyCode() {
    const code = document.getElementById('sampleCode')?.textContent;
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      const btn = document.querySelector('.code-btn[onclick*="copyCode"]');
      if (btn) {
        btn.innerHTML = '<i data-lucide="check" class="icon-xs"></i> <span class="btn-text">Copied</span>';
        btn.classList.add('copied');
        this.refreshIcons();
        setTimeout(() => {
          btn.innerHTML = '<i data-lucide="copy" class="icon-xs"></i> <span class="btn-text">Copy</span>';
          btn.classList.remove('copied');
          this.refreshIcons();
        }, 2200);
      }
      this.toast('Code copied to clipboard.', 'success');
    });
  },

  downloadCode() {
    const code = document.getElementById('sampleCode')?.textContent;
    const filename = document.getElementById('codeFilename')?.textContent || 'project.ino';
    if (!code) return;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    this.toast('Code downloaded.', 'success');
  },

  scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelectorAll('.sidebar-nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.target === id);
    });
  },

  // ── Init ─────────────────────────────────────────────────────────────────────
  init() {
    this.showView('landingView');
    this.loadPresets();
    this.refreshIcons();

    // Sidebar intersection observer
    const sections = document.querySelectorAll('[data-section]');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.dataset.section;
          document.querySelectorAll('.sidebar-nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.target === id);
          });
        }
      });
    }, { threshold: 0.2 });
    sections.forEach(s => observer.observe(s));
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());

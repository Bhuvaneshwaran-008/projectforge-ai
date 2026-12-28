// ProjectForge AI - Professional Engineering Schematic Engine (v3.0 Centralized MCU)
// 5-Zone Automatic Layout: Center (MCU), Top (Displays), Left (Sensors), Right (Outputs), Bottom (Power)

const CircuitVisualizer = {
  currentScale: 1,
  panX: 0,
  panY: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  svgElement: null,
  cachedData: null,
  cachedComponents: null,
  layoutBounds: { minX: 0, minY: 0, width: 1200, height: 750 },

  render(targetId, circuitData, components) {
    let container = document.getElementById(targetId);
    if (!container) {
      console.warn('[CircuitVisualizer] Container not found:', targetId);
      return;
    }

    if (circuitData) this.cachedData = circuitData;
    if (components) this.cachedComponents = components;

    circuitData = circuitData || this.cachedData || {};
    components = components || this.cachedComponents || [];

    let connections = circuitData.connections || [];
    const mcuName = circuitData.microcontroller || 'ESP32 DevKit V1';

    if (connections.length === 0 && components && components.length > 0) {
      connections = this.synthesizeConnections(mcuName, components);
    }

    // Build Centralized 5-Zone Layout
    const layout = this.buildCentralizedLayout(mcuName, connections, components);
    const nodes = layout.nodes;
    this.layoutBounds = layout.bounds;

    const W = layout.bounds.width;
    const H = layout.bounds.height;

    // Build SVG
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('id', 'circuitSvg');
    svg.setAttribute('class', 'schematic-svg');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('style', 'display:block;width:100%;height:100%;min-height:500px;background:#fafaf8;border-radius:8px;');

    // Defs: Grid, Glow, Markers
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <pattern id="schematicGrid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(24, 24, 23, 0.06)" stroke-width="0.7"/>
      </pattern>
      <marker id="arrowCyan" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M 0 1 L 7 4 L 0 7 z" fill="#0e7490" />
      </marker>
      <filter id="nodeGlow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="rgba(24,24,23,0.07)" />
      </filter>
    `;
    svg.appendChild(defs);

    // Zoom/Pan root group
    const rootG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    rootG.setAttribute('id', 'schematicRootGroup');
    rootG.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.currentScale})`);

    // Background rect
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', W);
    bg.setAttribute('height', H);
    bg.setAttribute('fill', 'url(#schematicGrid)');
    rootG.appendChild(bg);

    // 1. Draw Power & Ground Common Bus Rails
    const mcuNode = nodes.find(n => n.type === 'mcu');
    if (mcuNode) {
      const busY = mcuNode.y + mcuNode.h + 20;
      const busG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      busG.setAttribute('class', 'power-bus-layer');

      // 5V Power Rail
      const rail5V = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      rail5V.setAttribute('d', `M ${mcuNode.x - 140} ${busY} L ${mcuNode.x + mcuNode.w + 140} ${busY}`);
      rail5V.setAttribute('stroke', '#c53030');
      rail5V.setAttribute('stroke-width', '2.2');
      rail5V.setAttribute('stroke-dasharray', '8 4');
      rail5V.setAttribute('opacity', '0.75');
      busG.appendChild(rail5V);

      const label5V = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label5V.setAttribute('x', mcuNode.x - 145);
      label5V.setAttribute('y', busY + 3);
      label5V.setAttribute('font-size', '8');
      label5V.setAttribute('font-weight', '600');
      label5V.setAttribute('fill', '#c53030');
      label5V.setAttribute('text-anchor', 'end');
      label5V.setAttribute('font-family', 'JetBrains Mono, monospace');
      label5V.textContent = '5V VCC RAIL';
      busG.appendChild(label5V);

      // GND Common Ground Rail
      const railGND = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      railGND.setAttribute('d', `M ${mcuNode.x - 140} ${busY + 14} L ${mcuNode.x + mcuNode.w + 140} ${busY + 14}`);
      railGND.setAttribute('stroke', '#4a5568');
      railGND.setAttribute('stroke-width', '2.2');
      railGND.setAttribute('opacity', '0.8');
      busG.appendChild(railGND);

      const labelGND = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      labelGND.setAttribute('x', mcuNode.x - 145);
      labelGND.setAttribute('y', busY + 17);
      labelGND.setAttribute('font-size', '8');
      labelGND.setAttribute('font-weight', '600');
      labelGND.setAttribute('fill', '#4a5568');
      labelGND.setAttribute('text-anchor', 'end');
      labelGND.setAttribute('font-family', 'JetBrains Mono, monospace');
      labelGND.textContent = 'GND COMMON RAIL';
      busG.appendChild(labelGND);

      rootG.appendChild(busG);
    }

    // 2. Draw Intelligent Orthogonal Wire Routes
    const wiresGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    wiresGroup.setAttribute('class', 'wires-layer');

    const peripheralNodes = nodes.filter(n => n.type !== 'mcu');

    connections.forEach((conn, ci) => {
      const srcName = (conn.source || '').toLowerCase();
      const pNode = peripheralNodes.find(n => n.name.toLowerCase().includes(srcName) || srcName.includes(n.name.toLowerCase())) || peripheralNodes[ci % Math.max(1, peripheralNodes.length)];
      if (!pNode || !mcuNode) return;

      const pPinIdx = Math.max(0, pNode.pins.findIndex(p => p.name.toLowerCase() === (conn.pin || '').toLowerCase()));
      const mPinIdx = Math.max(0, mcuNode.pins.findIndex(p => p.name.toLowerCase() === (conn.target_pin || '').toLowerCase()));

      let x1, y1, x2, y2, d;
      const color = conn.wire_color || this.getWireColor(conn.pin, conn.target_pin, ci);

      // Routing logic based on peripheral zone placement relative to central MCU
      if (pNode.zone === 'left') {
        // Left Sensor -> Central MCU Left Side
        x1 = pNode.x + pNode.w;
        y1 = pNode.y + 36 + pPinIdx * 18;
        x2 = mcuNode.x;
        y2 = mcuNode.y + 36 + (mPinIdx % Math.ceil(mcuNode.pins.length / 2)) * 20;

        const midX = x1 + 25 + (ci % 4) * 8;
        d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
      } else if (pNode.zone === 'right') {
        // Central MCU Right Side -> Right Actuator
        x1 = pNode.x;
        y1 = pNode.y + 36 + pPinIdx * 18;
        x2 = mcuNode.x + mcuNode.w;
        y2 = mcuNode.y + 36 + (mPinIdx % Math.ceil(mcuNode.pins.length / 2)) * 20;

        const midX = x1 - 25 - (ci % 4) * 8;
        d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
      } else if (pNode.zone === 'top') {
        // Top Display/Comms -> Central MCU Top
        x1 = pNode.x + 30 + pPinIdx * 25;
        y1 = pNode.y + pNode.h;
        x2 = mcuNode.x + 40 + (mPinIdx % 6) * 25;
        y2 = mcuNode.y;

        const midY = y1 + 18 + (ci % 3) * 8;
        d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
      } else {
        // Bottom Power/Supporting -> Central MCU Bottom
        x1 = pNode.x + 30 + pPinIdx * 25;
        y1 = pNode.y;
        x2 = mcuNode.x + 40 + (mPinIdx % 6) * 25;
        y2 = mcuNode.y + mcuNode.h;

        const midY = y1 - 18 - (ci % 3) * 8;
        d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
      }

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '1.8');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('opacity', '0.85');
      path.setAttribute('class', 'circuit-wire');
      wiresGroup.appendChild(path);

      // Terminal Solder Dots
      const dot1 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot1.setAttribute('cx', x1); dot1.setAttribute('cy', y1); dot1.setAttribute('r', '2.8');
      dot1.setAttribute('fill', color);
      wiresGroup.appendChild(dot1);

      const dot2 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot2.setAttribute('cx', x2); dot2.setAttribute('cy', y2); dot2.setAttribute('r', '2.8');
      dot2.setAttribute('fill', color);
      wiresGroup.appendChild(dot2);
    });

    rootG.appendChild(wiresGroup);

    // 3. Draw Component Schematic Cards
    const nodesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    nodesGroup.setAttribute('class', 'components-layer');

    nodes.forEach(node => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('transform', `translate(${node.x}, ${node.y})`);
      g.setAttribute('filter', 'url(#nodeGlow)');
      g.setAttribute('class', 'component-card-node');

      const w = node.w;
      const h = node.h;

      // Card Body
      const cardRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      cardRect.setAttribute('width', w);
      cardRect.setAttribute('height', h);
      cardRect.setAttribute('rx', '8');
      cardRect.setAttribute('fill', node.type === 'mcu' ? '#1b1c1a' : '#ffffff');
      cardRect.setAttribute('stroke', node.type === 'mcu' ? '#1b1c1a' : node.accent);
      cardRect.setAttribute('stroke-width', node.type === 'mcu' ? '2' : '1.4');
      g.appendChild(cardRect);

      // Card Header Banner
      const headerPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      headerPath.setAttribute('d', `M 0 8 Q 0 0 8 0 L ${w - 8} 0 Q ${w} 0 ${w} 8 L ${w} 24 L 0 24 Z`);
      headerPath.setAttribute('fill', node.type === 'mcu' ? '#282926' : node.headerBg);
      g.appendChild(headerPath);

      // Component Name
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      title.setAttribute('x', w / 2);
      title.setAttribute('y', '16');
      title.setAttribute('font-size', node.type === 'mcu' ? '11.5' : '10');
      title.setAttribute('font-weight', '700');
      title.setAttribute('fill', node.type === 'mcu' ? '#ffffff' : '#181817');
      title.setAttribute('text-anchor', 'middle');
      title.setAttribute('font-family', 'Inter, sans-serif');
      const shortName = node.name.length > 24 ? node.name.substring(0, 22) + '…' : node.name;
      title.textContent = shortName;
      g.appendChild(title);

      // Model Subtitle badge
      if (node.model) {
        const modelTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        modelTxt.setAttribute('x', w / 2);
        modelTxt.setAttribute('y', h - 6);
        modelTxt.setAttribute('font-size', '7.5');
        modelTxt.setAttribute('fill', node.type === 'mcu' ? '#b5b5ae' : '#8a8a83');
        modelTxt.setAttribute('text-anchor', 'middle');
        modelTxt.setAttribute('font-family', 'JetBrains Mono, monospace');
        modelTxt.textContent = `[ ${node.model} ]`;
        g.appendChild(modelTxt);
      }

      // Draw Component Pins
      node.pins.forEach((pin, pi) => {
        const isMcu = node.type === 'mcu';
        let pLabelX, pLabelY, anchor, padX, padY;

        if (isMcu) {
          // Dual Column MCU Pins (Left & Right)
          const half = Math.ceil(node.pins.length / 2);
          const isLeft = pi < half;
          const rowIdx = isLeft ? pi : (pi - half);
          const pinY = 36 + rowIdx * 18;

          pLabelX = isLeft ? 10 : (w - 10);
          pLabelY = pinY + 3;
          anchor = isLeft ? 'start' : 'end';
          padX = isLeft ? 0 : (w - 4);
          padY = pinY - 4;
        } else if (node.zone === 'top') {
          // Top Component: Pins along bottom edge
          pLabelX = 20 + pi * 25;
          pLabelY = h - 14;
          anchor = 'middle';
          padX = pLabelX - 2;
          padY = h - 4;
        } else if (node.zone === 'bottom') {
          // Bottom Component: Pins along top edge
          pLabelX = 20 + pi * 25;
          pLabelY = 36;
          anchor = 'middle';
          padX = pLabelX - 2;
          padY = 24;
        } else {
          // Left or Right Component
          const pinY = 36 + pi * 18;
          const isLeftComp = node.zone === 'left';
          pLabelX = isLeftComp ? (w - 10) : 10;
          pLabelY = pinY + 3;
          anchor = isLeftComp ? 'end' : 'start';
          padX = isLeftComp ? (w - 4) : 0;
          padY = pinY - 4;
        }

        const pLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        pLabel.setAttribute('x', pLabelX);
        pLabel.setAttribute('y', pLabelY);
        pLabel.setAttribute('font-size', '8');
        pLabel.setAttribute('font-weight', '600');
        pLabel.setAttribute('fill', isMcu ? '#e5e5e0' : '#3f3f3b');
        pLabel.setAttribute('text-anchor', anchor);
        pLabel.setAttribute('font-family', 'JetBrains Mono, monospace');
        pLabel.textContent = pin.name;
        g.appendChild(pLabel);

        const pad = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        pad.setAttribute('x', padX);
        pad.setAttribute('y', padY);
        pad.setAttribute('width', (node.zone === 'top' || node.zone === 'bottom') && !isMcu ? '6' : '4');
        pad.setAttribute('height', (node.zone === 'top' || node.zone === 'bottom') && !isMcu ? '4' : '8');
        pad.setAttribute('rx', '1');
        pad.setAttribute('fill', pin.color || '#0e7490');
        g.appendChild(pad);
      });

      nodesGroup.appendChild(g);
    });

    rootG.appendChild(nodesGroup);
    svg.appendChild(rootG);

    // Cross-Device Safe Mounting
    if (container.tagName.toLowerCase() === 'svg') {
      const parent = container.parentNode;
      if (parent) parent.replaceChild(svg, container);
    } else {
      container.innerHTML = '';
      container.appendChild(svg);
    }

    this.svgElement = svg;
    this.initPanZoom(svg);
    this.fitToCircuit();
  },

  // ── Centralized 5-Zone Layout Builder ───────────────────────────────────────
  buildCentralizedLayout(mcuName, connections, components) {
    const isEsp32 = mcuName.toLowerCase().includes('esp32');
    const nodes = [];

    // Group peripherals into 4 zones around the central MCU
    const topPeripherals = [];    // Displays & I2C UI
    const leftPeripherals = [];   // Sensors & Input telemetry
    const rightPeripherals = [];  // Actuators, Motors, Relays, Outputs
    const bottomPeripherals = []; // Power supplies, Batteries, Regulators

    const seen = new Set();
    connections.forEach(c => {
      const src = c.source;
      if (src && !seen.has(src) && !src.toLowerCase().includes(mcuName.toLowerCase())) {
        seen.add(src);
        const s = src.toLowerCase();

        if (s.includes('oled') || s.includes('lcd') || s.includes('display') || s.includes('tft') || s.includes('screen')) {
          topPeripherals.push(src);
        } else if (s.includes('battery') || s.includes('tp4056') || s.includes('charger') || s.includes('regulator') || s.includes('power') || s.includes('rectifier') || s.includes('pcb')) {
          bottomPeripherals.push(src);
        } else if (s.includes('servo') || s.includes('buzzer') || s.includes('relay') || s.includes('pump') || s.includes('motor') || s.includes('solenoid') || s.includes('led')) {
          rightPeripherals.push(src);
        } else {
          leftPeripherals.push(src); // Sensors, GPS, Comms, Telemetry
        }
      }
    });

    // Determine Multi-Column Layout Specs
    const leftCols = leftPeripherals.length > 4 ? 2 : 1;
    const rightCols = rightPeripherals.length > 4 ? 2 : 1;
    const leftRows = Math.ceil(leftPeripherals.length / leftCols);
    const rightRows = Math.ceil(rightPeripherals.length / rightCols);

    const maxSideRows = Math.max(leftRows, rightRows, 2);
    const topCount = Math.max(topPeripherals.length, 1);
    const bottomCount = Math.max(bottomPeripherals.length, 1);

    // Canvas Coordinate Anchors
    const leftWidth = leftCols * 190;
    const rightWidth = rightCols * 190;
    const mcuWidth = 240;
    const centerMargin = 80;

    const mcuX = 40 + leftWidth + centerMargin;
    const mcuY = 160 + (topPeripherals.length > 0 ? 30 : 0);
    const mcuHeight = Math.max(260, 48 + maxSideRows * 38);

    const totalCanvasWidth = mcuX + mcuWidth + centerMargin + rightWidth + 40;
    const totalCanvasHeight = mcuY + mcuHeight + (bottomPeripherals.length > 0 ? 180 : 80);

    // 1. Central MCU Node
    const mcuPins = [];
    connections.forEach(c => {
      const pName = c.target_pin || 'GPIO';
      if (!mcuPins.some(p => p.name === pName)) {
        let col = '#06b6d4';
        if (pName.includes('5V') || pName.includes('3.3V') || pName.includes('VCC')) col = '#ef4444';
        else if (pName.includes('GND')) col = '#64748b';
        else if (pName.includes('SDA') || pName.includes('SCL')) col = '#38bdf8';
        else if (pName.includes('13') || pName.includes('PWM')) col = '#eab308';
        mcuPins.push({ name: pName, color: col });
      }
    });

    if (mcuPins.length < 8) {
      mcuPins.push(
        { name: '3.3V', color: '#f97316' },
        { name: '5V (VIN)', color: '#ef4444' },
        { name: 'GND', color: '#64748b' },
        { name: 'GPIO 21 (SDA)', color: '#38bdf8' },
        { name: 'GPIO 22 (SCL)', color: '#38bdf8' },
        { name: 'GPIO 5', color: '#a855f7' },
        { name: 'GPIO 18', color: '#06b6d4' },
        { name: 'GPIO 13 (PWM)', color: '#eab308' },
        { name: 'GPIO 19', color: '#10b981' },
        { name: 'GPIO 26', color: '#10b981' }
      );
    }

    nodes.push({
      id: 'mcu',
      name: mcuName,
      model: isEsp32 ? 'Dual-Core Xtensa LX6 • 240MHz' : 'ATmega328P • 16MHz',
      type: 'mcu',
      zone: 'center',
      x: mcuX,
      y: mcuY,
      w: mcuWidth,
      h: mcuHeight,
      accent: '#1b1c1a',
      headerBg: '#282926',
      pins: mcuPins
    });

    // 2. Top Zone: Displays & User Interface (Horizontally Centered above MCU)
    topPeripherals.forEach((pName, idx) => {
      const pPins = connections.filter(c => c.source === pName).map(c => ({
        name: c.pin,
        color: c.wire_color || '#0e7490'
      }));
      const finalPins = pPins.length > 0 ? pPins : [
        { name: 'VCC', color: '#c53030' }, { name: 'GND', color: '#4a5568' }, { name: 'SCL', color: '#1d4ed8' }, { name: 'SDA', color: '#0e7490' }
      ];

      const w = Math.max(160, 40 + finalPins.length * 25);
      const startX = mcuX + (mcuWidth - (topPeripherals.length * (w + 20))) / 2;

      nodes.push({
        id: `top_${idx}`,
        name: pName,
        model: 'I2C Display / UI',
        type: 'display',
        zone: 'top',
        x: Math.max(40, startX + idx * (w + 20)),
        y: 40,
        w: w,
        h: 85,
        accent: '#d6d6d0',
        headerBg: '#f1f2e9',
        pins: finalPins
      });
    });

    // 3. Left Zone: Input Sensors & Telemetry (Grid Placement)
    leftPeripherals.forEach((pName, idx) => {
      const col = idx % leftCols;
      const row = Math.floor(idx / leftCols);

      const pPins = connections.filter(c => c.source === pName).map(c => ({
        name: c.pin,
        color: c.wire_color || '#0e7490'
      }));
      const finalPins = pPins.length > 0 ? pPins : [
        { name: 'VCC', color: '#c53030' }, { name: 'GND', color: '#4a5568' }, { name: 'SIG', color: '#0e7490' }
      ];

      nodes.push({
        id: `left_${idx}`,
        name: pName,
        model: 'Input / Telemetry Sensor',
        type: 'sensor',
        zone: 'left',
        x: 40 + col * 180,
        y: mcuY + row * 125,
        w: 165,
        h: Math.max(80, 40 + finalPins.length * 18),
        accent: '#d6d6d0',
        headerBg: '#f3f3f0',
        pins: finalPins
      });
    });

    // 4. Right Zone: Actuators, Motors, Relays, Outputs (Grid Placement)
    rightPeripherals.forEach((pName, idx) => {
      const col = idx % rightCols;
      const row = Math.floor(idx / rightCols);

      const pPins = connections.filter(c => c.source === pName).map(c => ({
        name: c.pin,
        color: c.wire_color || '#a16207'
      }));
      const finalPins = pPins.length > 0 ? pPins : [
        { name: 'VCC', color: '#c53030' }, { name: 'GND', color: '#4a5568' }, { name: 'PWM', color: '#a16207' }
      ];

      nodes.push({
        id: `right_${idx}`,
        name: pName,
        model: 'Output / Actuator Device',
        type: 'actuator',
        zone: 'right',
        x: mcuX + mcuWidth + centerMargin + col * 180,
        y: mcuY + row * 125,
        w: 165,
        h: Math.max(80, 40 + finalPins.length * 18),
        accent: '#d6d6d0',
        headerBg: '#f5f4ee',
        pins: finalPins
      });
    });

    // 5. Bottom Zone: Power Supplies, Batteries, Regulators (Horizontally Centered below MCU)
    bottomPeripherals.forEach((pName, idx) => {
      const pPins = connections.filter(c => c.source === pName).map(c => ({
        name: c.pin,
        color: c.wire_color || '#15803d'
      }));
      const finalPins = pPins.length > 0 ? pPins : [
        { name: 'VCC (+)', color: '#c53030' }, { name: 'GND (-)', color: '#4a5568' }
      ];

      const w = Math.max(160, 40 + finalPins.length * 25);
      const startX = mcuX + (mcuWidth - (bottomPeripherals.length * (w + 20))) / 2;

      nodes.push({
        id: `bottom_${idx}`,
        name: pName,
        model: 'Power / Support Module',
        type: 'power',
        zone: 'bottom',
        x: Math.max(40, startX + idx * (w + 20)),
        y: mcuY + mcuHeight + 60,
        w: w,
        h: 85,
        accent: '#d6d6d0',
        headerBg: '#edf7f2',
        pins: finalPins
      });
    });

    return {
      nodes,
      bounds: {
        minX: 0,
        minY: 0,
        width: Math.max(1100, totalCanvasWidth),
        height: Math.max(600, totalCanvasHeight)
      }
    };
  },

  getWireColor(pin, targetPin, index) {
    const p = ((pin || '') + ' ' + (targetPin || '')).toLowerCase();
    if (p.includes('5v') || p.includes('vcc')) return '#c53030';
    if (p.includes('3.3v') || p.includes('3v3')) return '#c05621';
    if (p.includes('gnd') || p.includes('ground')) return '#4a5568';
    if (p.includes('sda')) return '#0e7490';
    if (p.includes('scl')) return '#1d4ed8';
    if (p.includes('trig')) return '#6d28d9';
    if (p.includes('echo')) return '#0e7490';
    if (p.includes('pwm') || p.includes('servo')) return '#a16207';
    if (p.includes('relay') || p.includes('buzzer') || p.includes('sig')) return '#15803d';

    const fallbackColors = ['#0e7490', '#6d28d9', '#15803d', '#a16207', '#1d4ed8'];
    return fallbackColors[index % fallbackColors.length];
  },

  synthesizeConnections(mcuName, components) {
    const conns = [];
    (components || []).forEach((c, idx) => {
      const name = (c.component || c.name || '').toLowerCase();
      if (name.includes('ultrasonic') || name.includes('hc-sr04')) {
        conns.push({ source: 'HC-SR04 Ultrasonic', pin: 'VCC', target: mcuName, target_pin: '5V', wire_color: '#ef4444', description: '5V Operating Power' });
        conns.push({ source: 'HC-SR04 Ultrasonic', pin: 'GND', target: mcuName, target_pin: 'GND', wire_color: '#475569', description: 'Common Ground' });
        conns.push({ source: 'HC-SR04 Ultrasonic', pin: 'TRIG', target: mcuName, target_pin: 'GPIO 5', wire_color: '#a855f7', description: 'Trigger Pulse' });
        conns.push({ source: 'HC-SR04 Ultrasonic', pin: 'ECHO', target: mcuName, target_pin: 'GPIO 18', wire_color: '#06b6d4', description: 'Echo Return Signal' });
      } else if (name.includes('oled') || name.includes('ssd1306')) {
        conns.push({ source: '0.96 inch I2C OLED', pin: 'VCC', target: mcuName, target_pin: '3.3V', wire_color: '#ef4444', description: '3.3V Logic Supply' });
        conns.push({ source: '0.96 inch I2C OLED', pin: 'GND', target: mcuName, target_pin: 'GND', wire_color: '#475569', description: 'Common Ground' });
        conns.push({ source: '0.96 inch I2C OLED', pin: 'SDA', target: mcuName, target_pin: 'GPIO 21', wire_color: '#06b6d4', description: 'I2C Serial Data' });
        conns.push({ source: '0.96 inch I2C OLED', pin: 'SCL', target: mcuName, target_pin: 'GPIO 22', wire_color: '#3b82f6', description: 'I2C Serial Clock' });
      } else if (name.includes('servo') || name.includes('sg90')) {
        conns.push({ source: 'SG90 Micro Servo', pin: 'VCC (+)', target: mcuName, target_pin: '5V / External', wire_color: '#ef4444', description: '5V Power Rail' });
        conns.push({ source: 'SG90 Micro Servo', pin: 'GND (-)', target: mcuName, target_pin: 'GND', wire_color: '#475569', description: 'Common Ground' });
        conns.push({ source: 'SG90 Micro Servo', pin: 'PWM Signal', target: mcuName, target_pin: 'GPIO 13', wire_color: '#eab308', description: 'PWM 50Hz Control' });
      } else if (name.includes('buzzer')) {
        conns.push({ source: '5V Active Buzzer', pin: 'VCC / SIG (+)', target: mcuName, target_pin: 'GPIO 19', wire_color: '#10b981', description: 'Digital Audio Trigger' });
        conns.push({ source: '5V Active Buzzer', pin: 'GND (-)', target: mcuName, target_pin: 'GND', wire_color: '#475569', description: 'Common Ground' });
      } else {
        const cTitle = c.component || c.name || 'Component';
        conns.push({ source: cTitle, pin: 'VCC', target: mcuName, target_pin: '3.3V / 5V', wire_color: '#ef4444', description: 'Power Supply' });
        conns.push({ source: cTitle, pin: 'GND', target: mcuName, target_pin: 'GND', wire_color: '#475569', description: 'Common Ground' });
        conns.push({ source: cTitle, pin: 'SIG', target: mcuName, target_pin: `GPIO ${14 + (idx % 6)}`, wire_color: '#a855f7', description: 'Control / Data Line' });
      }
    });
    return conns;
  },

  // ── Pan, Zoom & Fit-to-Circuit Engine ───────────────────────────────────────
  initPanZoom(svg) {
    this.currentScale = 1;
    this.panX = 0;
    this.panY = 0;

    const self = this;

    svg.onpointerdown = function(e) {
      self.isDragging = true;
      self.dragStartX = e.clientX - self.panX;
      self.dragStartY = e.clientY - self.panY;
      svg.setPointerCapture(e.pointerId);
      svg.style.cursor = 'grabbing';
    };

    svg.onpointermove = function(e) {
      if (!self.isDragging) return;
      self.panX = e.clientX - self.dragStartX;
      self.panY = e.clientY - self.dragStartY;
      self.applyTransform();
    };

    svg.onpointerup = function(e) {
      self.isDragging = false;
      try { svg.releasePointerCapture(e.pointerId); } catch(err) {}
      svg.style.cursor = 'grab';
    };

    svg.onpointercancel = function() {
      self.isDragging = false;
      svg.style.cursor = 'grab';
    };

    svg.onwheel = function(e) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.12 : 0.12;
      self.zoom(delta);
    };
  },

  zoom(delta) {
    this.currentScale = Math.min(2.5, Math.max(0.4, this.currentScale + delta));
    this.applyTransform();
    const zoomText = document.getElementById('circuitZoomLevel');
    if (zoomText) zoomText.textContent = `${Math.round(this.currentScale * 100)}%`;
  },

  resetView() {
    this.currentScale = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
    const zoomText = document.getElementById('circuitZoomLevel');
    if (zoomText) zoomText.textContent = '100%';
  },

  fitToCircuit() {
    this.currentScale = 0.95;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
    const zoomText = document.getElementById('circuitZoomLevel');
    if (zoomText) zoomText.textContent = 'Fit';
  },

  applyTransform() {
    const rootG = document.getElementById('schematicRootGroup');
    if (rootG) {
      rootG.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.currentScale})`);
    }
  },

  toggleFullscreen() {
    const wrapper = document.querySelector('.circuit-canvas-wrapper');
    if (wrapper) {
      if (!document.fullscreenElement) {
        wrapper.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  },

  downloadSVG() {
    const svg = document.getElementById('circuitSvg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'circuit_schematic.svg';
    a.click();
  },

  downloadPNG() {
    const svg = document.getElementById('circuitSvg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 1400;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.fillStyle = '#fafaf8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'circuit_schematic.png';
      a.click();
    };
    img.src = url;
  }
};

window.CircuitVisualizer = CircuitVisualizer;
window.CircuitViz = CircuitVisualizer;

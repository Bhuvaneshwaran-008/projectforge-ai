
// ProjectForge AI - Interactive Circuit SVG Visualizer

const CircuitViz = {
  render(containerId, circuitData) {
    const container = document.getElementById(containerId);
    if (!container || !circuitData) return;

    const nodes = circuitData.visual_nodes || [];
    const connections = circuitData.connections || [];
    const W = 700, H = 400;

    if (nodes.length === 0) {
      container.innerHTML = '<div style="text-align:center;padding:60px;color:#475569">No circuit data available</div>';
      return;
    }

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "circuit-svg");
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    // Defs
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
    marker.setAttribute("id", "arrowhead");
    marker.setAttribute("markerWidth", "8"); marker.setAttribute("markerHeight", "6");
    marker.setAttribute("refX", "8"); marker.setAttribute("refY", "3");
    marker.setAttribute("orient", "auto");
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    arrow.setAttribute("points", "0 0, 8 3, 0 6");
    arrow.setAttribute("fill", "#64748b");
    marker.appendChild(arrow); defs.appendChild(marker); svg.appendChild(defs);

    // Background grid
    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bg.setAttribute("width", W); bg.setAttribute("height", H);
    bg.setAttribute("fill", "#070a14"); svg.appendChild(bg);

    // Draw connections as curved paths
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });

    connections.forEach((conn, i) => {
      const srcNode = nodes.find(n =>
        n.name.toLowerCase().includes(conn.source.toLowerCase().split(' ')[0]) ||
        conn.source.toLowerCase().includes(n.name.toLowerCase().split(' ')[0])
      );
      const tgtNode = nodes.find(n => n.type === 'mcu') || nodes[0];
      if (!srcNode || !tgtNode) return;

      const x1 = srcNode.x + 90, y1 = srcNode.y + 30 + (i % 3) * 12;
      const x2 = tgtNode.x, y2 = tgtNode.y + 30 + (i % 6) * 18;
      const cx = (x1 + x2) / 2;

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", `M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}`);
      path.setAttribute("stroke", conn.color || '#6366f1');
      path.setAttribute("stroke-width", "1.5");
      path.setAttribute("fill", "none");
      path.setAttribute("opacity", "0.6");
      path.setAttribute("marker-end", "url(#arrowhead)");
      svg.appendChild(path);
    });

    // Draw nodes
    nodes.forEach(node => {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "circuit-node");
      g.setAttribute("transform", `translate(${node.x}, ${node.y})`);

      const nodeW = node.type === 'mcu' ? 140 : 100;
      const nodeH = 14 + (node.pins || []).length * 14;

      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("width", nodeW); rect.setAttribute("height", nodeH);
      rect.setAttribute("rx", "8");
      const colors = {
        mcu: { fill: 'rgba(99,102,241,0.2)', stroke: '#6366f1' },
        sensor: { fill: 'rgba(6,182,212,0.15)', stroke: '#06b6d4' },
        actuator: { fill: 'rgba(249,115,22,0.15)', stroke: '#f97316' },
        display: { fill: 'rgba(139,92,246,0.15)', stroke: '#8b5cf6' },
        output: { fill: 'rgba(239,68,68,0.15)', stroke: '#ef4444' },
        power: { fill: 'rgba(16,185,129,0.15)', stroke: '#10b981' }
      };
      const c = colors[node.type] || colors.sensor;
      rect.setAttribute("fill", c.fill); rect.setAttribute("stroke", c.stroke);
      rect.setAttribute("stroke-width", "1.5"); g.appendChild(rect);

      // Node name
      const nameEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
      nameEl.setAttribute("x", nodeW / 2); nameEl.setAttribute("y", "12");
      nameEl.setAttribute("text-anchor", "middle");
      nameEl.setAttribute("font-size", "9"); nameEl.setAttribute("font-weight", "bold");
      nameEl.setAttribute("fill", "#f8fafc");
      nameEl.setAttribute("font-family", "Segoe UI, sans-serif");
      const shortName = node.name.length > 18 ? node.name.substring(0, 16) + '…' : node.name;
      nameEl.textContent = shortName; g.appendChild(nameEl);

      // Pin labels
      (node.pins || []).forEach((pin, pi) => {
        const pinEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
        pinEl.setAttribute("x", "6"); pinEl.setAttribute("y", 24 + pi * 14);
        pinEl.setAttribute("font-size", "7.5"); pinEl.setAttribute("fill", "#94a3b8");
        pinEl.setAttribute("font-family", "Consolas, monospace");
        pinEl.textContent = pin.length > 18 ? pin.substring(0, 16) + '…' : pin;
        g.appendChild(pinEl);

        // Pin dot on right edge
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("cx", nodeW); dot.setAttribute("cy", 20 + pi * 14);
        dot.setAttribute("r", "2.5"); dot.setAttribute("fill", c.stroke);
        g.appendChild(dot);
      });

      svg.appendChild(g);
    });

    container.innerHTML = '';
    container.appendChild(svg);
  }
};

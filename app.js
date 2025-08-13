/* eslint-disable */
(function() {
  'use strict';

  // Canvas setup
  const canvas = document.getElementById('simCanvas');
  const ctx = canvas.getContext('2d');
  const DPR = Math.max(1, Math.min(3, window.devicePixelRatio || 1));

  // UI elements
  const speedRange = document.getElementById('speedRange');
  const speedLabel = document.getElementById('speedLabel');
  const btnPause = document.getElementById('btnPause');
  const btnPlay = document.getElementById('btnPlay');
  const btnResetTime = document.getElementById('btnResetTime');
  const chkShowOrbits = document.getElementById('chkShowOrbits');
  const chkShowLabels = document.getElementById('chkShowLabels');
  const chkTrails = document.getElementById('chkTrails');
  const btnResetView = document.getElementById('btnResetView');
  const btnCenterSun = document.getElementById('btnCenterSun');
  const gammaRange = document.getElementById('gammaRange');
  const gammaLabel = document.getElementById('gammaLabel');
  const sizeBoost = document.getElementById('sizeBoost');
  const sizeBoostLabel = document.getElementById('sizeBoostLabel');
  const infoContent = document.getElementById('infoContent');

  const distScaleRadios = Array.from(document.querySelectorAll('input[name="distScale"]'));
  const sizeScaleRadios = Array.from(document.querySelectorAll('input[name="sizeScale"]'));
  const compressedControls = document.getElementById('compressedControls');
  const sizeControls = document.getElementById('sizeControls');

  // World config
  const config = {
    // camera in AU units for position, and pixels per AU for scale when in true distance mode
    camera: { x: 0, y: 0, scalePxPerUnit: 48, mode: 'compressed' }, // mode: 'compressed' | 'true'
    gamma: parseFloat(gammaRange.value), // distance compression exponent
    showOrbits: chkShowOrbits.checked,
    showLabels: chkShowLabels.checked,
    showTrails: chkTrails.checked,
    sizeMode: 'exaggerated',
    sizeBoost: parseFloat(sizeBoost.value),
    running: true,
    timeExponent: parseInt(speedRange.value, 10),
    // limits
    minScalePxPerUnit: 10,
    maxScalePxPerUnit: 800,
  };

  // Time control: map exponent to days per second
  function daysPerSecondFromExponent(exp) {
    const table = {
      '-5': -3650,  // geri sarım
      '-4': -365,   // -1 yıl/s
      '-3': -30,
      '-2': -7,
      '-1': -1,
      '0': 0,       // duraklat
      '1': 1,
      '2': 7,
      '3': 30,
      '4': 365,     // 1 yıl/s
      '5': 2000,
      '6': 10000,
    };
    return table[String(exp)] ?? 7;
  }

  function updateSpeedLabel() {
    const dps = daysPerSecondFromExponent(config.timeExponent);
    let txt = '';
    const abs = Math.abs(dps);
    const sign = dps < 0 ? '-' : '';
    if (abs === 0) txt = 'Duraklatıldı';
    else if (abs >= 365) txt = `${sign}${(abs/365).toFixed(1)} yıl/sn`;
    else if (abs >= 30) txt = `${sign}${(abs/30).toFixed(1)} ay/sn`;
    else txt = `${sign}${abs.toFixed(0)} gün/sn`;
    speedLabel.textContent = txt;
  }

  function updateGammaLabel() {
    gammaLabel.textContent = `γ = ${config.gamma.toFixed(2)}`;
  }

  function updateSizeBoostLabel() {
    sizeBoostLabel.textContent = `${config.sizeBoost.toFixed(0)}x`;
  }

  // Resize handler
  function resizeCanvas() {
    const { innerWidth: w, innerHeight: h } = window;
    canvas.width = Math.floor(w * DPR);
    canvas.height = Math.floor(h * DPR);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(DPR, DPR);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Camera interaction (pan/zoom)
  const camera = config.camera;
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let cameraStart = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', (e) => {
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY };
    cameraStart = { x: camera.x, y: camera.y };
  });
  window.addEventListener('mouseup', () => { isPanning = false; });
  window.addEventListener('mousemove', (e) => {
    if (!isPanning) return;
    const dx = (e.clientX - panStart.x) / currentDistanceScaleAtCamera();
    const dy = (e.clientY - panStart.y) / currentDistanceScaleAtCamera();
    camera.x = cameraStart.x - dx;
    camera.y = cameraStart.y - dy;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const { clientX, clientY, deltaY } = e;
    const zoomAmount = Math.pow(1.2, -deltaY / 100);

    if (camera.mode === 'true') {
      const oldScale = camera.scalePxPerUnit;
      const newScale = clamp(oldScale * zoomAmount, config.minScalePxPerUnit, config.maxScalePxPerUnit);
      zoomAroundPoint(clientX, clientY, oldScale, newScale);
    } else {
      // compressed mode: emulate zoom by virtually moving camera closer/farther (scale is embedded in projection)
      // We'll adjust a virtual screen scale factor by tweaking an overall pixels-per-AU baseline
      const oldScale = camera.scalePxPerUnit;
      const newScale = clamp(oldScale * zoomAmount, 10, 200);
      zoomAroundPoint(clientX, clientY, oldScale, newScale);
    }
  }, { passive: false });

  function zoomAroundPoint(clientX, clientY, oldScale, newScale) {
    const worldBefore = screenToWorld(clientX, clientY);
    camera.scalePxPerUnit = newScale;
    const worldAfter = screenToWorld(clientX, clientY);
    camera.x += (worldBefore.x - worldAfter.x);
    camera.y += (worldBefore.y - worldAfter.y);
  }

  function currentDistanceScaleAtCamera() {
    return camera.scalePxPerUnit;
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left - rect.width / 2;
    const sy = clientY - rect.top - rect.height / 2;
    const scale = currentDistanceScaleAtCamera();
    return { x: sx / scale + camera.x, y: sy / scale + camera.y };
  }

  function worldToScreen(x, y) {
    const scale = currentDistanceScaleAtCamera();
    const { innerWidth: w, innerHeight: h } = window;
    return { x: (x - camera.x) * scale + w / 2, y: (y - camera.y) * scale + h / 2 };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Build object maps
  const objects = SOLAR_OBJECTS.map(o => ({ ...o }));
  const idToObject = new Map(objects.map(o => [o.id, o]));
  const childrenByParent = new Map();
  for (const o of objects) {
    const parentId = o.orbit?.parentId;
    if (!parentId) continue;
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
    childrenByParent.get(parentId).push(o);
  }

  // Seed initial phases so all not aligned
  for (const o of objects) {
    if (o.orbit?.periodDays && isFinite(o.orbit.periodDays)) {
      o.orbit.phase0 = Math.random() * Math.PI * 2;
    }
  }

  // Belts particles
  const belts = BELTS;
  const beltParticles = { asteroid: [], kuiper: [] };
  const rng = mulberry32(123456);
  function initBelt(name, conf) {
    const arr = beltParticles[name];
    const { innerAu, outerAu, count } = conf;
    for (let i = 0; i < count; i++) {
      const r = innerAu + (outerAu - innerAu) * Math.pow(rng(), 1.1);
      const theta = rng() * Math.PI * 2;
      const jitter = (rng() - 0.5) * 0.02; // slight eccentricity
      arr.push({ aAu: r, angle: theta, jitter });
    }
  }
  initBelt('asteroid', belts.asteroid);
  initBelt('kuiper', belts.kuiper);

  // Stars background
  const stars = [];
  for (let i = 0; i < 600; i++) {
    stars.push({ x: rng(), y: rng(), size: Math.pow(rng(), 3) * 1.8 + 0.2, a: 0.6 + rng() * 0.4 });
  }

  // Trails (positions history) for selected bodies
  const trails = new Map();
  function pushTrail(id, pos) {
    if (!config.showTrails) return;
    if (!trails.has(id)) trails.set(id, []);
    const arr = trails.get(id);
    arr.push({ x: pos.x, y: pos.y });
    if (arr.length > 500) arr.shift();
  }

  // Simulation time
  let simTimeDays = 0; // days since epoch (page load epoch)
  let lastFrameTime = performance.now();

  // Selection state
  let selectedId = null;

  // UI listeners
  speedRange.addEventListener('input', () => {
    config.timeExponent = parseInt(speedRange.value, 10);
    updateSpeedLabel();
  });
  btnPause.addEventListener('click', () => { config.running = false; });
  btnPlay.addEventListener('click', () => { config.running = true; });
  btnResetTime.addEventListener('click', () => { simTimeDays = 0; trails.clear(); });
  chkShowOrbits.addEventListener('change', () => { config.showOrbits = chkShowOrbits.checked; });
  chkShowLabels.addEventListener('change', () => { config.showLabels = chkShowLabels.checked; });
  chkTrails.addEventListener('change', () => { config.showTrails = chkTrails.checked; if (!config.showTrails) trails.clear(); });
  btnResetView.addEventListener('click', () => { resetView(); });
  btnCenterSun.addEventListener('click', () => { focusObject('sun'); });

  distScaleRadios.forEach(r => r.addEventListener('change', () => {
    const val = distScaleRadios.find(r => r.checked)?.value || 'compressed';
    camera.mode = val;
    compressedControls.style.display = val === 'compressed' ? 'flex' : 'none';
  }));
  sizeScaleRadios.forEach(r => r.addEventListener('change', () => {
    const val = sizeScaleRadios.find(r => r.checked)?.value || 'exaggerated';
    config.sizeMode = val;
    sizeControls.style.display = val === 'exaggerated' ? 'flex' : 'none';
  }));
  gammaRange.addEventListener('input', () => { config.gamma = parseFloat(gammaRange.value); updateGammaLabel(); });
  sizeBoost.addEventListener('input', () => { config.sizeBoost = parseFloat(sizeBoost.value); updateSizeBoostLabel(); });

  updateSpeedLabel();
  updateGammaLabel();
  updateSizeBoostLabel();
  compressedControls.style.display = 'flex';
  sizeControls.style.display = 'flex';

  // Click / select
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const hit = hitTest(sx, sy);
    if (hit) {
      selectedId = hit.id;
      showInfo(hit.id);
      focusObject(hit.id);
    }
  });

  function hitTest(sx, sy) {
    // Iterate in reverse draw order (outermost to innermost roughly same) -> instead compute by size
    let best = null;
    let bestDist = Infinity;
    for (const o of objects) {
      const node = layout.get(o.id);
      if (!node) continue;
      const rPx = Math.max(node.renderRadiusPx, 4);
      const dx = sx - node.screenX;
      const dy = sy - node.screenY;
      const d = Math.hypot(dx, dy);
      if (d <= rPx + 2 && d < bestDist) { best = o; bestDist = d; }
    }
    return best;
  }

  function formatNumber(n) {
    return n.toLocaleString('tr-TR');
  }

  function showInfo(id) {
    const o = idToObject.get(id);
    if (!o) return;
    const parent = o.orbit?.parentId ? idToObject.get(o.orbit.parentId) : null;
    const typeMap = { star: 'Yıldız', planet: 'Gezegen', moon: 'Uydu', dwarf: 'Cüce gezegen', comet: 'Kuyruklu yıldız' };
    const layoutNode = layout.get(id);

    const orbitStr = (() => {
      if (!o.orbit) return '-';
      if (o.orbit.aAu) return `${o.orbit.aAu.toFixed(3)} AU`;
      if (o.orbit.aKm) return `${formatNumber(Math.round(o.orbit.aKm))} km (${(o.orbit.aKm / AU_KM).toFixed(6)} AU)`;
      return '-';
    })();

    const distToSunAu = (() => {
      const pos = layoutNode ? { x: layoutNode.worldX, y: layoutNode.worldY } : { x: 0, y: 0 };
      const d = Math.hypot(pos.x, pos.y);
      return d;
    })();

    infoContent.innerHTML = `
      <div class="title">${o.name}</div>
      <div class="subtitle">
        <span class="badge">${typeMap[o.type] || o.type}</span>
        ${parent ? ` • <span class="badge">${parent.name}\'e bağlı</span>` : ''}
      </div>
      <div class="grid">
        <div class="key">Yarıçap</div><div class="val">${formatNumber(Math.round(o.radiusKm))} km</div>
        <div class="key">Yörünge yarıçapı</div><div class="val">${orbitStr}</div>
        <div class="key">Yörünge periyodu</div><div class="val">${o.orbit?.periodDays ? o.orbit.periodDays.toLocaleString('tr-TR') + ' gün' : '-'}</div>
        <div class="key">Güneş\'e uzaklık (anlık)</div><div class="val">${distToSunAu.toFixed(3)} AU</div>
      </div>
      <p style="margin-top:8px; opacity:0.9;">${o.info || ''}</p>
      <div class="row" style="margin-top:8px;">
        <button id="btnFocusSel" class="primary">Odağı ${o.name}\'a al</button>
        ${o.orbit?.parentId ? '<button id="btnFocusParent">Ebeveyn: ' + (parent?.name || '') + '</button>' : ''}
      </div>
    `;

    document.getElementById('btnFocusSel')?.addEventListener('click', () => focusObject(o.id));
    document.getElementById('btnFocusParent')?.addEventListener('click', () => { if (parent) focusObject(parent.id); });
  }

  function focusObject(id) {
    const node = layout.get(id);
    if (!node) return;
    camera.x = node.worldX;
    camera.y = node.worldY;
  }

  function resetView() {
    camera.x = 0; camera.y = 0; camera.scalePxPerUnit = 48;
  }

  // Physics helpers
  function meanAnomaly(timeDays, periodDays, phase0) {
    if (!periodDays || !isFinite(periodDays) || periodDays === 0) return 0;
    const n = (Math.PI * 2) / periodDays;
    return (n * timeDays + (phase0 || 0)) % (Math.PI * 2);
  }

  function solveKepler(M, e) {
    if (!e || e === 0) return M;
    let E = M;
    for (let i = 0; i < 5; i++) {
      const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-6) break;
    }
    return E;
  }

  function trueAnomalyFromEccentric(E, e) {
    if (!e || e === 0) return E;
    const cosE = Math.cos(E);
    const sinE = Math.sin(E);
    const fac = Math.sqrt((1 + e) / (1 - e));
    const tanV2 = fac * Math.tan(E / 2);
    const v = 2 * Math.atan(tanV2);
    return v;
  }

  // Layout cache per frame
  const layout = new Map(); // id -> { worldX, worldY, screenX, screenY, renderRadiusPx }

  // Render loop
  function loop(now) {
    const dtMs = now - lastFrameTime;
    lastFrameTime = now;

    // Advance time
    const dps = daysPerSecondFromExponent(config.timeExponent);
    if (config.running && dps !== 0) {
      simTimeDays += dps * (dtMs / 1000);
    }

    draw();
    requestAnimationFrame(loop);
  }

  function draw() {
    const { innerWidth: w, innerHeight: h } = window;

    // Clear to transparent, background already set via CSS; but add star field parallax
    ctx.clearRect(0, 0, w, h);
    drawStars(w, h);

    layout.clear();

    // First compute positions for all objects (so orbits of moons can reference parent positions)
    for (const o of objects) {
      const pos = computeWorldPosition(o);
      const screen = worldToScreen(pos.x, pos.y);
      const renderRadiusPx = computeRenderRadiusPx(o);
      layout.set(o.id, { worldX: pos.x, worldY: pos.y, screenX: screen.x, screenY: screen.y, renderRadiusPx });
    }

    // Draw orbits using computed positions
    if (config.showOrbits) {
      drawOrbits();
    }

    // Draw belts background
    drawBelts();

    // Draw bodies sorted by heliocentric distance so outer are drawn beneath inner for clarity
    const sorted = [...objects].sort((a, b) => {
      const na = layout.get(a.id); const nb = layout.get(b.id);
      const da = Math.hypot(na.worldX, na.worldY);
      const db = Math.hypot(nb.worldX, nb.worldY);
      return db - da;
    });

    for (const o of sorted) {
      drawBody(o);
      pushTrail(o.id, { x: layout.get(o.id).worldX, y: layout.get(o.id).worldY });
    }

    if (config.showLabels) drawLabels();
  }

  function drawStars(w, h) {
    ctx.save();
    for (const s of stars) {
      const x = s.x * w;
      const y = s.y * h;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${s.a})`;
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBelts() {
    drawBelt(beltParticles.asteroid, '#9aa3b5', 0.5);
    drawBelt(beltParticles.kuiper, '#8bbbe6', 0.25);
  }

  function drawBelt(particles, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (const p of particles) {
      const a = p.aAu;
      const gamma = config.gamma;
      const rDisp = distanceToDisplayRadius(a);
      const worldX = rDisp * Math.cos(p.angle + simTimeDays / 3650 + p.jitter);
      const worldY = rDisp * Math.sin(p.angle + simTimeDays / 3650 + p.jitter);
      const s = worldToScreen(worldX, worldY);
      ctx.fillRect(s.x, s.y, 1.2, 1.2);
    }
    ctx.restore();
  }

  function drawOrbits() {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';

    // Draw heliocentric orbits for planets/dwarfs/comets
    for (const o of objects) {
      const orb = o.orbit;
      if (!orb || orb.parentId !== 'sun') continue;
      const a = orb.aAu || (orb.aKm ? (orb.aKm / AU_KM) : 0);
      const e = orb.e || 0;
      const phi = (orb.omegaDeg || 0) * Math.PI / 180;
      drawOrbitEllipse(0, 0, a, e, phi);
    }

    // Planetocentric orbits for moons
    for (const o of objects) {
      const orb = o.orbit;
      if (!orb || !orb.parentId || orb.parentId === 'sun') continue;
      const parentNode = layout.get(orb.parentId) || { worldX: 0, worldY: 0 };
      const aAu = orb.aAu || (orb.aKm ? (orb.aKm / AU_KM) : 0);
      const e = orb.e || 0;
      const phi = (orb.omegaDeg || 0) * Math.PI / 180;
      drawOrbitEllipse(parentNode.worldX, parentNode.worldY, aAu, e, phi);
    }

    ctx.restore();
  }

  function drawOrbitEllipse(cxAu, cyAu, aAu, e, phi) {
    if (!aAu) return;
    const points = 256;
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const M = (i / points) * Math.PI * 2;
      const E = solveKepler(M, e);
      const v = trueAnomalyFromEccentric(E, e);
      const r = aAu * (1 - e * Math.cos(E));
      const x = r * Math.cos(v);
      const y = r * Math.sin(v);
      const xr = x * Math.cos(phi) - y * Math.sin(phi);
      const yr = x * Math.sin(phi) + y * Math.cos(phi);
      const disp = worldToScreen(cxAu + displayProject(xr), cyAu + displayProject(yr));
      if (i === 0) ctx.moveTo(disp.x, disp.y); else ctx.lineTo(disp.x, disp.y);
    }
    ctx.stroke();
  }

  function displayProject(valueAu) {
    if (camera.mode === 'true') return valueAu;
    const sign = Math.sign(valueAu);
    const abs = Math.abs(valueAu);
    const gamma = config.gamma;
    return sign * Math.pow(abs, gamma);
  }

  function distanceToDisplayRadius(rAu) {
    return camera.mode === 'true' ? rAu : Math.pow(rAu, config.gamma);
  }

  function computeWorldPosition(o) {
    if (!o.orbit) return { x: 0, y: 0 };

    const parentPos = o.orbit.parentId ? computeWorldPosition(idToObject.get(o.orbit.parentId)) : { x: 0, y: 0 };

    const aAu = o.orbit.aAu || (o.orbit.aKm ? (o.orbit.aKm / AU_KM) : 0);
    const e = o.orbit.e || 0;
    const phi = (o.orbit.omegaDeg || 0) * Math.PI / 180;

    const M = meanAnomaly(simTimeDays, o.orbit.periodDays, o.orbit.phase0 || 0);
    const E = solveKepler(M, e);
    const v = trueAnomalyFromEccentric(E, e);
    const r = aAu * (1 - e * Math.cos(E));

    const x = r * Math.cos(v);
    const y = r * Math.sin(v);

    const xr = x * Math.cos(phi) - y * Math.sin(phi);
    const yr = x * Math.sin(phi) + y * Math.cos(phi);

    // apply distance compression for world positions that drive screen positions
    const xp = displayProject(xr);
    const yp = displayProject(yr);

    return { x: parentPos.x + xp, y: parentPos.y + yp };
  }

  function computeRenderRadiusPx(o) {
    // Convert physical radiusKm to pixels on screen according to size mode
    const Rkm = o.radiusKm;
    const pxPerKm_at_true = camera.scalePxPerUnit / AU_KM;
    if (config.sizeMode === 'true') {
      const rPx = Math.max(0.5, Rkm * pxPerKm_at_true);
      return rPx;
    } else {
      // exaggerated mode: scale roughly with sqrt for aesthetics and multiply by boost
      const base = Math.sqrt(Rkm);
      const rPx = clamp(base * 0.12 * (config.sizeBoost / 100), 1.2, 28);
      return rPx;
    }
  }

  function drawBody(o) {
    const node = layout.get(o.id);
    if (!node) return;

    const { screenX: sx, screenY: sy, renderRadiusPx: r } = node;

    if (config.showTrails) drawTrail(o.id);

    // Soft glow for the Sun
    if (o.id === 'sun') {
      ctx.save();
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 6);
      grad.addColorStop(0, 'rgba(253, 184, 19, 0.6)');
      grad.addColorStop(1, 'rgba(253, 184, 19, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main disk with slight shading
    ctx.save();
    const main = ctx.createRadialGradient(sx - r * 0.4, sy - r * 0.6, r * 0.2, sx, sy, r);
    main.addColorStop(0, lighten(o.color, 0.25));
    main.addColorStop(0.6, o.color);
    main.addColorStop(1, darken(o.color, 0.25));
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // Selection ring
    if (selectedId === o.id) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(sx, sy, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Simple Saturn ring
    if (o.id === 'saturn') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(0.25);
      ctx.strokeStyle = 'rgba(230,215,160,0.8)';
      for (let t = 1.6; t <= 2.2; t += 0.1) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * t, r * t * 0.5, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.45 - (t - 1.6) * 0.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawTrail(id) {
    const path = trails.get(id);
    if (!path || path.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < path.length; i++) {
      const p = worldToScreen(path[i].x, path[i].y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawLabels() {
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const o of objects) {
      const node = layout.get(o.id);
      if (!node) continue;
      const { screenX: sx, screenY: sy, renderRadiusPx: r } = node;
      const label = o.name;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(label, sx, sy + r + 6);
    }
    ctx.restore();
  }

  function lighten(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    const f = 1 + amount;
    return `rgb(${clamp(Math.round(r * f), 0, 255)}, ${clamp(Math.round(g * f), 0, 255)}, ${clamp(Math.round(b * f), 0, 255)})`;
  }
  function darken(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    const f = 1 - amount;
    return `rgb(${clamp(Math.round(r * f), 0, 255)}, ${clamp(Math.round(g * f), 0, 255)}, ${clamp(Math.round(b * f), 0, 255)})`;
  }
  function hexToRgb(hex) {
    if (hex.startsWith('rgb')) {
      const m = hex.match(/rgba?\((\d+),(\d+),(\d+)/);
      if (m) return { r: +m[1], g: +m[2], b: +m[3] };
    }
    const c = hex.replace('#', '');
    const bigint = parseInt(c, 16);
    return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 };
  }

  function mulberry32(a) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
  }

  // Initialize
  resetView();
  showInfo('sun');
  requestAnimationFrame(loop);
})();
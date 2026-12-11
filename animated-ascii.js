/*
 * Animated ASCII Portrait — Multi-Photo Musical Edition
 * -----------------------------------------------------
 * Based on https://github.com/aiwithaarzoo/animated-ASCII-portrait (MIT)
 * Enhanced with a snowy intro/outro, unmuted background music sync,
 * multi-photo looping with varied durations, 10 distinct per-photo
 * animation/motion presets, and responsive phone + PC framing.
 */
(() => {
  "use strict";

  // ---------- Playlist & Settings ----------
  const PLAYLIST = (window.PORTRAIT_PLAYLIST && window.PORTRAIT_PLAYLIST.length)
    ? window.PORTRAIT_PLAYLIST
    : [
        { src: "Photos/photo1.jpg", duration: 3.5 },
        { src: "Photos/photo2.jpg", duration: 2.5 },
        { src: "Photos/photo3.jpg", duration: 5.0 }
      ];

  const ANIM_MODES = [
    "radial-pullback",
    "waterfall-rain",
    "left-sweep",
    "vortex-bloom",
    "rising-embers",
    "diagonal-shimmer",
    "curtain-split",
    "ken-burns-dissolve",
    "matrix-pulse",
    "edge-converge"
  ];

  const RAMP = "  .:-~=+*?!7%8@0";
  const BG_RAMP = " .,:;~-";
  const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$&01";
  const FONT = "'Courier New', ui-monospace, Menlo, monospace";
  const CHAR_ASPECT = 0.6;
  const CHAR_SIZE = 5.6;
  const REVEAL_SECONDS = 0.9;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.getElementById("portrait");
  const ctx = canvas.getContext("2d");

  // ---------- Snowy Overlay Canvas ----------
  const snowCanvas = document.getElementById("snow-canvas");
  const sctx = snowCanvas ? snowCanvas.getContext("2d") : null;
  let snowActive = true;
  const snowflakes = Array.from({ length: 110 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.9 + Math.random() * 2.6,
    speed: 0.015 + Math.random() * 0.035,
    swayAmp: 0.008 + Math.random() * 0.018,
    swayFreq: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.6
  }));

  function resizeSnow() {
    if (!snowCanvas || !sctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    snowCanvas.width = W * dpr;
    snowCanvas.height = H * dpr;
    snowCanvas.style.width = W + "px";
    snowCanvas.style.height = H + "px";
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastSnowTime = performance.now();
  const SNOW_CHARS = " .,:;~*+";
  function drawSnow(now) {
    if (!snowCanvas || !sctx || !snowActive) return;
    const dt = Math.min((now - lastSnowTime) / 1000, 0.05);
    lastSnowTime = now;
    const W = window.innerWidth, H = window.innerHeight;
    const t = now / 1000;
    sctx.clearRect(0, 0, W, H);

    // Subtle animated ASCII / dot-matrix field (matching the dark studio aesthetic)
    const step = W < 600 ? 18 : 16;
    const gCols = Math.ceil(W / step);
    const gRows = Math.ceil(H / step);
    sctx.font = `${Math.round(step * 0.72)}px ${FONT}`;
    sctx.textBaseline = "top";
    sctx.fillStyle = "#ffffff";
    const pxNorm = mouse.active ? (mouse.sx / Math.max(1, W) - 0.5) * 0.6 : 0;
    const pyNorm = mouse.active ? (mouse.sy / Math.max(1, H) - 0.5) * 0.6 : 0;
    for (let r = 0; r < gRows; r++) {
      for (let c = 0; c < gCols; c++) {
        const wave =
          Math.sin(c * 0.14 + t * 0.45 + pxNorm * 2) +
          Math.cos(r * 0.16 - t * 0.35 + pyNorm * 2) +
          Math.sin((c - r) * 0.08 + t * 0.25);
        const norm = (wave + 3) / 6;
        if (norm < 0.42) continue;
        const ci = clamp(Math.floor((norm - 0.42) * 1.7 * SNOW_CHARS.length), 1, SNOW_CHARS.length - 1);
        sctx.globalAlpha = clamp((norm - 0.42) * 0.18, 0.015, 0.11);
        sctx.fillText(SNOW_CHARS[ci], c * step, r * step);
      }
    }
    sctx.globalAlpha = 1;

    // Multi-motion snowy particles (cycles smoothly between snowfall, swirl, breeze, and float)
    const phaseCycle = (t * 0.12) % 4;
    const windDrift = Math.sin(t * 0.28) * 0.014 + pxNorm * 0.025;
    for (const f of snowflakes) {
      const swirl = Math.sin(t * 0.8 + f.phase + f.y * 5) * 0.008;
      const vertSpeed = phaseCycle > 2.8 ? f.speed * 0.55 : f.speed;
      f.y = (f.y + vertSpeed * dt) % 1.04;
      f.x = (f.x + (windDrift + swirl) * dt + 1) % 1;
      const sx = ((f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp + 1) % 1) * W;
      const sy = (f.y - 0.02) * H;
      const twinkle = 0.7 + 0.3 * Math.sin(t * 2.1 + f.phase * 3);
      if (f.r > 2.2) {
        const g = sctx.createRadialGradient(sx, sy, 0, sx, sy, f.r * 2.5);
        g.addColorStop(0, `rgba(240, 246, 255, ${f.alpha * twinkle})`);
        g.addColorStop(1, "rgba(240, 246, 255, 0)");
        sctx.fillStyle = g;
        sctx.beginPath();
        sctx.arc(sx, sy, f.r * 2.5, 0, Math.PI * 2);
        sctx.fill();
      } else {
        sctx.fillStyle = `rgba(242, 247, 255, ${f.alpha * twinkle})`;
        sctx.beginPath();
        sctx.arc(sx, sy, f.r, 0, Math.PI * 2);
        sctx.fill();
      }
    }
  }

  // ---------- Portrait State ----------
  let settings = window.PORTRAIT_SETTINGS || {};
  let theme = localStorage.getItem("ascii-theme") || "dark";
  let image = null;
  let cells = [];
  let grid = [];
  let eyes = [];
  let cols = 0, rows = 0, cellW = 0, cellH = 0, offsetX = 0, offsetY = 0;
  let stage = { x: 0, y: 0, w: 0, h: 0 };
  let bg = { cols: 0, rows: 0, w: 0, h: 0, skip: null };
  let mouseRadius = 180;
  let grain = null;
  let startTime = performance.now();
  let debug = false;

  // Slideshow & animation state
  let showRunning = false;
  let currentIndex = 0;
  let currentDuration = 3.5;
  let currentAnimMode = ANIM_MODES[0];
  let lastAnimIndex = -1;
  let slideTimer = null;
  const imageCache = new Map();

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 };
  const gaze = { x: 0, y: 0 };
  const ripples = [];
  const dust = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), s: 0.2 + Math.random() * 0.8, p: Math.random() * 6.28,
  }));

  // ---------- Helpers ----------
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const hash = (a, b, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const pointInPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  function pickNextAnimMode() {
    let idx;
    do {
      idx = Math.floor(Math.random() * ANIM_MODES.length);
    } while (idx === lastAnimIndex && ANIM_MODES.length > 1);
    lastAnimIndex = idx;
    return ANIM_MODES[idx];
  }

  function computeCellDelay(c, r, fd, mode, revealSpan) {
    const u = c / Math.max(1, cols - 1);
    const v = r / Math.max(1, rows - 1);
    const jitter = hash(c, r) * 0.22;
    const span = Math.max(0.45, revealSpan - 0.35);

    switch (mode) {
      case "waterfall-rain":
        return 0.08 + v * span + jitter * 0.7;
      case "left-sweep":
        return 0.08 + u * span + jitter * 0.6;
      case "vortex-bloom": {
        const ang = (Math.atan2(v - 0.5, u - 0.5) + Math.PI) / (Math.PI * 2);
        const dist = Math.hypot(u - 0.5, v - 0.5) / 0.72;
        return 0.08 + ((ang * 0.45 + dist * 0.55) % 1) * span + jitter * 0.5;
      }
      case "rising-embers":
        return 0.08 + (1 - v) * span + jitter * 0.8;
      case "diagonal-shimmer":
        return 0.08 + ((u + v) * 0.5) * span + jitter * 0.7;
      case "curtain-split":
        return 0.08 + Math.abs(u - 0.5) * 2 * span + jitter * 0.6;
      case "ken-burns-dissolve":
        return 0.05 + jitter * 1.1;
      case "matrix-pulse": {
        const band = ((c + r) % 4) / 4;
        return 0.08 + (band * 0.55 + v * 0.45) * span + jitter * 0.4;
      }
      case "edge-converge": {
        const edgeDist = Math.hypot(u - 0.5, v - 0.5) / 0.72;
        return 0.08 + (1 - clamp(edgeDist, 0, 1)) * span + jitter * 0.6;
      }
      case "radial-pullback":
      default:
        return 0.1 + clamp(fd / 3.0, 0, 1) * span + jitter * 0.8;
    }
  }

  // ---------- Layout: the portrait framed inside the window ----------
  function build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage = { x: 0, y: 0, w: W, h: H };
    resizeSnow();
    if (!image) return;

    const imgAspect = image.width / image.height;
    const isPortraitViewport = W < H;
    const charTarget = W < 600 ? 4.8 : CHAR_SIZE;
    const portraitH = isPortraitViewport
      ? Math.min(stage.h * 0.88, (stage.w * 0.94) / imgAspect)
      : stage.h * (imgAspect > 1 ? 0.96 : 1.04);

    rows = clamp(Math.round(portraitH / charTarget), 70, 200);
    cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
    cellH = portraitH / rows;
    cellW = cellH * CHAR_ASPECT;
    offsetX = stage.x + (stage.w - cols * cellW) / 2;
    offsetY = isPortraitViewport
      ? stage.y + (stage.h - rows * cellH) / 2
      : stage.y + (imgAspect > 1 ? (stage.h - rows * cellH) / 2 : stage.h * 0.03);
    mouseRadius = Math.max(95, Math.min(stage.w, stage.h) * 0.18);

    const off = document.createElement("canvas");
    off.width = cols; off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingQuality = "high";
    if (image.width > cols * 4 && image.height > rows * 4) {
      const mid = document.createElement("canvas");
      mid.width = cols * 2; mid.height = rows * 2;
      const mctx = mid.getContext("2d");
      mctx.imageSmoothingQuality = "high";
      mctx.drawImage(image, 0, 0, mid.width, mid.height);
      octx.drawImage(mid, 0, 0, cols, rows);
    } else {
      octx.drawImage(image, 0, 0, cols, rows);
    }
    const px = octx.getImageData(0, 0, cols, rows).data;
    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0, n = 0;
      for (let y = r - 2; y <= r + 2; y++) for (let x = c - 4; x <= c + 4; x++) { sum += lumAt(x, y); n++; }
      return sum / n;
    };

    const isBackdrop = (c, r) => {
      const j = (r * cols + c) * 4;
      if (px[j + 3] < 200) return true;
      const sat = Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
      return lumAt(c, r) > 0.8 && sat < 30;
    };
    const bgMask = new Uint8Array(cols * rows);
    const stack = [];
    for (let c = 0; c < cols; c++) stack.push(c, 0, c, rows - 1);
    for (let r = 0; r < rows; r++) stack.push(0, r, cols - 1, r);
    while (stack.length) {
      const r = stack.pop(), c = stack.pop();
      if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) continue;
      bgMask[r * cols + c] = 1;
      stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
    }
    const bgAt = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : bgMask[r * cols + c];

    const hand = settings.hand && settings.hand.length > 2 ? settings.hand : null;
    const fingers = (settings.fingers || []).map((line) => line.map(([x, y]) => [x * cols, y * rows]));
    const distToLine = (c, r, pts) => {
      let best = 1e9, bestU = 0, total = 0, run = 0;
      for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy, len = Math.sqrt(len2);
        const k = clamp(((c - ax) * dx + (r - ay) * dy) / len2, 0, 1);
        const d = Math.hypot((ax + dx * k - c) * CHAR_ASPECT, ay + dy * k - r);
        if (d < best) { best = d; bestU = (run + k * len) / total; }
        run += len;
      }
      return [best, bestU];
    };

    const face = settings.face || { x: 0.5, y: 0.35, w: 0.22, h: 0.28 };
    const fcx = face.x * cols, fcy = face.y * rows;
    const revealSpan = Math.min(REVEAL_SECONDS, currentDuration * 0.4);
    cells = [];
    grid = Array.from({ length: rows }, () => new Array(cols).fill(null));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || bgAt(c, r + 1)) continue;
        const R = px[i], G = px[i + 1], B = px[i + 2];
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const inHand = hand && pointInPoly(c / cols, r / rows, hand);
        const lum = clamp(base + detail * 2.0, 0, 1);

        const cell = { c, r, R, G, B, lum };
        const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
        const onBody = (settings.body || []).some((poly) => pointInPoly(c / cols, r / rows, poly));
        cell.hair = fd > 1 && lum < 0.33 && !onBody ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * 0.7, r) : 0;
        cell.body = r / rows;
        cell.delay = computeCellDelay(c, r, fd, currentAnimMode, revealSpan);
        cell.seed = hash(r, c, 7);
        if (inHand && fingers.length) {
          let d1 = 1e9, d2 = 1e9, best = -1, along = 0;
          fingers.forEach((line, fi) => {
            const [d, u] = distToLine(c, r, line);
            if (d < d1) { d2 = d1; d1 = d; best = fi; along = u; } else if (d < d2) d2 = d;
          });
          if (d1 < 2.2) {
            cell.finger = best;
            cell.along = along;
            cell.crease = d2 - d1 < 0.6;
            cell.core = d1 < 0.7;
          }
        }
        if (cell.hair) {
          const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
          cell.sPhase = hash(strand, 1) * 6.283;
          cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
          cell.strand = strand;
          cell.windSide = smooth(face.x - 0.05, face.x + 0.3, c / cols);
        }
        cells.push(cell);
        grid[r][c] = cell;
      }
    }

    bg.h = cellH * 2; bg.w = bg.h * CHAR_ASPECT;
    bg.cols = Math.ceil(stage.w / bg.w); bg.rows = Math.ceil(stage.h / bg.h);
    bg.skip = new Uint8Array(bg.cols * bg.rows);
    for (let r = 0; r < bg.rows; r++) for (let c = 0; c < bg.cols; c++) {
      const gc = Math.floor((stage.x + (c + 0.5) * bg.w - offsetX) / cellW);
      const gr = Math.floor((stage.y + (r + 0.5) * bg.h - offsetY) / cellH);
      if (grid[gr] && grid[gr][gc]) bg.skip[r * bg.cols + c] = 1;
    }

    const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.03)] || 0, hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
    for (const k of cells) if (!k.hand) k.lum = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);

    const FEATHER = Math.round(24 / cellH);
    const dist = new Float32Array(cols * rows).fill(FEATHER);
    const queue = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (bgMask[i]) { dist[i] = 0; queue.push(i); }
      else {
        const edge = Math.min(c + 1, cols - c, r + 1, rows - r);
        if (edge < FEATHER) { dist[i] = edge; queue.push(i); }
      }
    }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], c = i % cols, r = (i / cols) | 0, d = dist[i] + 1;
      if (d >= FEATHER) continue;
      for (const j of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, r > 0 ? i - cols : -1, r < rows - 1 ? i + cols : -1]) {
        if (j >= 0 && dist[j] > d) { dist[j] = d; queue.push(j); }
      }
    }
    for (const k of cells) {
      const f = smooth(0, FEATHER, dist[k.r * cols + k.c]);
      k.fade = f;
      if (k.hair) {
        const loose = f < 0.9;
        const active = hash(k.strand, 4) > 0.75 || (loose && hash(k.strand, 5) > 0.4);
        k.sAmp = active ? (0.6 + hash(k.strand, 3) * 0.9) * (0.3 + 0.7 * k.windSide) : 0.08;
      }
    }

    addFlyaways(revealSpan);
    applyTheme();
    buildEyes();
  }

  function addFlyaways(revealSpan) {
    const SUB = 4, w = cols * SUB, h = rows * SUB;
    const hi = document.createElement("canvas");
    hi.width = w; hi.height = h;
    const hctx = hi.getContext("2d", { willReadFrequently: true });
    hctx.drawImage(image, 0, 0, w, h);
    const d = hctx.getImageData(0, 0, w, h).data;
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const j = i * 4;
      if (d[j + 3] < 128) continue;
      if ((0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255 < 0.8) dark[i] = 1;
    }
    const face = settings.face || { x: 0.5 };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c]) continue;
        let touching = false;
        for (let y = r - 1; y <= r + 1 && !touching; y++) for (let x = c - 1; x <= c + 1; x++) if (grid[y]?.[x]) { touching = true; break; }
        if (touching) continue;
        let n = 0, R = 0, G = 0, B = 0;
        for (let y = r * SUB; y < (r + 1) * SUB; y++) for (let x = c * SUB; x < (c + 1) * SUB; x++) {
          const i = y * w + x;
          if (dark[i]) { n++; R += d[i * 4]; G += d[i * 4 + 1]; B += d[i * 4 + 2]; }
        }
        const cover = n / (SUB * SUB);
        if (cover < 0.06 || cover > 0.55) continue;
        let m = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
        for (let y = (r - 1) * SUB; y < (r + 2) * SUB; y++) for (let x = (c - 1) * SUB; x < (c + 2) * SUB; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h || !dark[y * w + x]) continue;
          const X = x * CHAR_ASPECT, Y = y;
          m++; sx += X; sy += Y; sxx += X * X; syy += Y * Y; sxy += X * Y;
        }
        const mx = sx / m, my = sy / m;
        const cxx = sxx / m - mx * mx, cyy = syy / m - my * my, cxy = sxy / m - mx * my;
        const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
        const spread = Math.sqrt((cxx - cyy) ** 2 + 4 * cxy * cxy) / (cxx + cyy + 1e-6);
        let ch = "~";
        if (spread > 0.35) {
          const a = ((angle % Math.PI) + Math.PI) % Math.PI;
          ch = a < Math.PI / 8 || a > (7 * Math.PI) / 8 ? "-" : a < (3 * Math.PI) / 8 ? "\\" : a < (5 * Math.PI) / 8 ? "|" : "/";
        }
        const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
        cells.push({
          c, r, R: R / n, G: G / n, B: B / n, lum: 0.3, wisp: ch,
          fade: clamp(cover * 2.2, 0.25, 0.85),
          hair: 1, strand, body: r / rows,
          sPhase: hash(strand, 1) * 6.283, sSpeed: 0.6 + hash(strand, 2) * 0.8,
          sAmp: (0.7 + hash(strand, 3) * 0.8) * (0.4 + 0.6 * smooth(face.x - 0.05, face.x + 0.3, c / cols)),
          delay: computeCellDelay(c, r, 2.2, currentAnimMode, revealSpan),
          seed: hash(r, c, 7),
        });
      }
    }
  }

  function applyTheme() {
    document.body.dataset.theme = theme;
    for (const cell of cells) {
      const { lum, R, G, B } = cell;
      const n = clamp(((theme === "dark" ? lum : 1 - lum) - 0.04) / 0.92, 0, 1);
      const ink = (0.28 + 0.72 * Math.pow(n, 0.78)) * (0.55 + 0.45 * cell.fade);
      cell.ink = ink;
      cell.ch = cell.wisp || RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];

      const grey = (R + G + B) / 3, sat = 1.35;
      let r = grey + (R - grey) * sat, g = grey + (G - grey) * sat, b = grey + (B - grey) * sat;
      const m = Math.max(r, g, b, 1);
      const value = theme === "dark" ? 160 + ink * 95 : 110 - ink * 100;
      r = clamp((r / m) * value, 0, 255) | 0; g = clamp((g / m) * value, 0, 255) | 0; b = clamp((b / m) * value, 0, 255) | 0;
      cell.color = `rgb(${r},${g},${b})`;
    }
    grain = document.createElement("canvas");
    grain.width = grain.height = 160;
    const g = grain.getContext("2d");
    const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grain = ctx.createPattern(grain, "repeat");
  }

  function buildEyes() {
    eyes = (settings.eyes || []).map((e) => {
      const cx = e.x * cols, cy = e.y * rows, rx = (e.w * cols) / 2, ry = Math.max((e.h * rows) / 2, 1.5);
      const list = [];
      for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++) {
        for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c++) {
          const cell = grid[r] && grid[r][c];
          if (!cell) continue;
          const u = (c - cx) / rx, v = (r - cy) / ry;
          if (u * u + v * v <= 1) { cell.eye = { u, v }; list.push(cell); }
        }
      }
      const lid = grid[Math.round(cy - ry - 1.5)]?.[Math.round(cx)] || list[0];
      for (const cell of list) cell.eye.lid = lid;
      return { cells: list, cx, cy, rx, ry };
    });
  }

  function blinkAmount(t) {
    const period = 4.2;
    const n = Math.floor(t / period);
    const local = t - n * period - hash(n, 3) * 1.5;
    const one = (x) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
    return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
  }

  // ---------- Per-Mode Camera Transform ----------
  function getCameraMotion(t, motion, face, eyeY) {
    const intro = easeOut(t / Math.min(2.4, currentDuration * 0.75));
    const fx = offsetX + face.x * cols * cellW;
    const fy = offsetY + (eyeY + (face.y - eyeY) * intro) * rows * cellH;
    let zoom = 1;
    let driftX = Math.sin(t * 0.45) * 6 * motion;
    let driftY = Math.cos(t * 0.35) * 4 * motion;
    let rot = 0;

    switch (currentAnimMode) {
      case "radial-pullback":
        zoom = (1 + (1 - intro) * 0.55 * motion) * (1 + motion * 0.04 * Math.sin(t * 0.7));
        break;
      case "waterfall-rain":
        zoom = 1.02 + Math.sin(t * 0.8) * 0.03 * motion;
        driftY += (1 - intro) * -28 * motion;
        break;
      case "left-sweep":
        zoom = 1.03 + intro * 0.03 * motion;
        driftX += (1 - intro) * -42 * motion;
        break;
      case "vortex-bloom":
        zoom = 0.88 + intro * 0.14 * motion;
        rot = (1 - intro) * 0.06 * motion;
        break;
      case "rising-embers":
        zoom = 1.08 - intro * 0.06 * motion;
        driftY += (1 - intro) * 30 * motion;
        break;
      case "diagonal-shimmer":
        zoom = 1 + (1 - intro) * 0.12 * motion;
        driftX += (1 - intro) * -24 * motion;
        driftY += (1 - intro) * -18 * motion;
        break;
      case "curtain-split":
        zoom = 0.94 + intro * 0.07 * motion;
        break;
      case "ken-burns-dissolve":
        zoom = 1.0 + (t / Math.max(1, currentDuration)) * 0.08 * motion;
        driftX = (-14 + (t / Math.max(1, currentDuration)) * 28) * motion;
        driftY = (8 - (t / Math.max(1, currentDuration)) * 16) * motion;
        break;
      case "matrix-pulse":
        zoom = 1.02 + Math.sin(t * 1.4) * 0.02 * motion;
        break;
      case "edge-converge":
        zoom = 1.15 - intro * 0.14 * motion;
        break;
    }
    return { fx, fy, zoom, driftX, driftY, rot };
  }

  // ---------- Draw one frame ----------
  function frame(now) {
    requestAnimationFrame(frame);
    drawSnow(now);

    const W = window.innerWidth, H = window.innerHeight;
    const t = (now - startTime) / 1000;
    const motion = calib && !calib.done ? 0 : reduceMotion ? 0.2 : 1;
    const dark = theme === "dark";
    const S = stage;

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip();
    ctx.fillStyle = dark ? "#050505" : "#f2f2f2";
    ctx.fillRect(S.x, S.y, S.w, S.h);
    if (!cells.length || !showRunning) { ctx.restore(); return; }

    mouse.sx += (mouse.x - mouse.sx) * 0.14;
    mouse.sy += (mouse.y - mouse.sy) * 0.14;
    mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.06;

    drawBackdrop(t, motion, dark);

    const face = settings.face || { x: 0.5, y: 0.35 };
    const eyeY = eyes.length ? eyes[0].cy / rows : face.y;
    const cam = getCameraMotion(t, motion, face, eyeY);
    const breathe = Math.sin(t * 1.25) * motion;

    ctx.save();
    ctx.translate(cam.fx + cam.driftX, cam.fy + cam.driftY);
    if (cam.rot) ctx.rotate(cam.rot);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.fx, -cam.fy);

    const toWorld = (sx, sy) => [(sx - cam.fx - cam.driftX) / cam.zoom + cam.fx, (sy - cam.fy - cam.driftY) / cam.zoom + cam.fy];
    const [mx, my] = toWorld(mouse.sx, mouse.sy);
    const R = mouseRadius / cam.zoom, pres = mouse.presence;

    if (pres > 0.01) {
      const spot = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.3);
      spot.addColorStop(0, dark ? `rgba(255,255,255,${0.12 * pres})` : `rgba(255,255,255,${0.5 * pres})`);
      spot.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = spot;
      ctx.fillRect(mx - R * 1.3, my - R * 1.3, R * 2.6, R * 2.6);
    }

    const eyeMidX = offsetX + (eyes.length ? eyes.reduce((s, e) => s + e.cx, 0) / eyes.length : 0) * cellW;
    const eyeMidY = offsetY + (eyes.length ? eyes[0].cy : 0) * cellH;
    const wanderX = Math.sin(t * 0.4) * 0.4, wanderY = Math.sin(t * 0.3) * 0.2;
    const targetX = wanderX + (clamp((mx - eyeMidX) / 300, -1, 1) - wanderX) * pres;
    const targetY = wanderY + (clamp((my - eyeMidY) / 300, -1, 1) - wanderY) * pres;
    gaze.x += (targetX - gaze.x) * 0.08; gaze.y += (targetY - gaze.y) * 0.08;
    const blink = blinkAmount(t);
    const wind = settings.wind || { x: 1, y: 0 };
    const chestX = offsetX + cols * cellW * 0.5;

    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t > 2.5) ripples.splice(i, 1);
    const rippleWorld = ripples.map((rp) => { const [x, y] = toWorld(rp.x, rp.y); return { x, y, age: t - rp.t }; });

    // Smooth exit dissolve at the end of each photo's duration
    const exitFade = currentDuration > 1 ? 1 - smooth(currentDuration - 0.38, currentDuration, t) : 1;

    ctx.font = `bold ${cellH * 1.1}px ${FONT}`;
    ctx.textBaseline = "top";
    let lastStyle = "";
    const glowing = [];

    for (const cell of cells) {
      const p = (t - cell.delay) / 0.48;
      if (p <= 0) continue;
      let ch = cell.ch, color = cell.color, alpha = cell.fade * exitFade;
      let x = offsetX + cell.c * cellW;
      let y = offsetY + cell.r * cellH;
      let glow = 0;

      if (p < 1) {
        const inv = 1 - p;
        alpha *= p;
        if (currentAnimMode === "waterfall-rain") {
          y -= inv * inv * 48 * motion;
        } else if (currentAnimMode === "rising-embers") {
          y += inv * inv * 44 * motion;
        } else if (currentAnimMode === "left-sweep") {
          x -= inv * inv * 36 * motion;
        } else if (currentAnimMode === "vortex-bloom") {
          const ang = inv * 1.2 * motion;
          x += Math.cos(ang + cell.seed * 6.28) * inv * 24 * motion;
          y += Math.sin(ang + cell.seed * 6.28) * inv * 24 * motion;
        } else if (currentAnimMode === "curtain-split") {
          const dir = cell.c / Math.max(1, cols) < 0.5 ? -1 : 1;
          x += dir * inv * 28 * motion;
        } else if (currentAnimMode === "edge-converge") {
          x += (cell.c - cols * 0.5) * inv * 0.14 * cellW * motion;
          y += (cell.r - rows * 0.5) * inv * 0.14 * cellH * motion;
        }
        if (currentAnimMode !== "ken-burns-dissolve") {
          ch = SCRAMBLE[(Math.floor(t * 32 + cell.seed * 100)) % SCRAMBLE.length];
        }
      }

      const lower = smooth(0.45, 1, cell.body);
      y -= breathe * 3.2 * lower;
      x += (x - chestX) * 0.006 * breathe * lower + Math.sin(t * 0.55) * 1.6 * lower * motion;

      if (cell.hair) {
        const w = cell.hair * motion * cell.sAmp;
        const sp = cell.sSpeed, ph = cell.sPhase;
        const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
        const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25;
        x += (wind.x * gust * 2.4 + flutter) * w * cellW;
        y += (wind.y * gust * 2.4) * w * cellH * 0.6;
      }

      if (cell.finger !== undefined && p >= 1) {
        if (cell.crease) { ch = ":"; alpha *= 0.5; }
        else {
          if (cell.core) ch = "@";
          const wave = (t * 0.7 - cell.finger * 0.18) % 2.5;
          const glint = 1 - Math.abs(wave * 1.6 - cell.along) * 4;
          glow = Math.max(glow, cell.core ? 0.25 : 0.1, glint > 0 ? glint * 0.9 : 0);
        }
      }

      if (cell.eye && p >= 1) {
        const src = grid[cell.r - Math.round(gaze.y)]?.[cell.c - Math.round(gaze.x * 2)];
        if (src && src.eye && Math.abs(cell.eye.u) < 0.85) { ch = src.ch; color = src.color; }
        const lidLine = -1 + 2.2 * blink;
        if (cell.eye.v < lidLine - 0.35) { ch = cell.eye.lid.ch; color = cell.eye.lid.color; }
        else if (cell.eye.v < lidLine + 0.35 && blink > 0.05) { ch = "-"; color = dark ? "#2a2a2a" : "#111"; }
      }

      if (pres > 0.01) {
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = Math.pow(1 - d2 / (R * R), 2) * pres;
          const wave = Math.sin(d * 0.09 - t * 6);
          const push = wave * f * 4.5 * motion;
          x += (dx / d) * push; y += (dy / d) * push;
          glow = Math.max(0, wave) * f * 0.6;
        }
      }

      for (const rp of rippleWorld) {
        const radius = rp.age * 420;
        const rdx = x - rp.x, rdy = y - rp.y, rd = Math.hypot(rdx, rdy);
        const band = 1 - Math.abs(rd - radius) / 50;
        if (band > 0) {
          const k = band * band * (1 - rp.age / 2.5);
          x += (rdx / (rd || 1)) * k * 10; y += (rdy / (rd || 1)) * k * 10;
          glow = Math.max(glow, k);
        }
      }

      const shimmerRate = currentAnimMode === "diagonal-shimmer" ? 0.988 : 0.996;
      if (p >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > shimmerRate) glow = Math.max(glow, 0.65);

      if (ch === " " || alpha <= 0.01) continue;
      if (color + alpha !== lastStyle) {
        ctx.fillStyle = color; ctx.globalAlpha = alpha; lastStyle = color + alpha;
      }
      ctx.fillText(ch, x, y);
      if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade * exitFade);
    }

    ctx.fillStyle = dark ? "#ffffff" : "#000000";
    for (let i = 0; i < glowing.length; i += 4) {
      ctx.globalAlpha = Math.min(1, glowing[i + 3] * 0.8);
      ctx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
    }
    ctx.globalAlpha = 1;

    if (debug) {
      ctx.globalAlpha = 0.4;
      ctx.drawImage(image, offsetX, offsetY, cols * cellW, rows * cellH);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "lime"; ctx.lineWidth = 1;
      const f = settings.face || {};
      ctx.beginPath();
      ctx.ellipse(offsetX + f.x * cols * cellW, offsetY + f.y * rows * cellH, f.w * cols * cellW, f.h * rows * cellH, 0, 0, 6.29);
      for (const e of eyes) { ctx.moveTo(offsetX + (e.cx + e.rx) * cellW, offsetY + e.cy * cellH); ctx.ellipse(offsetX + e.cx * cellW, offsetY + e.cy * cellH, e.rx * cellW, e.ry * cellH, 0, 0, 6.29); }
      ctx.stroke();
    }
    ctx.restore();

    if (dark) drawBloom(W, H);
    drawLens(t, dark);
    ctx.restore();
  }

  function drawBackdrop(t, motion, dark) {
    const S = stage;
    ctx.font = `${bg.h * 0.95}px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = dark ? "rgb(200,200,200)" : "rgb(90,90,90)";
    const tm = t * motion;
    const fade = smooth(0, 0.7, t);
    for (let r = 0; r < bg.rows; r++) {
      for (let c = 0; c < bg.cols; c++) {
        if (bg.skip[r * bg.cols + c]) continue;
        const n = Math.sin(c * 0.09 + tm * 0.35) + Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) +
                  Math.sin((c + r) * 0.05 + tm * 0.2);
        const v = (n + 3) / 6;
        const u = c / bg.cols, w = r / bg.rows;
        const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.2, 2)) * (1 - w * 0.5);
        const level = v * (0.35 + beam * 0.9);
        if (level < 0.26) continue;
        ctx.globalAlpha = fade * clamp((level - 0.26) * (dark ? 0.9 : 0.6), 0, 0.45);
        ctx.fillText(BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)], S.x + c * bg.w, S.y + r * bg.h);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = dark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.2)";
    for (const d of dust) {
      const x = S.x + ((d.x + t * 0.004 * d.s) % 1) * S.w;
      const y = S.y + ((d.y - t * 0.006 * d.s + 1) % 1) * S.h + Math.sin(t * 0.5 + d.p) * 8;
      ctx.fillRect(x, y, d.s * 1.8, d.s * 1.8);
    }
  }

  const bloom = document.createElement("canvas");
  const bctx = bloom.getContext("2d");
  function drawBloom(W, H) {
    const bw = Math.ceil(W / 3), bh = Math.ceil(H / 3);
    if (bloom.width !== bw || bloom.height !== bh) { bloom.width = bw; bloom.height = bh; }
    bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.34;
    ctx.filter = "blur(4px)";
    ctx.drawImage(bloom, 0, 0, W, H);
    ctx.restore();
  }

  function drawLens(t, dark) {
    const S = stage, cx = S.x + S.w / 2, cy = S.y + S.h / 2;
    const vig = ctx.createRadialGradient(cx, cy, S.h * 0.45, cx, cy, S.w * 0.66);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.6)" : "rgba(0,0,0,0.25)");
    ctx.fillStyle = vig;
    ctx.fillRect(S.x, S.y, S.w, S.h);

    if (grain) {
      ctx.save();
      ctx.globalAlpha = dark ? 0.05 : 0.06;
      ctx.globalCompositeOperation = "overlay";
      ctx.translate(Math.random() * 160, Math.random() * 160);
      ctx.fillStyle = grain;
      ctx.fillRect(S.x - 160, S.y - 160, S.w + 160, S.h + 160);
      ctx.restore();
    }

    const fadeIn = 1 - smooth(0, 0.45, t);
    if (fadeIn > 0) { ctx.fillStyle = `rgba(0,0,0,${fadeIn})`; ctx.fillRect(S.x, S.y, S.w, S.h); }
  }

  // ---------- Preloading & Slideshow Loop ----------
  function getOrLoadImage(src) {
    if (imageCache.has(src)) {
      const cached = imageCache.get(src);
      if (cached.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { imageCache.set(src, img); resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  async function preloadPriority() {
    // Load photo 1 first so clicking "Click Here" shows it instantly without bandwidth contention
    if (PLAYLIST[0]) {
      try { await getOrLoadImage(PLAYLIST[0].src); } catch {}
    }
    for (let i = 1; i < Math.min(PLAYLIST.length, 4); i++) {
      try { await getOrLoadImage(PLAYLIST[i].src); } catch {}
    }
  }

  function preloadUpcoming(index) {
    for (let step = 1; step <= 2; step++) {
      const next = PLAYLIST[(index + step) % PLAYLIST.length];
      if (next && !imageCache.has(next.src)) {
        getOrLoadImage(next.src).catch(() => {});
      }
    }
  }

  async function showPhotoAt(index) {
    if (!showRunning) return;
    currentIndex = index % PLAYLIST.length;
    const item = PLAYLIST[currentIndex];
    currentDuration = item.duration;
    currentAnimMode = pickNextAnimMode();
    preloadUpcoming(currentIndex);

    try {
      const img = await getOrLoadImage(item.src);
      if (!showRunning) return;
      image = img;
      startTime = performance.now();
      build();
      clearTimeout(slideTimer);
      slideTimer = setTimeout(() => {
        if (showRunning) showPhotoAt(currentIndex + 1);
      }, item.duration * 1000);
    } catch {
      if (showRunning) {
        clearTimeout(slideTimer);
        slideTimer = setTimeout(() => showPhotoAt(currentIndex + 1), 300);
      }
    }
  }

  // ---------- Start / End / Audio Flow ----------
  const startScreen = document.getElementById("start-screen");
  const endScreen = document.getElementById("end-screen");
  const startBtn = document.getElementById("start-btn");
  const replayBtn = document.getElementById("replay-btn");
  const bgMusic = document.getElementById("bg-music");
  const audioToggle = document.getElementById("audio-toggle");
  const audioLabel = document.getElementById("audio-label");
  const toast = document.getElementById("toast");
  const showToast = (html) => { if (toast) { toast.innerHTML = html; toast.hidden = !html; } };

  function hideOverlay(el) {
    if (!el) return;
    el.classList.add("is-hidden");
    setTimeout(() => { if (el.classList.contains("is-hidden")) el.hidden = true; }, 950);
  }

  function showOverlay(el) {
    if (!el) return;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.remove("is-hidden"));
  }

  function startMusic() {
    if (!bgMusic) return;
    bgMusic.muted = false;
    bgMusic.volume = 1;
    try {
      bgMusic.pause();
      if (bgMusic.readyState < 2) bgMusic.load();
      bgMusic.currentTime = 0;
    } catch {}
    const attemptPlay = () => {
      if (!showRunning) return;
      const p = bgMusic.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          bgMusic.addEventListener("canplay", () => {
            if (showRunning) bgMusic.play().catch(() => {});
          }, { once: true });
        });
      }
    };
    attemptPlay();
  }

  function enterFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) return;
    try {
      const res = req.call(el);
      if (res && typeof res.catch === "function") res.catch(() => {});
    } catch {}
  }

  function startExperience() {
    enterFullscreen();
    showRunning = true;
    hideOverlay(startScreen);
    hideOverlay(endScreen);

    if (snowCanvas) {
      snowCanvas.classList.add("is-hidden");
      setTimeout(() => { if (showRunning) snowActive = false; }, 950);
    }

    startMusic();

    if (audioToggle) {
      audioToggle.hidden = false;
      audioToggle.classList.remove("is-hidden", "is-muted");
      if (audioLabel) audioLabel.textContent = "Playing";
    }

    showPhotoAt(0);
  }

  function endExperience() {
    showRunning = false;
    clearTimeout(slideTimer);
    cells = [];
    if (bgMusic) {
      try {
        bgMusic.pause();
        bgMusic.currentTime = 0;
      } catch {}
    }
    if (audioToggle) {
      audioToggle.classList.add("is-hidden");
      audioToggle.hidden = true;
    }
    snowActive = true;
    lastSnowTime = performance.now();
    if (snowCanvas) snowCanvas.classList.remove("is-hidden");
    showOverlay(endScreen);
  }

  if (startBtn) startBtn.addEventListener("click", startExperience);
  if (replayBtn) replayBtn.addEventListener("click", startExperience);

  if (bgMusic) {
    bgMusic.addEventListener("ended", endExperience);
  }

  if (audioToggle && bgMusic) {
    audioToggle.addEventListener("click", () => {
      bgMusic.muted = !bgMusic.muted;
      audioToggle.classList.toggle("is-muted", bgMusic.muted);
      if (audioLabel) audioLabel.textContent = bgMusic.muted ? "Muted" : "Playing";
    });
  }

  // ---------- Set-up mode (press C) ----------
  let calib = null;
  const CALIB_STEPS = ["the centre of the eye on the <b>left</b> of the screen",
                       "the centre of the eye on the <b>right</b> of the screen",
                       "the <b>bottom of the chin</b>"];
  function startCalib() {
    if (!image) return;
    calib = { pts: [] };
    startTime = performance.now() - 60000;
    showToast(`Set-up 1/3: click ${CALIB_STEPS[0]}. <i>(Esc to cancel)</i>`);
  }
  function calibClick(x, y) {
    calib.pts.push([(x - offsetX) / (cols * cellW), (y - offsetY) / (rows * cellH)]);
    const n = calib.pts.length;
    if (n < 3) { showToast(`Set-up ${n + 1}/3: click ${CALIB_STEPS[n]}.`); return; }
    const [[lx, ly], [rx, ry], [, chinY]] = calib.pts;
    const dx = Math.abs(rx - lx), eyeY = (ly + ry) / 2, aspect = image.width / image.height;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const ew = r3(dx * 0.45), eh = r3(dx * 0.45 * aspect * 0.42);
    const eyesSet = [{ x: r3(lx), y: r3(ly), w: ew, h: eh }, { x: r3(rx), y: r3(ry), w: ew, h: eh }];
    const faceSet = { x: r3((lx + rx) / 2), y: r3(eyeY + (chinY - eyeY) * 0.25), w: r3(dx), h: r3((chinY - eyeY) * 0.83) };
    settings = Object.assign({}, settings, { eyes: eyesSet, face: faceSet });
    calib = null;
    build();
    const code = `eyes: [\n    ${JSON.stringify(eyesSet[0])},\n    ${JSON.stringify(eyesSet[1])}\n  ],\n  face: ${JSON.stringify(faceSet)},`
      .replace(/"(\w+)":/g, "$1: ").replace(/,(?=\w)/g, ", ");
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    showToast(`Done! Blinking and eye-tracking are on:<pre>${code}</pre><i>Press D to check. Click anywhere to close.</i>`);
    calib = { done: true };
  }

  // ---------- Interaction ----------
  const setMouse = (x, y) => {
    if (!mouse.active && mouse.presence < 0.05) { mouse.sx = x; mouse.sy = y; }
    mouse.x = x; mouse.y = y; mouse.active = true;
  };
  window.addEventListener("pointermove", (e) => setMouse(e.clientX, e.clientY));
  document.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("blur", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest(".snow-overlay, #audio-toggle, #toast pre")) return;
    if (calib && calib.done) { calib = null; showToast(""); return; }
    if (calib) { calibClick(e.clientX, e.clientY); return; }
    setMouse(e.clientX, e.clientY);
    ripples.push({ x: e.clientX, y: e.clientY, t: (performance.now() - startTime) / 1000 });
  });
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "t") { theme = theme === "dark" ? "paper" : "dark"; localStorage.setItem("ascii-theme", theme); applyTheme(); }
    if (k === "s" && showRunning) {
      const dpr = canvas.width / window.innerWidth;
      const out = document.createElement("canvas");
      out.width = Math.round(stage.w * dpr); out.height = Math.round(stage.h * dpr);
      out.getContext("2d").drawImage(canvas, stage.x * dpr, stage.y * dpr, out.width, out.height, 0, 0, out.width, out.height);
      const a = document.createElement("a");
      a.download = "animated-ascii-portrait.png"; a.href = out.toDataURL("image/png"); a.click();
    }
    if (k === "r" && showRunning) startTime = performance.now();
    if (k === "d") debug = !debug;
    if (k === "c") startCalib();
    if (k === "escape" && calib) { calib = null; showToast(""); }
  });
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 150); });

  build();
  preloadPriority();
  requestAnimationFrame(frame);
})();

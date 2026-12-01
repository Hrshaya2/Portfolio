/* ===================================
   Interactive 0/1 Binary Field Background
   Cursor-reactive physics, bit-flip trails,
   click shockwaves & live theme color sync
   =================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('hero-binary-canvas');
  const hero = document.getElementById('home');
  if (!canvas || !hero) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let enabled = true;
  let isVisible = true;
  let rafId = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cols = 0;
  let rows = 0;
  let cellSize = 36;
  let cells = [];
  let streams = [];
  let ripples = [];
  let time = 0;

  // Theme colors synced from CSS custom properties
  let palette = {
    primaryRgb: [96, 244, 82],
    mutedRgb: [136, 146, 176],
    isLight: false
  };

  // Pointer state (smoothly interpolated)
  const pointer = {
    active: false,
    targetX: -9999,
    targetY: -9999,
    x: -9999,
    y: -9999,
    prevX: -9999,
    prevY: -9999,
    speed: 0
  };

  function parseColorToRgb(colorStr, fallback) {
    if (!colorStr) return fallback;
    const str = colorStr.trim();

    if (str.startsWith('#')) {
      const hex = str.slice(1);
      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16)
        ];
      }
      if (hex.length >= 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16)
        ];
      }
    }

    const rgbMatch = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgbMatch) {
      return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    }

    return fallback;
  }

  function syncPalette() {
    const styles = getComputedStyle(document.documentElement);
    const primary = styles.getPropertyValue('--color-primary');
    const textLight = styles.getPropertyValue('--color-text-light');
    palette.primaryRgb = parseColorToRgb(primary, [96, 244, 82]);
    palette.mutedRgb = parseColorToRgb(textLight, [136, 146, 176]);
    palette.isLight = document.documentElement.getAttribute('data-theme') === 'light';
  }

  function buildGrid() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    cellSize = width < 640 ? 30 : 36;
    cols = Math.ceil(width / cellSize) + 1;
    rows = Math.ceil(height / cellSize) + 1;

    const offsetX = (width - (cols - 1) * cellSize) / 2;
    const offsetY = (height - (rows - 1) * cellSize) / 2;

    cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = offsetX + c * cellSize;
        const by = offsetY + r * cellSize;
        cells.push({
          col: c,
          row: r,
          bx,
          by,
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          bit: Math.random() > 0.5 ? '1' : '0',
          energy: 0,
          flipTimer: 0,
          phase: Math.random() * Math.PI * 2,
          baseAlpha: 0.045 + Math.random() * 0.055
        });
      }
    }

    initStreams();
    if (prefersReducedMotion) {
      renderFrame(true);
    }
  }

  function createStream() {
    const isVertical = Math.random() < 0.72;
    return {
      vertical: isVertical,
      col: Math.floor(Math.random() * Math.max(1, cols)),
      row: Math.floor(Math.random() * Math.max(1, rows)),
      pos: isVertical ? -Math.random() * rows * 0.6 : -Math.random() * cols * 0.6,
      speed: 0.09 + Math.random() * 0.14,
      length: 5 + Math.floor(Math.random() * 7),
      strength: 0.35 + Math.random() * 0.35
    };
  }

  function initStreams() {
    const streamCount = width < 640 ? 4 : 8;
    streams = [];
    for (let i = 0; i < streamCount; i++) {
      const s = createStream();
      s.pos = Math.random() * (s.vertical ? rows : cols);
      streams.push(s);
    }
  }

  function spawnRipple(x, y) {
    ripples.push({
      x,
      y,
      radius: 8,
      maxRadius: Math.min(420, Math.max(width, height) * 0.48),
      speed: 7.5,
      alpha: 1
    });
    if (ripples.length > 5) {
      ripples.shift();
    }
  }

  function renderFrame(staticOnly = false) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const [pr, pg, pb] = palette.primaryRgb;
    const [mr, mg, mb] = palette.mutedRgb;
    const isLight = palette.isLight;

    if (!staticOnly) {
      time += 0.016;

      // Smooth cursor interpolation
      if (pointer.active) {
        if (pointer.x < -1000) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
          pointer.prevX = pointer.x;
          pointer.prevY = pointer.y;
        } else {
          pointer.prevX = pointer.x;
          pointer.prevY = pointer.y;
          pointer.x += (pointer.targetX - pointer.x) * 0.22;
          pointer.y += (pointer.targetY - pointer.y) * 0.22;
        }
        const dx = pointer.x - pointer.prevX;
        const dy = pointer.y - pointer.prevY;
        pointer.speed = Math.min(40, Math.hypot(dx, dy));
      } else {
        pointer.speed *= 0.88;
      }

      // Soft ambient glow directly under cursor
      if (pointer.active && pointer.x > -500) {
        const auraRadius = 210 + pointer.speed * 2.5;
        const grad = ctx.createRadialGradient(
          pointer.x, pointer.y, 0,
          pointer.x, pointer.y, auraRadius
        );
        grad.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, ${isLight ? 0.11 : 0.14})`);
        grad.addColorStop(0.5, `rgba(${pr}, ${pg}, ${pb}, ${isLight ? 0.04 : 0.05})`);
        grad.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Update autonomous binary data streams
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        s.pos += s.speed;
        const limit = (s.vertical ? rows : cols) + s.length + 4;
        if (s.pos > limit) {
          streams[i] = createStream();
        }
      }

      // Update click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += rp.speed;
        rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${rp.alpha * (isLight ? 0.28 : 0.35)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (rp.radius >= rp.maxRadius) {
          ripples.splice(i, 1);
        }
      }
    }

    const influenceRadius = width < 640 ? 125 : 185;
    const influenceRadiusSq = influenceRadius * influenceRadius;
    const fontBase = width < 640 ? 12 : 13;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const hotNodes = [];

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];

      if (!staticOnly) {
        // Decay energy smoothly (creates glowing trail)
        cell.energy *= 0.935;
        if (cell.energy < 0.004) cell.energy = 0;

        // Ambient stream excitation
        for (let sIdx = 0; sIdx < streams.length; sIdx++) {
          const s = streams[sIdx];
          if (s.vertical && cell.col === s.col) {
            const distAlong = s.pos - cell.row;
            if (distAlong >= 0 && distAlong < s.length) {
              const pulse = (1 - distAlong / s.length) * s.strength;
              if (pulse > cell.energy) cell.energy = pulse;
              if (distAlong < 0.6 && Math.random() < 0.25) {
                cell.bit = cell.bit === '1' ? '0' : '1';
              }
            }
          } else if (!s.vertical && cell.row === s.row) {
            const distAlong = s.pos - cell.col;
            if (distAlong >= 0 && distAlong < s.length) {
              const pulse = (1 - distAlong / s.length) * s.strength;
              if (pulse > cell.energy) cell.energy = pulse;
              if (distAlong < 0.6 && Math.random() < 0.25) {
                cell.bit = cell.bit === '1' ? '0' : '1';
              }
            }
          }
        }

        // Cursor magnetic repulsion + illumination + bit flip
        if (pointer.active) {
          const dx = cell.bx - pointer.x;
          const dy = cell.by - pointer.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < influenceRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const t = 1 - dist / influenceRadius; // 0 at edge, 1 at center
            const eased = t * t;

            // Boost energy
            const targetEnergy = Math.min(1, eased * 1.15);
            if (targetEnergy > cell.energy) {
              cell.energy = targetEnergy;
            }

            // Gentle magnetic push away from cursor
            const force = eased * (2.2 + pointer.speed * 0.06);
            cell.vx += (dx / dist) * force;
            cell.vy += (dy / dist) * force;

            // Dynamic bit decoding flip near cursor
            cell.flipTimer += eased * (0.28 + pointer.speed * 0.018);
            if (cell.flipTimer > 1) {
              cell.bit = cell.bit === '1' ? '0' : '1';
              cell.flipTimer = 0;
            }
          }
        }

        // Click shockwave reaction
        for (let rIdx = 0; rIdx < ripples.length; rIdx++) {
          const rp = ripples[rIdx];
          const dx = cell.bx - rp.x;
          const dy = cell.by - rp.y;
          const dist = Math.hypot(dx, dy);
          const ringDelta = Math.abs(dist - rp.radius);

          if (ringDelta < 34 && dist > 1) {
            const wave = (1 - ringDelta / 34) * rp.alpha;
            if (wave > cell.energy) cell.energy = Math.min(1, wave * 1.25);
            cell.vx += (dx / dist) * wave * 2.8;
            cell.vy += (dy / dist) * wave * 2.8;
            if (ringDelta < 10 && Math.random() < 0.4) {
              cell.bit = cell.bit === '1' ? '0' : '1';
            }
          }
        }

        // Spring back to anchor position
        const springK = 0.095;
        const damping = 0.78;
        cell.vx = (cell.vx + (cell.bx - cell.x) * springK) * damping;
        cell.vy = (cell.vy + (cell.by - cell.y) * springK) * damping;
        cell.x += cell.vx;
        cell.y += cell.vy;
      }

      // Compute final visual alpha & color
      const breath = Math.sin(time * 1.1 + cell.phase) * 0.02;
      const e = cell.energy;
      // Smoothly taper binary opacity to 0 near bottom 24% of hero so Hero -> About has zero seam
      const bottomRatio = cell.by / Math.max(1, height);
      const bottomFade = bottomRatio > 0.76 ? Math.max(0, 1 - (bottomRatio - 0.76) / 0.24) : 1;
      if (bottomFade <= 0.01) continue;

      const idleAlpha = Math.max(0.02, cell.baseAlpha + breath) * (isLight ? 1.45 : 1.0) * bottomFade;

      if (e > 0.05) {
        const scale = 1 + e * 0.34;
        const size = Math.round(fontBase * scale);
        ctx.font = `${e > 0.45 ? 700 : 500} ${size}px "SF Mono", "Fira Code", "JetBrains Mono", monospace`;

        // Blend toward bright white core when ultra-energized in dark mode
        let r = pr;
        let g = pg;
        let b = pb;
        if (!isLight && e > 0.75) {
          const whiteMix = (e - 0.75) / 0.25 * 0.55;
          r = Math.round(pr + (255 - pr) * whiteMix);
          g = Math.round(pg + (255 - pg) * whiteMix);
          b = Math.round(pb + (255 - pb) * whiteMix);
        }

        const alpha = Math.min(0.95, (idleAlpha + e * (isLight ? 0.78 : 0.88)) * bottomFade);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;

        if (e > 0.42 && !isLight) {
          ctx.shadowColor = `rgba(${pr}, ${pg}, ${pb}, ${e * 0.85 * bottomFade})`;
          ctx.shadowBlur = 10 * e;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.fillText(cell.bit, cell.x, cell.y);

        if (e > 0.55 && cell.bit === '1' && bottomFade > 0.3 && hotNodes.length < 28) {
          hotNodes.push(cell);
        }
      } else {
        ctx.shadowBlur = 0;
        ctx.font = `400 ${fontBase}px "SF Mono", "Fira Code", "JetBrains Mono", monospace`;
        ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${idleAlpha})`;
        ctx.fillText(cell.bit, cell.x, cell.y);
      }
    }

    // Subtle cyber circuit links connecting highly energized "1" bits near cursor
    ctx.shadowBlur = 0;
    if (hotNodes.length > 1) {
      const maxLinkDist = cellSize * 2.35;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < hotNodes.length; i++) {
        const a = hotNodes[i];
        for (let j = i + 1; j < hotNodes.length; j++) {
          const b = hotNodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxLinkDist) {
            const lineAlpha = (1 - d / maxLinkDist) * Math.min(a.energy, b.energy) * (isLight ? 0.22 : 0.26);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${lineAlpha})`;
            ctx.stroke();
          }
        }
      }
    }
  }

  function loop() {
    if (!enabled || !isVisible || document.hidden || prefersReducedMotion) {
      rafId = null;
      return;
    }
    renderFrame(false);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!enabled || !isVisible || document.hidden || prefersReducedMotion) return;
    if (rafId === null) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Mouse & Touch Interaction (listen on window/hero so cursor works smoothly over text & buttons too)
  function updatePointerFromClient(clientX, clientY) {
    const rect = hero.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x >= -60 && x <= rect.width + 60 && y >= -60 && y <= rect.height + 60) {
      pointer.active = true;
      pointer.targetX = x;
      pointer.targetY = y;
    } else {
      pointer.active = false;
    }
  }

  window.addEventListener('mousemove', (e) => {
    if (!enabled || !isVisible) return;
    updatePointerFromClient(e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  hero.addEventListener('click', (e) => {
    if (!enabled || prefersReducedMotion) return;
    // Avoid double-triggering shockwave distraction when clicking links/buttons? No, subtle shockwave on click feels awesome!
    const rect = hero.getBoundingClientRect();
    spawnRipple(e.clientX - rect.left, e.clientY - rect.top);
  });

  hero.addEventListener('touchstart', (e) => {
    if (!enabled || !e.touches.length) return;
    const t = e.touches[0];
    const rect = hero.getBoundingClientRect();
    const x = t.clientX - rect.left;
    const y = t.clientY - rect.top;
    pointer.active = true;
    pointer.targetX = x;
    pointer.targetY = y;
    spawnRipple(x, y);
  }, { passive: true });

  hero.addEventListener('touchmove', (e) => {
    if (!enabled || !e.touches.length) return;
    const t = e.touches[0];
    updatePointerFromClient(t.clientX, t.clientY);
  }, { passive: true });

  hero.addEventListener('touchend', () => {
    setTimeout(() => {
      pointer.active = false;
    }, 350);
  }, { passive: true });

  // Pause animation when hero scrolls offscreen
  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0] && entries[0].isIntersecting);
      if (isVisible) {
        syncPalette();
        startLoop();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.02 }
  );
  visibilityObserver.observe(hero);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  // Watch theme / Admin Panel color updates automatically
  const themeObserver = new MutationObserver(() => {
    syncPalette();
    if (prefersReducedMotion) renderFrame(true);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'style']
  });
  themeObserver.observe(document.head, {
    childList: true,
    subtree: true
  });

  let resizeTimeout = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      syncPalette();
      buildGrid();
    }, 120);
  });

  // Public API for portfolio-loader.js / Admin Panel
  window.HeroBinaryBg = {
    setEnabled(flag) {
      enabled = flag !== false;
      const vignette = hero.querySelector('.hero-binary-vignette');
      canvas.style.display = enabled ? '' : 'none';
      if (vignette) vignette.style.display = enabled ? '' : 'none';
      if (enabled) {
        syncPalette();
        buildGrid();
        startLoop();
      } else {
        stopLoop();
      }
    },
    refreshPalette() {
      syncPalette();
    }
  };

  // Init
  syncPalette();
  buildGrid();
  startLoop();
})();

// 60fps Canvas 2D Arcade Juice & Giant Hero Weapon/Projectile Engine
// Includes Giant 3D Feathered Arrows, Real Cast-&-Reel Fishing Line, Full-Stage UFO Plasma Beams,
// Giant Carnival Toy Mallet Swings, Rotating Golden Keys, Thunderbolts, Oversized Food/Potions, Confetti & Shockwaves.

class FXEngine {
  constructor(canvasId = 'fx-canvas') {
    this.canvas = typeof document !== 'undefined' ? document.getElementById(canvasId) : null;
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.darts = [];
    this.beams = [];
    this.fishingCasts = [];
    this.mallets = [];
    this.coins = [];
    this.fireworks = [];
    this.flashes = [];
    this.meteors = [];
    this._lastTrailAt = 0;
    this.lastTime = performance.now();
    this.running = false;
    if (this.canvas && this.ctx) {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this._bindInteractivePointerFX();
      this.running = true;
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  _bindInteractivePointerFX() {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointermove', (e) => {
      if (!this.ctx || !document.body || !document.body.classList.contains('in-play')) return;
      const now = performance.now();
      if (now - this._lastTrailAt < 38 || this.particles.length > 180) return;
      this._lastTrailAt = now;
      const colors = ['#fde047', '#38bdf8', '#f472b6', '#c084fc', '#4ade80'];
      this.particles.push({
        x: e.clientX + (Math.random() - 0.5) * 8,
        y: e.clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 28,
        vy: -24 - Math.random() * 26,
        gravity: -10,
        size: 3.8 + Math.random() * 2.6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6,
        life: 0.34,
        maxLife: 0.34,
        color: colors[Math.floor(Math.random() * colors.length)],
        star: true,
      });
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (!this.ctx || !document.body || !document.body.classList.contains('in-play')) return;
      this.rings.push({ x: e.clientX, y: e.clientY, r: 6, maxR: 38, color: '#38bdf8', life: 0.28, maxLife: 0.28 });
    }, { passive: true });
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.darts = [];
    this.beams = [];
    this.fishingCasts = [];
    this.mallets = [];
    this.coins = [];
    this.fireworks = [];
    this.flashes = [];
    this.meteors = [];
    if (this.ctx) this.ctx.clearRect(0, 0, this.w || window.innerWidth, this.h || window.innerHeight);
  }

  confettiBurst(x, y, count = 42) {
    if (!this.ctx) return;
    const colors = ['#fde047', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 160 + Math.random() * 340;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        life: 0.75 + Math.random() * 0.55,
        maxLife: 1.3,
        color: colors[i % colors.length],
        star: i % 3 === 0,
      });
    }
  }

  shockwave(x, y, color = '#fde047', maxR = 95) {
    if (!this.ctx) return;
    this.rings.push({ x, y, r: 10, maxR, color, life: 0.48, maxLife: 0.48 });
  }

  multiRipple(x, y, colors = ['#fde047', '#38bdf8', '#fb7185']) {
    if (!this.ctx) return;
    colors.forEach((col, i) => {
      setTimeout(() => {
        this.rings.push({ x, y, r: 12, maxR: 85 + i * 38, color: col, life: 0.55, maxLife: 0.55 });
      }, i * 95);
    });
  }

  emojiBurst(x, y, paletteHint = null, count = 14, floatUp = false) {
    if (!this.ctx) return;
    const colors = Array.isArray(paletteHint) && paletteHint.every((c) => typeof c === 'string' && c.startsWith('#'))
      ? paletteHint
      : ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#c084fc'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = floatUp ? (75 + Math.random() * 145) : (125 + Math.random() * 240);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: floatUp ? (-125 - Math.random() * 150) : (Math.sin(ang) * spd - 120),
        gravity: floatUp ? -35 : 380,
        size: 10 + Math.random() * 8,
        rot: (Math.random() - 0.5) * 0.5,
        vrot: (Math.random() - 0.5) * 4,
        life: 0.92 + Math.random() * 0.45,
        maxLife: 1.35,
        color: colors[i % colors.length],
        glossyOrb: i % 2 === 0,
        star: i % 2 === 1,
      });
    }
  }

  floatText(x, y, text, color = '#fbbf24') {
    if (!this.ctx) return;
    const pad = Math.min(220, Math.max(120, String(text || '').length * 13));
    const safeX = Math.max(pad, Math.min((this.w || window.innerWidth) - pad, x));
    this.texts.push({ x: safeX, y, vy: -95, text, color, life: 1.05, maxLife: 1.05 });
  }

  _withSafety(arr, item, timeoutMs, finish) {
    arr.push(item);
    setTimeout(() => {
      const idx = arr.indexOf(item);
      if (idx >= 0) arr.splice(idx, 1);
      finish();
    }, timeoutMs);
  }

  // Custom 3D Vector Flying Projectile (arrow | key | treat | potion | star_orb) — Zero stock emojis
  flyItem(fromX, fromY, toX, toY, propVariant = 'star_orb', trailColor = 'rgba(253, 224, 71, 0.88)', onArrive = null, arcHeight = 76, kind = '') {
    if (!this.ctx) {
      if (onArrive) onArrive();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (onArrive) onArrive();
    };
    const resolvedKind = kind || (propVariant === 'treat' || propVariant === 'potion' ? propVariant : 'star_orb');
    const item = {
      fromX, fromY, toX, toY,
      kind: resolvedKind,
      trailColor,
      arcHeight,
      t: 0,
      dur: resolvedKind === 'arrow' ? 0.25 : 0.30,
      onArrive: finish,
    };
    this._withSafety(this.darts, item, 580, finish);
  }

  // 1) Giant 96px 3D Golden-Tipped Crimson-Feathered Arrow!
  shootArrow(fromX, fromY, toX, toY, onArrive = null) {
    this.flyItem(fromX, fromY, toX, toY, 'arrow', 'rgba(251, 191, 36, 0.92)', onArrive, 32, 'arrow');
  }

  flyDart(fromX, fromY, toX, toY, onArrive = null) {
    this.shootArrow(fromX, fromY, toX, toY, onArrive);
  }

  // 2) Giant 84px 3D Ruby-Gold Key that flies to chest lock and twists!
  flyGoldenKey(fromX, fromY, toX, toY, onArrive = null) {
    this.flyItem(fromX, fromY, toX, toY, 'key', 'rgba(250, 204, 21, 0.92)', onArrive, 68, 'key');
  }

  // 3) Real 2-Stage Cast-and-Reel Fishing Line + Bobber + Big Wriggling Fish!
  castFishingLine(rodX, rodY, fishX, fishY, fishColor = '#fb923c', onArrive = null) {
    if (!this.ctx) {
      if (onArrive) onArrive();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (onArrive) onArrive();
    };
    const cast = {
      rodX, rodY, fishX, fishY, fishColor,
      splashed: false,
      t: 0,
      dur: 0.44,
      onArrive: finish,
    };
    this._withSafety(this.fishingCasts, cast, 720, finish);
  }

  // 4) Massive Full-Stage UFO Plasma Laser Beam / Thunder Hammer Lightning Bolt!
  fireLaserBeam(fromX, fromY, toX, toY, color = '#38bdf8', onArrive = null, isLightning = false) {
    if (!this.ctx) {
      if (onArrive) onArrive();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (onArrive) onArrive();
    };
    const beam = {
      fromX, fromY, toX, toY, color, isLightning,
      impacted: false,
      t: 0,
      dur: 0.28,
      onArrive: finish,
    };
    this._withSafety(this.beams, beam, 520, finish);
  }

  strikeLightning(fromX, fromY, toX, toY, onArrive = null) {
    this.fireLaserBeam(fromX, fromY, toX, toY, '#facc15', onArrive, true);
  }

  // 5) Giant 135px 3D Red-and-Gold Carnival Star Mallet Smash!
  swingGiantMallet(targetX, targetY, isOk = true, onArrive = null) {
    if (!this.ctx) {
      if (onArrive) onArrive();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (onArrive) onArrive();
    };
    const m = {
      x: targetX,
      y: targetY,
      isOk,
      smashed: false,
      t: 0,
      dur: 0.30,
      onArrive: finish,
    };
    this._withSafety(this.mallets, m, 550, finish);
  }

  screenShake(px = 7) {
    const shell = document.querySelector('.app-shell');
    if (!shell || typeof shell.animate !== 'function') return;
    shell.animate(
      [
        { transform: 'translate(0, 0)' },
        { transform: `translate(${-px}px, ${px * 0.6}px)` },
        { transform: `translate(${px}px, ${-px * 0.6}px)` },
        { transform: `translate(${-px * 0.5}px, ${-px * 0.4}px)` },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 240, easing: 'ease-out' }
    );
  }

  screenFlash(color = 'rgba(253, 224, 71, 0.30)', maxLife = 0.28) {
    if (!this.ctx) return;
    this.flashes.push({ color, life: maxLife, maxLife });
  }

  // Spinning 3D Gold Coins arching into HUD Coin Counter!
  coinFountain(fromX, fromY, toX, toY, count = 6) {
    if (!this.ctx) return;
    for (let i = 0; i < count; i++) {
      this.coins.push({
        fromX: fromX + (Math.random() - 0.5) * 44,
        fromY: fromY + (Math.random() - 0.5) * 26,
        toX,
        toY,
        arc: 75 + Math.random() * 65,
        delay: i * 0.055,
        t: 0,
        dur: 0.52 + Math.random() * 0.14,
        spin: Math.random() * Math.PI * 2,
      });
    }
  }

  // Celebratory Sky Firework Rocket -> Dual-Ring Glitter Explosion!
  launchFirework(targetX, targetY, palette = ['#fde047', '#fb7185', '#38bdf8', '#c084fc', '#4ade80']) {
    if (!this.ctx) return;
    const startX = targetX + (Math.random() - 0.5) * 90;
    const startY = Math.min(this.h || window.innerHeight, targetY + 260);
    this.fireworks.push({
      fromX: startX,
      fromY: startY,
      toX: targetX,
      toY: targetY,
      t: 0,
      dur: 0.34,
      palette,
    });
  }

  magicDustBurst(x, y, count = 16) {
    if (!this.ctx) return;
    const colors = ['#67e8f9', '#f0abfc', '#fde047', '#ffffff', '#a5b4fc'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 24,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        gravity: -18,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
        color: colors[i % colors.length],
        star: true,
      });
    }
  }

  heartBurst(x, y, count = 12) {
    if (!this.ctx) return;
    const colors = ['#fb7185', '#f472b6', '#fda4af', '#fde047', '#e879f9'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const spd = 90 + Math.random() * 150;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        gravity: -40,
        size: 11 + Math.random() * 7,
        rot: (Math.random() - 0.5) * 0.4,
        vrot: (Math.random() - 0.5) * 2,
        life: 0.95 + Math.random() * 0.4,
        maxLife: 1.35,
        color: colors[i % colors.length],
        heart: true,
      });
    }
  }

  meteorShower(count = 12) {
    if (!this.ctx) return;
    const w = this.w || window.innerWidth;
    const h = this.h || window.innerHeight;
    const colors = ['#fde047', '#38bdf8', '#f472b6', '#c084fc', '#4ade80'];
    for (let i = 0; i < count; i++) {
      this.meteors.push({
        x: Math.random() * w * 1.15 - w * 0.1,
        y: -30 - Math.random() * 180,
        vx: 460 + Math.random() * 320,
        vy: 520 + Math.random() * 340,
        len: 85 + Math.random() * 75,
        size: 5 + Math.random() * 4.5,
        delay: i * 0.045,
        life: 0.72 + Math.random() * 0.28,
        maxLife: 1.0,
        color: colors[i % colors.length],
      });
    }
  }

  waterSplashBurst(x, y, count = 20) {
    if (!this.ctx) return;
    this.multiRipple(x, y, ['#38bdf8', '#bae6fd', '#ffffff']);
    const colors = ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff', '#2dd4bf'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.85;
      const spd = 135 + Math.random() * 235;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        gravity: 480,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        color: colors[i % colors.length],
        glossyOrb: true,
      });
    }
  }

  emberRiseBurst(x, y, count = 22) {
    if (!this.ctx) return;
    this.shockwave(x, y, '#fb923c', 82);
    const colors = ['#fde047', '#fb923c', '#f97316', '#fef08a', '#fb7185'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const spd = 75 + Math.random() * 165;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        gravity: -65,
        size: 5.5 + Math.random() * 5.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 7,
        life: 0.68 + Math.random() * 0.42,
        maxLife: 1.1,
        color: colors[i % colors.length],
        star: i % 2 === 0,
        glossyOrb: i % 2 === 1,
      });
    }
  }

  comboSupernova(combo, x, y) {
    if (!this.ctx || combo < 2) return;
    if (combo >= 7) {
      this.screenFlash('rgba(250, 204, 21, 0.34)', 0.34);
      this.multiRipple(x, y, ['#facc15', '#fb7185', '#38bdf8', '#c084fc']);
      this.meteorShower(12);
      this.launchFirework(this.w * 0.24, this.h * 0.24);
      this.launchFirework(this.w * 0.76, this.h * 0.24);
      this.launchFirework(this.w * 0.50, this.h * 0.18);
      this.confettiBurst(x, y, 56);
    } else if (combo >= 5) {
      this.screenFlash('rgba(192, 132, 252, 0.28)', 0.28);
      this.multiRipple(x, y, ['#c084fc', '#38bdf8', '#fde047']);
      this.meteorShower(8);
      this.launchFirework(this.w * 0.30, this.h * 0.26);
      this.launchFirework(this.w * 0.70, this.h * 0.26);
      this.confettiBurst(x, y, 42);
    } else if (combo >= 3) {
      this.screenFlash('rgba(56, 189, 248, 0.22)', 0.24);
      this.multiRipple(x, y, ['#38bdf8', '#fde047', '#4ade80']);
      this.confettiBurst(x, y, 30);
    } else {
      this.magicDustBurst(x, y, 16);
    }
  }

  drawHeart(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.32);
    ctx.bezierCurveTo(-s * 0.6, -s * 0.12, -s * 0.55, -s * 0.65, 0, -s * 0.22);
    ctx.bezierCurveTo(s * 0.55, -s * 0.65, s * 0.6, -s * 0.12, 0, s * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
    ctx.restore();
  }

  drawStar(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawGiantArrow(ctx, x, y, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Crimson tail feathers
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(-68, -16);
    ctx.lineTo(-54, 0);
    ctx.lineTo(-68, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thick Golden-Wood Shaft
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-52, -4.5, 82, 9, 4);
    ctx.fill();
    ctx.stroke();

    // Giant Gleaming Golden Broadhead Tip
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(18, -17);
    ctx.lineTo(24, 0);
    ctx.lineTo(18, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White shine on arrowhead
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(22, -10);
    ctx.lineTo(26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawGiantGoldenKey(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Shaft & Teeth
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#783509';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-6, -6, 48, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(22, 4, 8, 13);
    ctx.strokeRect(22, 4, 8, 13);
    ctx.fillRect(33, 4, 8, 16);
    ctx.strokeRect(33, 4, 8, 16);
    // Ornate Bow Ring + Ruby Gem
    ctx.beginPath();
    ctx.arc(-16, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-16, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e11d48';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  drawGiantCarnivalMallet(ctx, pivotX, pivotY, angleRad) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angleRad);
    // Handle extending left-up from pivot
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-88, -9, 86, 18, 8);
    ctx.fill();
    ctx.stroke();

    // Giant Red & Gold Barrel Head centered around (-92, 0)
    ctx.save();
    ctx.translate(-94, 0);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-28, -46, 56, 92, 16);
    ctx.fill();
    ctx.stroke();

    // Yellow Cushioned Strike Ends (Top & Bottom)
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -46, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 46, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Center Star Emblem
    ctx.fillStyle = '#fef08a';
    this.drawStar(ctx, 0, 0, 16, -0.3);
    ctx.restore();
    ctx.restore();
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTime) * 0.001);
    this.lastTime = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // 1) Flying Arrows, Golden Keys & Giant Snacks/Potions
    for (let i = this.darts.length - 1; i >= 0; i--) {
      const d = this.darts[i];
      d.t += dt / d.dur;
      const p = Math.min(1, d.t);
      const arc = d.arcHeight || 60;
      const x = d.fromX + (d.toX - d.fromX) * p;
      const y = d.fromY + (d.toY - d.fromY) * p - Math.sin(p * Math.PI) * arc;
      // Exact instantaneous tangent angle along parabola
      const dx = d.toX - d.fromX;
      const dy = (d.toY - d.fromY) - Math.cos(p * Math.PI) * Math.PI * arc;
      const ang = Math.atan2(dy, dx);

      // Bold Glowing Ribbon Trail
      ctx.save();
      ctx.strokeStyle = d.trailColor || 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = d.kind === 'arrow' ? 10 : 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(ang) * 58, y - Math.sin(ang) * 58);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      if (d.kind === 'arrow') {
        this.drawGiantArrow(ctx, x, y, ang);
      } else if (d.kind === 'key') {
        const spin = p > 0.78 ? ((p - 0.78) / 0.22) * (Math.PI / 2) : Math.sin(p * Math.PI * 2) * 0.2;
        this.drawGiantGoldenKey(ctx, x, y, spin);
      } else {
        ctx.save();
        ctx.translate(x, y);
        const scale = 1 + Math.sin(p * Math.PI) * 0.22;
        ctx.scale(scale, scale);
        ctx.rotate(Math.sin(p * Math.PI * 3) * 0.26);
        if (d.kind === 'treat') {
          // 3D Glazed Gourmet Donut Projectile
          ctx.beginPath();
          ctx.arc(0, 3, 24, 0, Math.PI * 2);
          ctx.fillStyle = '#d97706';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, 23, 0, Math.PI * 2);
          ctx.fillStyle = '#fb7185';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fillStyle = '#fffbeb';
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-14, -12, 6, 3);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(9, -9, 6, 3);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(-8, 11, 6, 3);
        } else if (d.kind === 'potion') {
          // 3D Glowing Alchemist Flask Projectile
          ctx.beginPath();
          ctx.arc(0, 4, 22, 0, Math.PI * 2);
          ctx.fillStyle = '#a855f7';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#e9d5ff';
          ctx.stroke();
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-7, -25, 14, 8);
          ctx.beginPath();
          ctx.arc(-7, -2, 5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fill();
        } else {
          // 3D Radiant Starlight Comet Orb
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.fill();
          ctx.fillStyle = '#fde047';
          this.drawStar(ctx, 0, 0, 18, p * 4);
        }
        ctx.restore();
      }

      if (p >= 1) {
        const cb = d.onArrive;
        this.darts.splice(i, 1);
        this.shockwave(d.toX, d.toY, '#fde047', 115);
        this.confettiBurst(d.toX, d.toY, 28);
        if (cb) cb();
      }
    }

    // 2) Real Cast-&-Reel Fishing Lines + Bobber + Caught Big Fish!
    for (let i = this.fishingCasts.length - 1; i >= 0; i--) {
      const fc = this.fishingCasts[i];
      fc.t += dt / fc.dur;
      const p = Math.min(1, fc.t);
      let bx;
      let by;
      let caught = false;
      if (p < 0.42) {
        const k = p / 0.42;
        bx = fc.rodX + (fc.fishX - fc.rodX) * k;
        by = fc.rodY + (fc.fishY - fc.rodY) * k - Math.sin(k * Math.PI) * 45;
      } else {
        caught = true;
        if (!fc.splashed) {
          fc.splashed = true;
          this.multiRipple(fc.fishX, fc.fishY, ['#38bdf8', '#ffffff', '#bae6fd']);
          this.emojiBurst(fc.fishX, fc.fishY, ['#38bdf8', '#bae6fd', '#ffffff'], 12, false);
        }
        const k = (p - 0.42) / 0.58;
        bx = fc.fishX + (fc.rodX - fc.fishX) * k;
        by = fc.fishY + (fc.rodY - fc.fishY) * k - Math.sin(k * Math.PI) * 65;
      }

      // Taut Fishing Line from Rod Tip to Bobber
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(fc.rodX, fc.rodY);
      ctx.quadraticCurveTo((fc.rodX + bx) / 2, Math.min(fc.rodY, by) - 18, bx, by);
      ctx.stroke();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Red & White 3D Bobber
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx, by, 13, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();

      // Big Wriggling Caught 3D Fish Dangling Below Bobber!
      if (caught) {
        ctx.save();
        ctx.translate(bx, by + 28);
        ctx.rotate(Math.sin(p * 32) * 0.32 - Math.PI / 2);
        ctx.fillStyle = fc.fishColor || '#fb923c';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(-42, -14);
        ctx.lineTo(-42, 14);
        ctx.closePath();
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(14, -4, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(15, -4, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      if (p >= 1) {
        const cb = fc.onArrive;
        this.fishingCasts.splice(i, 1);
        this.confettiBurst(fc.rodX, fc.rodY, 26);
        if (cb) cb();
      }
    }

    // 3) Full-Stage UFO Plasma Laser Beams & Thunder Hammer Lightning Bolts!
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.t += dt / b.dur;
      const p = Math.min(1, b.t);
      const alpha = p < 0.7 ? 1 : (1 - (p - 0.7) / 0.3);

      if (!b.impacted && p >= 0.25) {
        b.impacted = true;
        this.shockwave(b.toX, b.toY, b.color, 125);
        this.confettiBurst(b.toX, b.toY, 28);
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (b.isLightning) {
        // Jagged 6-segment Thunder Bolt
        const pts = [{ x: b.fromX, y: b.fromY }];
        const segs = 6;
        for (let s = 1; s < segs; s++) {
          const r = s / segs;
          const jitter = (s % 2 === 0 ? 1 : -1) * (18 + Math.sin(now * 0.08 + s) * 8);
          pts.push({
            x: b.fromX + (b.toX - b.fromX) * r + jitter,
            y: b.fromY + (b.toY - b.fromY) * r,
          });
        }
        pts.push({ x: b.toX, y: b.toY });

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 30;
        ctx.beginPath();
        pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 13;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.stroke();
      } else {
        // Thick Multi-Core UFO Plasma Cannon Beam
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 24;
        ctx.lineWidth = 28 * (1.1 - p * 0.3);
        ctx.beginPath();
        ctx.moveTo(b.fromX, b.fromY);
        ctx.lineTo(b.toX, b.toY);
        ctx.stroke();

        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 14;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Glowing Muzzle & Impact Flares
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.fromX, b.fromY, 18, 0, Math.PI * 2);
        ctx.arc(b.toX, b.toY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (p >= 1) {
        const cb = b.onArrive;
        this.beams.splice(i, 1);
        if (cb) cb();
      }
    }

    // 4) Giant Carnival Star Mallet Smash!
    for (let i = this.mallets.length - 1; i >= 0; i--) {
      const m = this.mallets[i];
      m.t += dt / m.dur;
      const p = Math.min(1, m.t);
      let ang;
      if (p < 0.48) {
        // Fast overhead smash down!
        const k = p / 0.48;
        ang = 1.15 - k * 1.18;
      } else {
        if (!m.smashed) {
          m.smashed = true;
          this.shockwave(m.x, m.y, m.isOk ? '#fde047' : '#fb7185', 115);
          this.floatText(m.x, m.y - 42, m.isOk ? '咚！命中！' : '咚！', m.isOk ? '#f59e0b' : '#fb7185');
        }
        const k = (p - 0.48) / 0.52;
        ang = -0.03 + k * 0.35;
      }
      this.drawGiantCarnivalMallet(ctx, m.x + 86, m.y - 6, ang);

      if (p >= 1) {
        const cb = m.onArrive;
        this.mallets.splice(i, 1);
        if (cb) cb();
      }
    }

    // Shockwave Rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) { this.rings.splice(i, 1); continue; }
      const p = 1 - r.life / r.maxLife;
      const rad = 12 + (r.maxR - 12) * p;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - p;
      ctx.lineWidth = 6 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Radial Screen Flash Overlays
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life -= dt;
      if (f.life <= 0) { this.flashes.splice(i, 1); continue; }
      const alpha = f.life / f.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(this.w * 0.5, this.h * 0.45, 40, this.w * 0.5, this.h * 0.45, Math.max(this.w, this.h) * 0.72);
      grad.addColorStop(0, f.color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }

    // Celebratory Firework Rockets
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.t += dt / fw.dur;
      const p = Math.min(1, fw.t);
      const ease = 1 - Math.pow(1 - p, 2);
      const x = fw.fromX + (fw.toX - fw.fromX) * ease;
      const y = fw.fromY + (fw.toY - fw.fromY) * ease;
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (fw.toX - fw.fromX) * 0.14, y + 26);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p >= 1) {
        this.fireworks.splice(i, 1);
        this.shockwave(fw.toX, fw.toY, fw.palette[0], 110);
        for (let k = 0; k < 26; k++) {
          const ang = (Math.PI * 2 * k) / 26;
          const spd = (k % 2 === 0 ? 220 : 125) + Math.random() * 45;
          this.particles.push({
            x: fw.toX,
            y: fw.toY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            gravity: 210,
            size: k % 2 === 0 ? 9 : 6,
            rot: ang,
            vrot: (Math.random() - 0.5) * 9,
            life: 0.72 + Math.random() * 0.35,
            maxLife: 1.05,
            color: fw.palette[k % fw.palette.length],
            star: k % 2 === 0,
            glossyOrb: k % 2 === 1,
          });
        }
      }
    }

    // Diagonal Shooting Star Meteor Shower
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (m.delay > 0) { m.delay -= dt; continue; }
      m.life -= dt;
      if (m.life <= 0) { this.meteors.splice(i, 1); continue; }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const spd = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / spd) * m.len;
      const ty = m.y - (m.vy / spd) * m.len;
      const alpha = Math.min(1, m.life * 2.1);
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, m.color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.size * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this.drawStar(ctx, m.x, m.y, m.size * 1.35, now * 0.008);
      ctx.restore();
    }

    // Flying 3D Spinning Gold Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (c.delay > 0) { c.delay -= dt; continue; }
      c.t += dt / c.dur;
      const p = Math.min(1, c.t);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const x = c.fromX + (c.toX - c.fromX) * ease;
      const y = c.fromY + (c.toY - c.fromY) * ease - Math.sin(p * Math.PI) * c.arc;
      c.spin += dt * 15;
      const scaleX = Math.max(0.22, Math.abs(Math.cos(c.spin)));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scaleX, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#b45309';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.restore();
      if (p >= 1) {
        this.coins.splice(i, 1);
        this.shockwave(c.toX, c.toY, '#facc15', 34);
      }
    }

    // Confetti, 3D Glossy Orbs, Hearts & Star Flares
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += (p.gravity !== undefined ? p.gravity : 520) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      if (p.heart) {
        ctx.fillStyle = p.color;
        this.drawHeart(ctx, p.x, p.y, p.size, p.rot);
      } else if (p.glossyOrb) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.22, p.y - p.size * 0.24, p.size * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        if (p.star) {
          this.drawStar(ctx, p.x, p.y, p.size * 0.88, p.rot);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
      }
      ctx.restore();
    }

    // Floating Arcade Text
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) { this.texts.splice(i, 1); continue; }
      t.y += t.vy * dt;
      t.vy *= 0.94;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.life * 1.8);
      ctx.font = '900 26px "Nunito", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

module.exports = { FXEngine };

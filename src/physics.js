export const WORLD_HEIGHT = 900;
export const VIEWPORT_WIDTH = 1600;
export const R_SMALL = 22;
export const R_LARGE = 36;

/**
 * Encapsulates level simulation state and deterministic 60Hz physics.
 */
export class GameSimulation {
  constructor(level, sound, callbacks) {
    this.level = level;
    this.sound = sound;
    this.callbacks = callbacks; // { onHudUpdate, onToast, onLevelComplete, onGameOver }

    this.lives = 3;
    this.score = 0;
    this.elapsedMs = 0;
    this.ringsCollected = 0;
    this.totalRings = level.rings.length;
    this.gateOpen = this.totalRings === 0;
    this.gateOpenProgress = this.gateOpen ? 1 : 0;

    this.respawn = { x: level.spawn.x, y: level.spawn.y, inflated: false };

    this.ball = {
      x: level.spawn.x,
      y: level.spawn.y,
      vx: 0,
      vy: 0,
      r: R_SMALL,
      targetR: R_SMALL,
      inflated: false,
      rotation: 0,
      squashX: 1,
      squashY: 1,
      coyoteTimer: 0,
      trail: [],
    };

    this.rings = level.rings.map((r) => ({ ...r, collected: false, pulse: Math.random() * Math.PI * 2 }));
    this.checkpoints = level.checkpoints.map((cp) => ({ ...cp, active: false }));
    this.bouncePads = level.bouncePads.map((bp) => ({ ...bp, compress: 0 }));
    this.particles = [];
    this.floatingTexts = [];

    this.cameraX = 0;
    this.popTimer = 0;
    this.finished = false;
    this.updateCamera(1);
  }

  step(dt, input) {
    if (this.finished) return;

    this.elapsedMs += dt * 1000;

    // Gate slide animation
    if (this.gateOpen && this.gateOpenProgress < 1) {
      this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 2.2);
    }

    // Update bounce pad spring recovery
    for (const bp of this.bouncePads) {
      if (bp.compress > 0) bp.compress = Math.max(0, bp.compress - dt * 5);
    }

    // Update particles & floating texts
    this.updateParticles(dt);

    // Handle spike pop respawn delay
    if (this.popTimer > 0) {
      this.popTimer -= dt;
      if (this.popTimer <= 0) {
        if (this.lives <= 0) {
          this.finished = true;
          this.sound.playGameOver();
          this.callbacks.onGameOver();
          return;
        }
        this.respawnBall();
      }
      this.updateCamera(dt * 4);
      return;
    }

    const b = this.ball;

    // Smooth radius transition when inflating/deflating
    b.r += (b.targetR - b.r) * Math.min(1, dt * 12);

    // Physics parameters based on inflation state
    const gravity = b.inflated ? 1080 : 1550;
    const maxVx = b.inflated ? 360 : 440;
    const accel = b.inflated ? 1850 : 2400;
    const jumpVy = b.inflated ? -670 : -695;
    const restitution = b.inflated ? 0.52 : 0.38;

    // Horizontal input
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      b.vx += moveDir * accel * dt;
      if (Math.abs(b.vx) > maxVx) b.vx = Math.sign(b.vx) * maxVx;
    } else {
      const drag = Math.pow(0.0012, dt);
      b.vx *= drag;
      if (Math.abs(b.vx) < 8) b.vx = 0;
    }

    // Gravity
    b.vy += gravity * dt;
    if (b.vy > 1250) b.vy = 1250;

    // Integrate position
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rotation += (b.vx * dt) / Math.max(16, b.r);

    // Squash & stretch recovery
    b.squashX += (1 - b.squashX) * Math.min(1, dt * 14);
    b.squashY += (1 - b.squashY) * Math.min(1, dt * 14);

    // Coyote timer decay
    if (b.coyoteTimer > 0) b.coyoteTimer -= dt;

    // Level horizontal bounds
    if (b.x - b.r < 0) {
      b.x = b.r;
      b.vx = Math.abs(b.vx) * 0.4;
    } else if (b.x + b.r > this.level.width) {
      b.x = this.level.width - b.r;
      b.vx = -Math.abs(b.vx) * 0.4;
    }

    // Ceiling bound
    if (b.y - b.r < 0) {
      b.y = b.r;
      b.vy = Math.abs(b.vy) * 0.3;
    }

    // Platform collisions (Circle vs AABB)
    let grounded = false;
    for (const p of this.level.platforms) {
      const closestX = Math.max(p.x, Math.min(b.x, p.x + p.w));
      const closestY = Math.max(p.y, Math.min(b.y, p.y + p.h));
      const dx = b.x - closestX;
      const dy = b.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < b.r * b.r) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = b.r - dist;

        b.x += nx * overlap;
        b.y += ny * overlap;

        // Project velocity onto collision normal
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          if (ny < -0.55) {
            grounded = true;
            b.coyoteTimer = 0.1;
            if (Math.abs(vn) > 160) {
              b.squashX = 1.24;
              b.squashY = 0.78;
              this.sound.playBounce(Math.min(1, Math.abs(vn) / 700));
              b.vy = -vn * restitution;
            } else {
              b.vy = 0;
            }
          } else if (ny > 0.55) {
            b.vy = -vn * 0.25;
            b.squashX = 1.15;
            b.squashY = 0.85;
          } else {
            b.vx = -vn * 0.35 * nx;
            if (Math.abs(vn) > 140) {
              b.squashX = 0.82;
              b.squashY = 1.18;
              this.sound.playBounce(0.35);
            }
          }
        }
      }
    }

    // Jump input (coyote-time enabled)
    if (input.jump && (grounded || b.coyoteTimer > 0)) {
      b.vy = jumpVy;
      b.coyoteTimer = 0;
      b.squashX = 0.82;
      b.squashY = 1.22;
      this.sound.playJump();
    }

    // Bounce pads
    for (const bp of this.bouncePads) {
      if (
        b.x + b.r * 0.7 > bp.x &&
        b.x - b.r * 0.7 < bp.x + bp.w &&
        b.y + b.r >= bp.y &&
        b.y + b.r <= bp.y + bp.h + 18 &&
        b.vy >= -80
      ) {
        b.y = bp.y - b.r;
        b.vy = b.inflated ? -980 : -1050;
        b.squashX = 0.74;
        b.squashY = 1.32;
        bp.compress = 1;
        this.sound.playSpring();
        this.spawnParticles(bp.x + bp.w / 2, bp.y, '#ffba27', 10);
      }
    }

    // Blue Pump Blocks
    for (const pump of this.level.pumps) {
      if (
        b.x + b.r > pump.x &&
        b.x - b.r < pump.x + pump.w &&
        b.y + b.r > pump.y &&
        b.y - b.r < pump.y + pump.h
      ) {
        if (pump.type === 'inflate' && !b.inflated) {
          b.inflated = true;
          b.targetR = R_LARGE;
          this.sound.playPump(true);
          this.spawnParticles(pump.x + pump.w / 2, pump.y, '#6be5ff', 14);
          this.callbacks.onToast('INFLATED! HIGH BUOYANCY');
        } else if (pump.type === 'deflate' && b.inflated) {
          b.inflated = false;
          b.targetR = R_SMALL;
          this.sound.playPump(false);
          this.spawnParticles(pump.x + pump.w / 2, pump.y, '#00a8e8', 14);
          this.callbacks.onToast('DEFLATED! COMPACT SIZE');
        }
      }
    }

    // Golden Rings
    for (const ring of this.rings) {
      ring.pulse += dt * 4;
      if (ring.collected) continue;
      const dx = b.x - ring.x;
      const dy = b.y - ring.y;
      const hitDist = b.r + 36;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        ring.collected = true;
        this.ringsCollected += 1;
        this.score += 500;
        this.sound.playRing();
        this.spawnParticles(ring.x, ring.y, '#ffd700', 14);
        this.floatingTexts.push({ x: ring.x, y: ring.y - 30, text: '+500', life: 1.0 });

        if (this.ringsCollected >= this.totalRings && !this.gateOpen) {
          this.gateOpen = true;
          this.sound.playGateOpen();
          this.callbacks.onToast('ALL RINGS COLLECTED • EXIT OPEN!');
        }
        this.callbacks.onHudUpdate();
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.active) continue;
      const cx = cp.x;
      const cy = cp.y - 48;
      const dx = b.x - cx;
      const dy = b.y - cy;
      if (dx * dx + dy * dy <= (b.r + 30) * (b.r + 30)) {
        cp.active = true;
        this.respawn = { x: cp.x, y: cp.y - 50, inflated: b.inflated };
        this.sound.playCheckpoint();
        this.spawnParticles(cx, cy, '#4edea3', 16);
        this.callbacks.onToast('CHECKPOINT SAVED!');
      }
    }

    // Gunmetal Spikes (forgiving hitbox)
    for (const sp of this.level.spikes) {
      const sx1 = sp.x + 8;
      const sx2 = sp.x + sp.w - 8;
      const sy1 = sp.y + 10;
      const sy2 = sp.y + sp.h;
      if (b.x + b.r * 0.78 > sx1 && b.x - b.r * 0.78 < sx2 && b.y + b.r * 0.78 > sy1 && b.y - b.r * 0.78 < sy2) {
        this.triggerSpikePop();
        return;
      }
    }

    // Fall out of world safety
    if (b.y - b.r > WORLD_HEIGHT + 80) {
      this.triggerSpikePop();
      return;
    }

    // Exit Gate Entry
    if (this.gateOpen) {
      const g = this.level.gate;
      if (
        b.x > g.x + 25 &&
        b.x < g.x + g.w - 25 &&
        b.y + b.r > g.y + 40 &&
        b.y - b.r < g.y + g.h
      ) {
        this.finished = true;
        this.sound.playLevelComplete();
        this.callbacks.onLevelComplete({
          ringsCollected: this.ringsCollected,
          totalRings: this.totalRings,
          elapsedMs: this.elapsedMs,
          livesRemaining: this.lives,
          ringScore: this.score,
        });
        return;
      }
    }

    // Motion trail update
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 170) {
      b.trail.push({ x: b.x, y: b.y, r: b.r * 0.85, alpha: 0.45 });
      if (b.trail.length > 10) b.trail.shift();
    }
    for (let i = b.trail.length - 1; i >= 0; i--) {
      b.trail[i].alpha -= dt * 2.4;
      if (b.trail[i].alpha <= 0) b.trail.splice(i, 1);
    }

    this.updateCamera(dt * 7);
  }

  triggerSpikePop() {
    if (this.popTimer > 0) return;
    this.lives = Math.max(0, this.lives - 1);
    this.popTimer = 0.85;
    this.sound.playSpikePop();
    this.spawnParticles(this.ball.x, this.ball.y, '#e60000', 22);
    this.spawnParticles(this.ball.x, this.ball.y, '#ffdad4', 10);
    this.callbacks.onHudUpdate();
  }

  respawnBall() {
    const b = this.ball;
    b.x = this.respawn.x;
    b.y = this.respawn.y;
    b.vx = 0;
    b.vy = 0;
    b.inflated = this.respawn.inflated;
    b.r = b.inflated ? R_LARGE : R_SMALL;
    b.targetR = b.r;
    b.squashX = 1;
    b.squashY = 1;
    b.trail = [];
  }

  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 90 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        r: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 450 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 55 * dt;
      ft.life -= dt * 1.1;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  updateCamera(lerpFactor) {
    const targetX = Math.max(
      0,
      Math.min(this.level.width - VIEWPORT_WIDTH, this.ball.x - VIEWPORT_WIDTH * 0.38)
    );
    this.cameraX += (targetX - this.cameraX) * Math.min(1, lerpFactor);
  }
}

import { VIEWPORT_WIDTH, WORLD_HEIGHT } from './physics.js';

/**
 * Renders the 16:9 game world matching the Stitch SVG palette and materials.
 */
export function renderGame(ctx, sim) {
  const camX = sim.cameraX;

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  skyGrad.addColorStop(0, '#4ea8de');
  skyGrad.addColorStop(0.45, '#72c0e8');
  skyGrad.addColorStop(0.75, '#93d5ed');
  skyGrad.addColorStop(1, '#c1ebfa');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEWPORT_WIDTH, WORLD_HEIGHT);

  // 2. Parallax Clouds
  drawClouds(ctx, camX * 0.15);

  // 3. Parallax Mountains (Far Layer)
  drawMountains(ctx, camX * 0.25);

  // 4. Parallax Emerald Hills (Near Layer)
  drawNearHills(ctx, camX * 0.45);

  ctx.save();
  ctx.translate(-camX, 0);

  // 5. Gunmetal Spikes
  for (const sp of sim.level.spikes) {
    drawSpikes(ctx, sp);
  }

  // 6. Terracotta Brick Platforms
  for (const p of sim.level.platforms) {
    drawBrickPlatform(ctx, p);
  }

  // 7. Blue Pump Blocks
  for (const pump of sim.level.pumps) {
    drawPumpBlock(ctx, pump);
  }

  // 8. Yellow Bounce Pads
  for (const bp of sim.bouncePads) {
    drawBouncePad(ctx, bp);
  }

  // 9. Checkpoints
  for (const cp of sim.checkpoints) {
    drawCheckpoint(ctx, cp);
  }

  // 10. Exit Gate
  drawExitGate(ctx, sim.level.gate, sim.gateOpen, sim.gateOpenProgress);

  // 11. Golden Rings (Back half)
  for (const ring of sim.rings) {
    drawRingHalf(ctx, ring, 'back');
  }

  // 12. Ball Motion Trail & Glossy Red Ball
  if (sim.popTimer <= 0) {
    drawTrail(ctx, sim.ball);
    drawRedBall(ctx, sim.ball);
  }

  // 13. Golden Rings (Front half for 3D pass-through depth)
  for (const ring of sim.rings) {
    drawRingHalf(ctx, ring, 'front');
  }

  // 14. Particles & Floating +500 Feedback
  drawParticles(ctx, sim.particles);
  drawFloatingTexts(ctx, sim.floatingTexts);

  ctx.restore();
}

function drawClouds(ctx, offsetX) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  const span = 1800;
  const baseClouds = [
    { x: 180, y: 140, s: 1.0 },
    { x: 560, y: 95, s: 0.8 },
    { x: 1020, y: 150, s: 1.15 },
    { x: 1450, y: 105, s: 0.85 },
  ];
  for (let rep = -1; rep <= 1; rep++) {
    for (const c of baseClouds) {
      const cx = ((c.x - (offsetX % span)) + span * 2) % span - 100 + rep * span;
      if (cx < -250 || cx > VIEWPORT_WIDTH + 250) continue;
      ctx.save();
      ctx.translate(cx, c.y);
      ctx.scale(c.s, c.s);
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.arc(36, -12, 40, 0, Math.PI * 2);
      ctx.arc(80, -4, 34, 0, Math.PI * 2);
      ctx.arc(110, 10, 24, 0, Math.PI * 2);
      ctx.arc(-28, 12, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawMountains(ctx, offsetX) {
  const grad = ctx.createLinearGradient(0, 380, 0, WORLD_HEIGHT);
  grad.addColorStop(0, 'rgba(72, 149, 239, 0.5)');
  grad.addColorStop(1, 'rgba(67, 97, 238, 0.8)');
  ctx.fillStyle = grad;

  const span = 1600;
  const shift = -(offsetX % span);
  for (let rep = 0; rep <= 1; rep++) {
    const ox = shift + rep * span;
    ctx.beginPath();
    ctx.moveTo(ox, 650);
    ctx.lineTo(ox + 180, 480);
    ctx.lineTo(ox + 360, 650);
    ctx.lineTo(ox + 540, 430);
    ctx.lineTo(ox + 740, 650);
    ctx.lineTo(ox + 1000, 390);
    ctx.lineTo(ox + 1260, 650);
    ctx.lineTo(ox + 1460, 490);
    ctx.lineTo(ox + 1600, 650);
    ctx.lineTo(ox + 1600, WORLD_HEIGHT);
    ctx.lineTo(ox, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
}

function drawNearHills(ctx, offsetX) {
  const grad = ctx.createLinearGradient(0, 560, 0, WORLD_HEIGHT);
  grad.addColorStop(0, 'rgba(42, 157, 143, 0.85)');
  grad.addColorStop(1, '#1b4332');
  ctx.fillStyle = grad;

  const span = 1600;
  const shift = -(offsetX % span);
  for (let rep = 0; rep <= 1; rep++) {
    const ox = shift + rep * span;
    ctx.beginPath();
    ctx.moveTo(ox, 700);
    ctx.quadraticCurveTo(ox + 260, 550, ox + 520, 670);
    ctx.quadraticCurveTo(ox + 820, 770, ox + 1080, 650);
    ctx.quadraticCurveTo(ox + 1360, 540, ox + 1600, 690);
    ctx.lineTo(ox + 1600, WORLD_HEIGHT);
    ctx.lineTo(ox, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBrickPlatform(ctx, p) {
  // Base darker mortar/edge
  const edgeGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  edgeGrad.addColorStop(0, '#b22222');
  edgeGrad.addColorStop(1, '#5c1111');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(p.x, p.y, p.w, p.h);

  // Top terracotta band
  const topH = Math.min(70, p.h);
  const topGrad = ctx.createLinearGradient(0, p.y, 0, p.y + topH);
  topGrad.addColorStop(0, '#d94b4b');
  topGrad.addColorStop(1, '#b22222');
  ctx.fillStyle = topGrad;
  ctx.fillRect(p.x, p.y, p.w, topH);

  // Specular top rim
  ctx.fillStyle = 'rgba(255, 123, 114, 0.65)';
  ctx.fillRect(p.x, p.y, p.w, 5);

  // Mortar lines
  ctx.strokeStyle = '#5c1111';
  ctx.lineWidth = 3;
  const rowH = 36;
  ctx.beginPath();
  for (let y = p.y + rowH; y < p.y + p.h; y += rowH) {
    ctx.moveTo(p.x, y);
    ctx.lineTo(p.x + p.w, y);
  }
  const brickW = 90;
  for (let row = 0; row * rowH < p.h; row++) {
    const y1 = p.y + row * rowH;
    const y2 = Math.min(p.y + p.h, y1 + rowH);
    const offset = (row % 2) * (brickW / 2);
    for (let x = p.x + brickW - offset; x < p.x + p.w - 6; x += brickW) {
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
    }
  }
  ctx.stroke();

  // Outer crisp border
  ctx.strokeStyle = '#410000';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
}

function drawSpikes(ctx, sp) {
  // Caution dark pit backdrop
  ctx.fillStyle = '#131b2e';
  ctx.fillRect(sp.x, sp.y + 12, sp.w, sp.h + 45);

  // Red caution stripe at base
  ctx.fillStyle = 'rgba(230, 0, 0, 0.8)';
  ctx.fillRect(sp.x, sp.y + sp.h - 6, sp.w, 10);

  const toothW = 36;
  const count = Math.max(1, Math.floor(sp.w / toothW));
  const actualW = sp.w / count;

  for (let i = 0; i < count; i++) {
    const x1 = sp.x + i * actualW;
    const xMid = x1 + actualW / 2;
    const x2 = x1 + actualW;
    const yTip = sp.y;
    const yBase = sp.y + sp.h - 4;

    ctx.fillStyle = '#4a4e54';
    ctx.beginPath();
    ctx.moveTo(x1, yBase);
    ctx.lineTo(xMid, yTip);
    ctx.lineTo(x2, yBase);
    ctx.closePath();
    ctx.fill();

    // Glint highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(xMid, yTip + 2);
    ctx.lineTo(xMid - actualW * 0.18, yTip + 22);
    ctx.stroke();
  }
}

function drawPumpBlock(ctx, pump) {
  const isInflate = pump.type === 'inflate';
  ctx.save();
  ctx.translate(pump.x, pump.y);

  // Outer glow
  ctx.shadowColor = isInflate ? '#00a8e8' : '#4edea3';
  ctx.shadowBlur = 14;

  // Main rounded block
  ctx.fillStyle = isInflate ? '#00a8e8' : '#0284c7';
  roundRect(ctx, 0, 0, pump.w, pump.h, 12);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Top gloss
  ctx.fillStyle = isInflate ? 'rgba(107, 229, 255, 0.65)' : 'rgba(125, 211, 252, 0.55)';
  roundRect(ctx, 3, 3, pump.w - 6, 18, 8);
  ctx.fill();

  // Bottom shadow lip
  ctx.fillStyle = '#005580';
  roundRect(ctx, 5, pump.h - 10, pump.w - 10, 7, 4);
  ctx.fill();

  // Directional Arrow (Up = Inflate, Down = Deflate)
  ctx.fillStyle = '#ffffff';
  const cx = pump.w / 2;
  const cy = pump.h / 2;
  ctx.beginPath();
  if (isInflate) {
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx - 13, cy + 2);
    ctx.lineTo(cx - 5, cy + 2);
    ctx.lineTo(cx - 5, cy + 14);
    ctx.lineTo(cx + 5, cy + 14);
    ctx.lineTo(cx + 5, cy + 2);
    ctx.lineTo(cx + 13, cy + 2);
  } else {
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx - 13, cy - 2);
    ctx.lineTo(cx - 5, cy - 2);
    ctx.lineTo(cx - 5, cy - 14);
    ctx.lineTo(cx + 5, cy - 14);
    ctx.lineTo(cx + 5, cy - 2);
    ctx.lineTo(cx + 13, cy - 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBouncePad(ctx, bp) {
  ctx.save();
  const offsetY = bp.compress * 6;
  ctx.translate(bp.x, bp.y + offsetY);

  // Spring coil underneath
  ctx.strokeStyle = '#2d3449';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, 14);
  ctx.lineTo(34, 8);
  ctx.lineTo(50, 14);
  ctx.lineTo(66, 8);
  ctx.lineTo(78, 14);
  ctx.stroke();

  // Yellow rubber pad
  ctx.fillStyle = '#ffba27';
  roundRect(ctx, 4, 0, bp.w - 8, 14, 7);
  ctx.fill();

  // Top highlight
  ctx.fillStyle = '#ffe7a0';
  roundRect(ctx, 8, 2, bp.w - 16, 5, 3);
  ctx.fill();

  // Rivets
  ctx.fillStyle = '#4d3500';
  [22, bp.w / 2, bp.w - 22].forEach((rx) => {
    ctx.beginPath();
    ctx.arc(rx, 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawCheckpoint(ctx, cp) {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Pedestal base
  ctx.fillStyle = '#2d3449';
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.lineTo(14, -12);
  ctx.lineTo(-14, -12);
  ctx.closePath();
  ctx.fill();

  // Energy beam when active
  if (cp.active) {
    ctx.fillStyle = 'rgba(78, 222, 163, 0.22)';
    ctx.fillRect(-5, -135, 10, 123);
    ctx.shadowColor = '#4edea3';
    ctx.shadowBlur = 18;
  }

  // Diamond Crystal
  const cy = -52;
  ctx.fillStyle = cp.active ? '#4edea3' : '#86948a';
  ctx.beginPath();
  ctx.moveTo(0, cy - 32);
  ctx.lineTo(22, cy);
  ctx.lineTo(0, cy + 32);
  ctx.lineTo(-22, cy);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;

  // Inner facet
  ctx.fillStyle = cp.active ? '#6ffbbe' : '#bbcabf';
  ctx.beginPath();
  ctx.moveTo(0, cy - 22);
  ctx.lineTo(14, cy);
  ctx.lineTo(0, cy + 22);
  ctx.lineTo(-14, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawExitGate(ctx, g, isOpen, openProgress) {
  ctx.save();
  ctx.translate(g.x, g.y);

  // Outer industrial frame
  ctx.fillStyle = '#171f33';
  ctx.strokeStyle = '#3c4a42';
  ctx.lineWidth = 4;
  roundRect(ctx, 0, 0, g.w, g.h, 10);
  ctx.fill();
  ctx.stroke();

  // Hazard stripe header
  ctx.fillStyle = '#ffba27';
  ctx.fillRect(10, 12, g.w - 20, 24);
  ctx.strokeStyle = '#171f33';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let sx = 18; sx < g.w - 14; sx += 24) {
    ctx.moveTo(sx, 12);
    ctx.lineTo(sx + 14, 36);
  }
  ctx.stroke();

  // Inner portal aperture
  const innerX = 14;
  const innerY = 44;
  const innerW = g.w - 28;
  const innerH = g.h - 52;

  ctx.fillStyle = isOpen ? '#003824' : '#0b1326';
  ctx.fillRect(innerX, innerY, innerW, innerH);

  if (isOpen) {
    ctx.save();
    ctx.shadowColor = '#4edea3';
    ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(78, 222, 163, 0.78)';
    ctx.fillRect(innerX, innerY, innerW * openProgress, innerH);
    ctx.restore();
  }

  // Sliding heavy metal door
  const doorW = innerW * (1 - openProgress * 0.85);
  if (doorW > 2) {
    ctx.fillStyle = '#2d3449';
    ctx.fillRect(innerX + innerW - doorW, innerY, doorW, innerH);
    ctx.strokeStyle = '#171f33';
    ctx.lineWidth = 3;
    ctx.strokeRect(innerX + innerW - doorW, innerY, doorW, innerH);
  }

  // Status LED
  ctx.fillStyle = isOpen ? '#4edea3' : '#e60000';
  ctx.shadowColor = isOpen ? '#4edea3' : '#e60000';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(g.w / 2, 24, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRingHalf(ctx, ring, pass) {
  ctx.save();
  ctx.translate(ring.x, ring.y);

  const rx = 24;
  const ry = 46;

  if (!ring.collected) {
    if (pass === 'back') {
      ctx.strokeStyle = '#b87d00';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
    } else {
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 14;
      const grad = ctx.createLinearGradient(0, -ry, 0, ry);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.5, '#ffb703');
      grad.addColorStop(1, '#fff8cc');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }
  } else {
    // Deflated bronze collected state
    if (pass === 'back') {
      ctx.strokeStyle = 'rgba(120, 85, 45, 0.5)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(155, 112, 62, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawTrail(ctx, ball) {
  for (const t of ball.trail) {
    ctx.fillStyle = `rgba(255, 123, 114, ${Math.max(0, t.alpha * 0.45)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRedBall(ctx, ball) {
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.scale(ball.squashX, ball.squashY);

  // Subtle drop aura
  ctx.shadowColor = 'rgba(82, 0, 0, 0.45)';
  ctx.shadowBlur = 12;

  // Glossy Crimson Radial Gradient
  const grad = ctx.createRadialGradient(-ball.r * 0.3, -ball.r * 0.35, ball.r * 0.08, 0, 0, ball.r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.18, '#ff7b72');
  grad.addColorStop(0.45, '#e60000');
  grad.addColorStop(0.85, '#990000');
  grad.addColorStop(1, '#520000');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Rotating subtle seam/rim detail for spin feedback
  ctx.save();
  ctx.rotate(ball.rotation);
  ctx.strokeStyle = 'rgba(255, 180, 168, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, ball.r * 0.68, 0.2, 1.35);
  ctx.stroke();
  ctx.restore();

  // Primary specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.save();
  ctx.translate(-ball.r * 0.32, -ball.r * 0.34);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, ball.r * 0.32, ball.r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, texts) {
  ctx.font = '700 22px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  for (const ft of texts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = '#171f33';
    roundRect(ctx, ft.x - 38, ft.y - 22, 76, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.fillText(ft.text, ft.x, ft.y - 1);
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

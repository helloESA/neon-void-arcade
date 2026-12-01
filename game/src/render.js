// NEON VOID — canvas drawing: starfield, vector sprites, HUD, banners and
// the title / game-over screens. Pure reading of the world; nothing here
// changes the simulation.

function drawScene(ctx, world) {
  ctx.save();
  if (world.shakeTimer > 0) {
    const magnitude = world.shakeTimer * 16;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawBackground(ctx, world);
  if (world.mode === 'title') {
    drawTitleScreen(ctx, world);
    ctx.restore();
    return;
  }
  drawPowerups(ctx, world);
  drawFormation(ctx, world);
  drawDivers(ctx, world);
  drawBullets(ctx, world);
  drawPlayerShip(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.mode === 'waveclear') {
    drawCenterBanner(ctx, 'WAVE ' + world.wave + ' CLEAR', 'GET READY');
  } else if (world.mode === 'playing' && world.bannerTimer > 0) {
    drawCenterBanner(ctx, 'WAVE ' + world.wave, '');
  }
  if (world.mode === 'gameover') drawGameOverScreen(ctx, world);
  if (world.paused) drawPauseOverlay(ctx);
  ctx.restore();
}

function setFont(ctx, size, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px "Courier New", monospace';
}

function formatScore(value) {
  return String(Math.floor(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  gradient.addColorStop(0, PALETTE.background);
  gradient.addColorStop(1, PALETTE.backgroundDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(-24, -24, FIELD_WIDTH + 48, FIELD_HEIGHT + 48);
  for (const star of world.stars) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.7 + star.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawShipShape(ctx, x, y, spreadActive) {
  ctx.save();
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(x, y - 21);
  ctx.lineTo(x + 10, y + 2);
  ctx.lineTo(x + 23, y + 16);
  ctx.lineTo(x + 8, y + 12);
  ctx.lineTo(x + 4, y + 20);
  ctx.lineTo(x - 4, y + 20);
  ctx.lineTo(x - 8, y + 12);
  ctx.lineTo(x - 23, y + 16);
  ctx.lineTo(x - 10, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(x, y - 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (spreadActive) {
    ctx.fillStyle = PALETTE.spread;
    ctx.fillRect(x - 25, y + 6, 5, 10);
    ctx.fillRect(x + 20, y + 6, 5, 10);
  }
  ctx.restore();
}

function drawPlayerShip(ctx, world) {
  const player = world.player;
  if (!player.alive) return;
  if (player.invulnerableTimer > 0 && Math.floor(world.time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.3;
  }
  const flame = 8 + Math.sin(world.time * 31) * 3;
  ctx.fillStyle = PALETTE.diver;
  ctx.beginPath();
  ctx.moveTo(player.x - 5, player.y + 20);
  ctx.lineTo(player.x + 5, player.y + 20);
  ctx.lineTo(player.x, player.y + 20 + flame);
  ctx.closePath();
  ctx.fill();
  drawShipShape(ctx, player.x, player.y, player.spreadTimer > 0);
  ctx.globalAlpha = 1;
  if (player.shield) {
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 5);
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.shield;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDroneShape(ctx, x, y, color) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 13;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 15);
  ctx.lineTo(x + 22, y);
  ctx.lineTo(x, y + 15);
  ctx.lineTo(x - 22, y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.backgroundDeep;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFormation(ctx, world) {
  for (const drone of world.drones) {
    if (!drone.alive) continue;
    const color = drone.flashTimer > 0 ? PALETTE.text : PALETTE.drone[drone.row % PALETTE.drone.length];
    drawDroneShape(ctx, droneCenterX(world, drone), droneCenterY(world, drone), color);
  }
}

function drawDivers(ctx, world) {
  for (const diver of world.divers) {
    const sign = diver.vx >= 0 ? 1 : -1;
    ctx.save();
    ctx.shadowColor = PALETTE.diver;
    ctx.shadowBlur = 13;
    ctx.fillStyle = PALETTE.diver;
    ctx.beginPath();
    ctx.moveTo(diver.x + 19 * sign, diver.y);
    ctx.lineTo(diver.x - 14 * sign, diver.y - 12);
    ctx.lineTo(diver.x - 7 * sign, diver.y);
    ctx.lineTo(diver.x - 14 * sign, diver.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.backgroundDeep;
    ctx.beginPath();
    ctx.arc(diver.x + 4 * sign, diver.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 10;
  ctx.fillStyle = PALETTE.bullet;
  for (const bullet of world.playerBullets) {
    ctx.fillRect(bullet.x - 2.5, bullet.y - 8, 5, 16);
  }
  ctx.shadowColor = PALETTE.enemyBullet;
  ctx.fillStyle = PALETTE.enemyBullet;
  for (const bullet of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPowerups(ctx, world) {
  for (const powerup of world.powerups) {
    const color = powerup.type === 'spread' ? PALETTE.spread : PALETTE.shield;
    const pulse = 1 + Math.sin(world.time * 6) * 0.08;
    ctx.save();
    ctx.translate(powerup.x, powerup.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (powerup.type === 'spread') {
      ctx.moveTo(0, 8);
      ctx.lineTo(-7, -7);
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -9);
      ctx.moveTo(0, 8);
      ctx.lineTo(7, -7);
    } else {
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(3.5, 0);
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'left';
  setFont(ctx, 15);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SCORE', 24, 30);
  setFont(ctx, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(formatScore(world.score), 24, 62);
  setFont(ctx, 17);
  ctx.fillStyle = world.multiplier > 1 ? PALETTE.accent : PALETTE.dim;
  ctx.fillText('COMBO x' + world.multiplier, 24, 88);
  if (world.comboTimer > 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillRect(24, 96, 96, 4);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(24, 96, 96 * (world.comboTimer / COMBO_WINDOW_SECONDS), 4);
  }
  ctx.textAlign = 'center';
  setFont(ctx, 15);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('HI-SCORE', FIELD_WIDTH / 2, 30);
  setFont(ctx, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(formatScore(Math.max(world.hiScore, world.score)), FIELD_WIDTH / 2, 62);
  setFont(ctx, 19);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('WAVE ' + world.wave, FIELD_WIDTH / 2, 90);
  ctx.textAlign = 'right';
  setFont(ctx, 15);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('LIVES', FIELD_WIDTH - 24, 30);
  for (let i = 0; i < world.lives; i++) {
    drawMiniShip(ctx, FIELD_WIDTH - 44 - i * 38, 56);
  }
  ctx.restore();
}

function drawMiniShip(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x + 11, y + 8);
  ctx.lineTo(x, y + 3);
  ctx.lineTo(x - 11, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCenterBanner(ctx, headline, subline) {
  ctx.save();
  ctx.textAlign = 'center';
  setFont(ctx, 52);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(headline, FIELD_WIDTH / 2, 330);
  ctx.shadowBlur = 0;
  if (subline) {
    setFont(ctx, 20);
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(subline, FIELD_WIDTH / 2, 366);
  }
  ctx.restore();
}

function drawTitleScreen(ctx, world) {
  ctx.save();
  for (let col = 0; col < FORMATION_COLS; col++) {
    drawDroneShape(ctx, FORMATION_LEFT + col * FORMATION_GAP_X, 128, PALETTE.drone[col % PALETTE.drone.length]);
  }
  drawShipShape(ctx, FIELD_WIDTH / 2, 596, false);
  ctx.textAlign = 'center';
  const gradient = ctx.createLinearGradient(340, 0, 940, 0);
  gradient.addColorStop(0, PALETTE.player);
  gradient.addColorStop(1, PALETTE.danger);
  setFont(ctx, 96);
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 30;
  ctx.fillStyle = gradient;
  ctx.fillText('NEON VOID', FIELD_WIDTH / 2, 268);
  ctx.shadowBlur = 0;
  setFont(ctx, 21);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('A NEON SPACE SHOOTER', FIELD_WIDTH / 2, 308);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    setFont(ctx, 27);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('PRESS ENTER', FIELD_WIDTH / 2, 386);
  }
  setFont(ctx, 18);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('ARROWS / WASD — MOVE        SPACE / CLICK — FIRE        P — PAUSE', FIELD_WIDTH / 2, 442);
  ctx.fillText('CHAIN KILLS TO RAISE YOUR COMBO UP TO x5', FIELD_WIDTH / 2, 474);
  ctx.fillText('CATCH FALLING CORES FOR SPREAD SHOT AND SHIELD', FIELD_WIDTH / 2, 506);
  setFont(ctx, 19);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('HI-SCORE  ' + formatScore(world.hiScore), FIELD_WIDTH / 2, 668);
  ctx.restore();
}

function drawGameOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 12, 0.72)';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.textAlign = 'center';
  setFont(ctx, 68);
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 26;
  ctx.fillStyle = PALETTE.danger;
  ctx.fillText('GAME OVER', FIELD_WIDTH / 2, 268);
  ctx.shadowBlur = 0;
  setFont(ctx, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('FINAL SCORE  ' + formatScore(world.score), FIELD_WIDTH / 2, 380);
  setFont(ctx, 24);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('WAVE REACHED  ' + world.wave, FIELD_WIDTH / 2, 428);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    setFont(ctx, 22);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PRESS ENTER TO RETRY', FIELD_WIDTH / 2, 496);
  }
  ctx.restore();
}

function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.textAlign = 'center';
  setFont(ctx, 44);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', FIELD_WIDTH / 2, 360);
  ctx.restore();
}

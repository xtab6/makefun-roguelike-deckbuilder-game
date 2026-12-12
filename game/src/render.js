// Every pixel of Glimmerdeep: canvas drawing for all seven screens, the HUD,
// the hand of cards, enemies with intents, and the map. Layout helpers are
// exported so input.js hit-tests exactly what is drawn here.
import { intentLabel } from './enemies.js';

export const W = 1280;
export const H = 720;
export const CARD_W = 150;
export const CARD_H = 205;
export const HAND_Y = 495;

export function handCardRect(index, count) {
  // The hand lives between the draw pile (ends x=150) and the discard pile
  // (starts x=1010); cards shrink when the hand grows so nothing overlaps.
  const zoneX = 150;
  const zoneW = 860;
  const w = Math.min(CARD_W, (zoneW - (count - 1) * 10) / count);
  const total = count * (w + 10) - 10;
  const startX = zoneX + (zoneW - total) / 2;
  const arc = Math.abs(index - (count - 1) / 2) * 7;
  return { x: startX + index * (w + 10), y: HAND_Y + arc, w, h: CARD_H };
}

export function endTurnRect() {
  return { x: 1120, y: 636, w: 132, h: 46 };
}

export function drawPileRect() {
  return { x: 40, y: 620, w: 84, h: 66 };
}

export function discardPileRect() {
  return { x: 1010, y: 620, w: 84, h: 66 };
}

export function enemyHitRect(combat, index) {
  const pos = combat.enemies[index] ? enemyPos(combat, index) : { x: 0, y: 0 };
  const r = combat.enemies[index] && combat.enemies[index].boss ? 95 : 72;
  return { x: pos.x - r, y: pos.y - r, w: r * 2, h: r * 2 };
}

function enemyPos(combat, index) {
  const n = combat.enemies.length;
  const baseX = n === 1 ? 880 : 770 + index * 210;
  return { x: baseX, y: 270 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackground(ctx, game, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a2e4d');
  grad.addColorStop(0.55, '#072238');
  grad.addColorStop(1, '#041424');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Light rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#bfe8ff';
  for (let i = 0; i < 4; i += 1) {
    const x = 180 + i * 300 + Math.sin(time / 2400 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 200, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Sand floor.
  ctx.fillStyle = '#0d2f26';
  ctx.beginPath();
  ctx.moveTo(0, 668);
  ctx.quadraticCurveTo(320, 640, 640, 664);
  ctx.quadraticCurveTo(960, 688, W, 660);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  // Bubbles.
  ctx.save();
  for (const b of game.bubbles) {
    ctx.globalAlpha = 0.25 + b.a * 0.3;
    ctx.strokeStyle = '#cfeeff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, fill, border) {
  ctx.fillStyle = '#04101c';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawDiver(ctx, x, y, time, block) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time / 600) * 5);
  // Fins.
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(-34, 26);
  ctx.lineTo(-58, 40);
  ctx.lineTo(-34, 40);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = '#2f6f8f';
  roundRect(ctx, -34, -8, 62, 52, 14);
  ctx.fill();
  ctx.fillStyle = '#245a75';
  ctx.fillRect(-34, 18, 62, 10);
  // Tank.
  ctx.fillStyle = '#c9d4dc';
  roundRect(ctx, -44, -14, 14, 46, 7);
  ctx.fill();
  // Helmet.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(8, -22, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bfe8ff';
  ctx.beginPath();
  ctx.arc(14, -22, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12303f';
  ctx.beginPath();
  ctx.arc(18, -24, 4, 0, Math.PI * 2);
  ctx.fill();
  // Lantern glow.
  const glow = ctx.createRadialGradient(40, -6, 4, 40, -6, 90);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
  glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(40, -6, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(40, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  if (block > 0) {
    ctx.strokeStyle = '#8fd3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, `${block}`, 0, -72, 20, '#8fd3ff');
  }
  ctx.restore();
}

function drawEnemyShape(ctx, enemy, x, y, time) {
  const bob = Math.sin(time / 500 + x) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = enemy.color;
  ctx.strokeStyle = enemy.glow;
  ctx.lineWidth = 2;
  if (enemy.shape === 'angler') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.quadraticCurveTo(-30, -66, -52, -58);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(-52, -58, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(18, 8);
    ctx.lineTo(44, 2);
    ctx.lineTo(44, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.arc(22, -12, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === 'urchin') {
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.stroke();
    }
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.arc(-8, -6, 5, 0, Math.PI * 2);
    ctx.arc(10, -4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === 'eel') {
    ctx.lineWidth = 26;
    ctx.strokeStyle = enemy.color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-70, 20);
    ctx.bezierCurveTo(-30, -34, 10, 34, 58, -8);
    ctx.stroke();
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(58, -8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(66, -2);
    ctx.lineTo(82, -6);
    ctx.lineTo(70, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.arc(62, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === 'mawfish') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 58, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a0d0d';
    ctx.beginPath();
    ctx.ellipse(14, 14, 34, 18, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-8 + i * 11, 22);
      ctx.lineTo(-3 + i * 11, 32);
      ctx.lineTo(2 + i * 11, 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.arc(-14, -16, 6, 0, Math.PI * 2);
    ctx.arc(8, -20, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // leviathan, the boss: a crowned king-fish.
    ctx.beginPath();
    ctx.ellipse(0, 0, 88, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.moveTo(-30, -52);
    ctx.lineTo(-20, -84);
    ctx.lineTo(-8, -58);
    ctx.lineTo(4, -86);
    ctx.lineTo(16, -58);
    ctx.lineTo(28, -84);
    ctx.lineTo(34, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a0d0d';
    ctx.beginPath();
    ctx.ellipse(30, 22, 46, 22, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0 + i * 14, 34);
      ctx.lineTo(6 + i * 14, 46);
      ctx.lineTo(12 + i * 14, 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.arc(-30, -22, 8, 0, Math.PI * 2);
    ctx.arc(0, -26, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Block ring.
  if (enemy.block > 0) {
    ctx.strokeStyle = '#8fd3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.boss ? 104 : 78, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIntent(ctx, enemy, x, y) {
  const intent = enemy.intent;
  if (!intent) return;
  const cy = y - (enemy.boss ? 152 : 108);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 16, 28, 0.85)';
  roundRect(ctx, x - 34, cy - 24, 68, 48, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 34, cy - 24, 68, 48, 10);
  ctx.stroke();
  if (intent.kind === 'attack' || intent.kind === 'attackblock') {
    // Sword glyph on the left, the number on the right.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 22, cy + 10);
    ctx.lineTo(x - 6, cy - 10);
    ctx.moveTo(x - 6, cy - 10);
    ctx.lineTo(x - 2, cy - 4);
    ctx.moveTo(x - 26, cy + 14);
    ctx.lineTo(x - 20, cy + 8);
    ctx.stroke();
    text(ctx, intentLabel(intent), x + 2, cy + 1, 17, '#ffd166', 'left');
  } else if (intent.kind === 'block') {
    ctx.strokeStyle = '#8fd3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 16, cy - 12);
    ctx.lineTo(x - 4, cy - 6);
    ctx.lineTo(x - 4, cy + 6);
    ctx.lineTo(x - 16, cy + 14);
    ctx.lineTo(x - 28, cy + 6);
    ctx.lineTo(x - 28, cy - 6);
    ctx.closePath();
    ctx.stroke();
    text(ctx, `${intent.value}`, x + 2, cy + 1, 16, '#8fd3ff', 'left');
  } else if (intent.kind === 'buff') {
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 16, cy - 12);
    ctx.lineTo(x - 6, cy + 2);
    ctx.moveTo(x - 16, cy + 12);
    ctx.lineTo(x - 16, cy - 12);
    ctx.moveTo(x - 26, cy + 2);
    ctx.lineTo(x - 16, cy - 12);
    ctx.stroke();
    text(ctx, `+${intent.value}`, x + 0, cy + 1, 15, '#ffb347', 'left');
  } else {
    text(ctx, intent.weak > 0 ? 'WEAK' : 'VULN', x, cy, 13, '#c792ff');
  }
  ctx.restore();
}

function drawStatuses(ctx, x, y, unit) {
  const badges = [];
  if (unit.str > 0) badges.push([`STR ${unit.str}`, '#ffb347']);
  if (unit.weak > 0) badges.push([`WEAK ${unit.weak}`, '#c792ff']);
  if (unit.vuln > 0) badges.push([`VULN ${unit.vuln}`, '#ff9ec4']);
  badges.forEach(([label, color], i) => {
    const bx = x - 44 + i * 62;
    ctx.fillStyle = 'rgba(4, 16, 28, 0.85)';
    roundRect(ctx, bx, y, 56, 20, 6);
    ctx.fill();
    text(ctx, label, bx + 28, y + 11, 11, color);
  });
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawCard(ctx, card, rect, selected, playable, hover) {
  const { x, y, w, h } = rect;
  ctx.save();
  if (selected) ctx.translate(0, -26);
  else if (hover) ctx.translate(0, -12);
  const base = card.type === 'attack' ? '#3d1f2e' : '#122c3f';
  ctx.fillStyle = playable ? base : '#1c2733';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = card.upgraded ? '#ffd166' : playable ? '#7fb6d9' : '#44586a';
  ctx.lineWidth = card.upgraded ? 3 : 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  // Cost orb.
  ctx.fillStyle = card.cost > 0 ? '#2f6f8f' : '#3a7d4f';
  ctx.beginPath();
  ctx.arc(x + 22, y + 22, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bfe8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 22, y + 22, 15, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `${card.cost}`, x + 22, y + 23, 17, '#fff');
  // Name.
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const name = card.name.length > 15 ? card.name.slice(0, 14) + '…' : card.name;
  ctx.fillText(name, x + 42, y + 22);
  // Art band with a type glyph.
  const bandY = y + 44;
  const grad = ctx.createLinearGradient(x, bandY, x, bandY + 74);
  grad.addColorStop(0, card.type === 'attack' ? '#7a2e3d' : '#1d4a63');
  grad.addColorStop(1, card.type === 'attack' ? '#4a1a28' : '#0f2c40');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 8, bandY, w - 16, 74);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, bandY, w - 16, 74);
  ctx.save();
  ctx.translate(x + w / 2, bandY + 37);
  ctx.strokeStyle = '#ffe9a3';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (card.type === 'attack') {
    ctx.beginPath();
    ctx.moveTo(-14, 18);
    ctx.lineTo(16, -14);
    ctx.moveTo(-18, 22);
    ctx.lineTo(-8, 12);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(16, -8);
    ctx.lineTo(16, 8);
    ctx.lineTo(0, 20);
    ctx.lineTo(-16, 8);
    ctx.lineTo(-16, -8);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  // Rules text.
  ctx.font = '500 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#d7ecf7';
  const lines = wrapText(ctx, card.text, w - 20);
  lines.forEach((line, i) => {
    ctx.textAlign = 'center';
    ctx.fillText(line, x + w / 2, y + 138 + i * 15);
  });
  text(ctx, card.type === 'attack' ? 'ATTACK' : 'SKILL', x + w / 2, y + h - 14, 10, '#7fa8c0');
  ctx.restore();
}

function drawTopBar(ctx, game) {
  const run = game.run;
  ctx.fillStyle = 'rgba(4, 16, 28, 0.72)';
  ctx.fillRect(0, 0, W, 54);
  text(ctx, 'GLIMMERDEEP', 24, 28, 20, '#ffe9a3', 'left', '800');
  text(ctx, `Floor ${run.floor} / 8`, 250, 28, 15, '#bfe8ff', 'left');
  // HP.
  text(ctx, 'HP', 430, 28, 14, '#ff9e9e', 'left');
  drawBar(ctx, 462, 16, 200, 22, run.hp / run.maxHp, '#e05252', '#7a2e3d');
  text(ctx, `${run.hp} / ${run.maxHp}`, 562, 28, 13, '#fff');
  // Gold and deck.
  text(ctx, `Gold ${run.gold}`, 700, 28, 15, '#ffd166', 'left');
  text(ctx, `Deck ${run.deck.length}`, 800, 28, 15, '#bfe8ff', 'left');
  text(ctx, `Kills ${run.kills}`, 900, 28, 15, '#bfe8ff', 'left');
  text(ctx, 'M mute · R restart', 1260, 28, 13, '#7fa8c0', 'right');
}

function drawCombat(ctx, game, time) {
  const combat = game.combat;
  const run = game.run;
  drawTopBar(ctx, game);
  // Player.
  drawDiver(ctx, 250, 330, time, combat.playerBlock);
  text(ctx, 'Marin, the Lantern Diver', 250, 408, 14, '#bfe8ff');
  drawBar(ctx, 150, 426, 200, 16, run.hp / run.maxHp, '#e05252', '#7a2e3d');
  text(ctx, `${run.hp} / ${run.maxHp}`, 250, 435, 12, '#fff');
  drawStatuses(ctx, 250, 452, { str: combat.playerStr, weak: combat.playerWeak, vuln: combat.playerVuln });
  // Enemies.
  combat.enemies.forEach((enemy, i) => {
    const pos = enemyPos(combat, i);
    const selected = combat.selectedUid !== null;
    if (selected) {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(time / 200) * 0.1;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, enemy.boss ? 106 : 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawEnemyShape(ctx, enemy, pos.x, pos.y, time);
    drawIntent(ctx, enemy, pos.x, pos.y);
    text(ctx, enemy.name, pos.x, pos.y + (enemy.boss ? 108 : 86), 15, '#eaf6ff', 'center', '700');
    drawBar(ctx, pos.x - 70, pos.y + (enemy.boss ? 122 : 100), 140, 12, enemy.hp / enemy.maxHp, '#e05252', '#7a2e3d');
    text(ctx, `${enemy.hp} / ${enemy.maxHp}`, pos.x, pos.y + (enemy.boss ? 129 : 107), 11, '#fff');
    if (enemy.block > 0) text(ctx, `Block ${enemy.block}`, pos.x, pos.y + (enemy.boss ? 148 : 126), 12, '#8fd3ff');
    drawStatuses(ctx, pos.x, pos.y + (enemy.boss ? 164 : 142), enemy);
    if (enemy.elite) text(ctx, 'ELITE', pos.x, pos.y + 166, 12, '#ff9ec4', 'center', '800');
    if (enemy.boss) text(ctx, 'BOSS', pos.x, pos.y + 190, 13, '#ffd166', 'center', '800');
  });
  // Turn + energy.
  text(ctx, `Turn ${combat.turn}`, 640, 84, 16, '#bfe8ff', 'center', '700');
  const ex = 640;
  const ey = 118;
  const glow = ctx.createRadialGradient(ex, ey, 4, ex, ey, 34);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ex, ey, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6f8f';
  ctx.beginPath();
  ctx.arc(ex, ey, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ex, ey, 24, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `${combat.energy}`, ex, ey + 1, 24, '#fff', 'center', '800');
  text(ctx, `/ ${combat.maxEnergy} energy`, ex, ey + 36, 12, '#ffd166');
  if (combat.selectedUid !== null) {
    text(ctx, 'Click an enemy to attack — or the card again to cancel', 640, 170, 14, '#ffd166');
  }
  // Piles.
  const draw = drawPileRect();
  ctx.fillStyle = '#122c3f';
  roundRect(ctx, draw.x, draw.y, draw.w, draw.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#7fb6d9';
  ctx.lineWidth = 2;
  roundRect(ctx, draw.x, draw.y, draw.w, draw.h, 8);
  ctx.stroke();
  text(ctx, 'DRAW', draw.x + draw.w / 2, draw.y + 18, 11, '#bfe8ff');
  text(ctx, `${combat.drawPile.length}`, draw.x + draw.w / 2, draw.y + 44, 22, '#fff', 'center', '800');
  const disc = discardPileRect();
  ctx.fillStyle = '#122c3f';
  roundRect(ctx, disc.x, disc.y, disc.w, disc.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#7fb6d9';
  ctx.lineWidth = 2;
  roundRect(ctx, disc.x, disc.y, disc.w, disc.h, 8);
  ctx.stroke();
  text(ctx, 'DISCARD', disc.x + disc.w / 2, disc.y + 18, 11, '#bfe8ff');
  text(ctx, `${combat.discardPile.length}`, disc.x + disc.w / 2, disc.y + 44, 22, '#fff', 'center', '800');
  // End turn.
  const end = endTurnRect();
  ctx.fillStyle = combat.over ? '#33414f' : '#8a5a1d';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.stroke();
  text(ctx, 'END TURN  [E]', end.x + end.w / 2, end.y + end.h / 2 + 1, 15, '#ffe9a3', 'center', '700');
  // Hand.
  combat.hand.forEach((card, i) => {
    const rect = handCardRect(i, combat.hand.length);
    const hover = game.hoverCardUid === card.uid;
    drawCard(ctx, card, rect, combat.selectedUid === card.uid, card.cost <= combat.energy, hover);
    text(ctx, `${i + 1}`, rect.x + rect.w / 2, rect.y - 10, 11, '#7fa8c0');
  });
  // Floaters.
  for (const f of combat.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y, 22, f.color, 'center', '800');
    ctx.restore();
  }
}

function drawMapNode(ctx, node, game, time) {
  const { x, y } = node;
  const isCurrent = game.run.map.currentId === node.id;
  const pulse = node.available ? 0.6 + Math.sin(time / 250) * 0.25 : 0;
  ctx.save();
  if (node.available) {
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const fill = node.done ? '#1d4a3a' : node.type === 'boss' ? '#6b4d12' : node.type === 'elite' ? '#5c2340' : node.type === 'rest' ? '#1d4a63' : '#122c3f';
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = node.available ? '#ffd166' : '#7fb6d9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.stroke();
  // Glyph.
  ctx.strokeStyle = '#eaf6ff';
  ctx.fillStyle = '#eaf6ff';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (node.type === 'boss') {
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 6);
    ctx.lineTo(x - 7, y - 8);
    ctx.lineTo(x - 2, y + 2);
    ctx.lineTo(x + 3, y - 8);
    ctx.lineTo(x + 7, y + 2);
    ctx.lineTo(x + 10, y - 8);
    ctx.lineTo(x + 10, y + 6);
    ctx.closePath();
    ctx.fill();
  } else if (node.type === 'elite') {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
      const px = x + Math.cos(a) * 11;
      const py = y + Math.sin(a) * 11;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (node.type === 'rest') {
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 9, y + 2);
    ctx.lineTo(x + 9, y + 10);
    ctx.lineTo(x - 9, y + 10);
    ctx.lineTo(x - 9, y + 2);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 9);
    ctx.lineTo(x + 9, y - 9);
    ctx.moveTo(x - 10, y + 10);
    ctx.lineTo(x - 4, y + 4);
    ctx.stroke();
  }
  if (node.done) text(ctx, '✓', x, y - 34, 16, '#7be495');
  if (isCurrent) text(ctx, 'YOU', x, y + 38, 11, '#ffd166', 'center', '800');
  ctx.restore();
  return { x: x - 24, y: y - 24, w: 48, h: 48 };
}

function drawMap(ctx, game, time) {
  const map = game.run.map;
  drawTopBar(ctx, game);
  text(ctx, 'THE DESCENT — choose your next room', 640, 84, 22, '#eaf6ff', 'center', '800');
  text(ctx, 'Fight, rest at a vent, and reach the Sunken Throne at the bottom.', 640, 112, 14, '#7fa8c0');
  // Edges.
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 182, 217, 0.5)';
  ctx.lineWidth = 2;
  for (const row of map.rows) {
    for (const node of row) {
      for (const childId of node.children) {
        const child = map.rows.flat().find((n) => n.id === childId);
        if (!child) continue;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y + 22);
        ctx.lineTo(child.x, child.y - 22);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  // Row labels.
  const labels = ['The Shallows', 'Kelp Forest', 'Crosscurrent', 'The Drop', 'Mawfish Den', 'Thermal Vent', 'The Dark', 'The Sunken Throne'];
  map.rows.forEach((row, i) => {
    text(ctx, labels[i], 150, 150 + i * 62, 12, '#7fa8c0', 'right');
  });
  for (const row of map.rows) {
    for (const node of row) drawMapNode(ctx, node, game, time);
  }
  text(ctx, 'Click a glowing room to enter it.  [M] map · [R] restart run', 640, 690, 13, '#7fa8c0');
}

function drawReward(ctx, game) {
  const run = game.run;
  drawTopBar(ctx, game);
  text(ctx, 'The room is yours.', 640, 110, 30, '#ffe9a3', 'center', '800');
  text(ctx, `+${game.rewardGold} gold  ·  choose one card for your deck`, 640, 148, 16, '#bfe8ff');
  game.rewardChoices.forEach((card, i) => {
    const x = 340 + i * 200;
    drawCard(ctx, card, { x, y: 220, w: CARD_W, h: CARD_H }, false, true, game.hoverCardUid === card.uid);
  });
  // Skip button.
  ctx.fillStyle = '#122c3f';
  roundRect(ctx, 540, 480, 200, 48, 10);
  ctx.fill();
  ctx.strokeStyle = '#7fb6d9';
  ctx.lineWidth = 2;
  roundRect(ctx, 540, 480, 200, 48, 10);
  ctx.stroke();
  text(ctx, 'Skip  (+8 gold)', 640, 505, 16, '#bfe8ff', 'center', '700');
  text(ctx, `Deck: ${run.deck.length} cards`, 640, 580, 14, '#7fa8c0');
}

function drawRest(ctx, game) {
  const run = game.run;
  drawTopBar(ctx, game);
  text(ctx, 'THERMAL VENT', 640, 120, 32, '#ffe9a3', 'center', '800');
  text(ctx, 'Warm water, quiet dark. Catch your breath before the drop.', 640, 158, 16, '#bfe8ff');
  const opts = [
    { id: 'heal', title: 'Soak and heal', desc: `Restore ${Math.round(run.maxHp * 0.3)} HP`, x: 330, y: 260 },
    { id: 'upgrade', title: 'Sharpen a card', desc: 'Upgrade a random card in your deck', x: 700, y: 260 },
  ];
  for (const opt of opts) {
    ctx.fillStyle = '#122c3f';
    roundRect(ctx, opt.x, opt.y, 250, 130, 12);
    ctx.fill();
    ctx.strokeStyle = game.hoverRest === opt.id ? '#ffd166' : '#7fb6d9';
    ctx.lineWidth = 2;
    roundRect(ctx, opt.x, opt.y, 250, 130, 12);
    ctx.stroke();
    text(ctx, opt.title, opt.x + 125, opt.y + 42, 19, '#eaf6ff', 'center', '700');
    text(ctx, opt.desc, opt.x + 125, opt.y + 80, 13, '#bfe8ff');
  }
  if (game.restMessage) text(ctx, game.restMessage, 640, 440, 16, '#7be495');
  text(ctx, 'Then the descent continues.', 640, 500, 14, '#7fa8c0');
}

function drawEnd(ctx, game, victory) {
  const run = game.run;
  drawTopBar(ctx, game);
  const title = victory ? 'THE KING IS DOWN' : 'THE TRENCH KEEPS YOU';
  const sub = victory
    ? 'Marin surfaces with the Sunken King\'s crown. The lantern never went out.'
    : 'The light fades. The trench keeps its diver — this time.';
  text(ctx, title, 640, 200, 40, victory ? '#ffe9a3' : '#ff9e9e', 'center', '800');
  text(ctx, sub, 640, 248, 16, '#bfe8ff');
  const score = run.gold + run.floor * 10 + run.kills * 5 + Math.max(0, run.hp);
  const rows = [
    ['Score', `${score}`],
    ['Gold', `${run.gold}`],
    ['Rooms cleared', `${run.floor}`],
    ['Creatures beaten', `${run.kills}`],
    ['Cards played', `${run.cardsPlayed}`],
    ['HP left', `${Math.max(0, run.hp)} / ${run.maxHp}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 520, 320 + i * 34, 16, '#7fa8c0', 'left');
    text(ctx, value, 760, 320 + i * 34, 16, '#eaf6ff', 'right', '700');
  });
  ctx.fillStyle = '#8a5a1d';
  roundRect(ctx, 540, 560, 200, 48, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, 540, 560, 200, 48, 10);
  ctx.stroke();
  text(ctx, 'Dive again  [R]', 640, 585, 16, '#ffe9a3', 'center', '700');
}

function drawTitle(ctx, game, time) {
  text(ctx, 'GLIMMERDEEP', 640, 210, 72, '#ffe9a3', 'center', '800');
  text(ctx, 'a deep-sea roguelike deckbuilder', 640, 268, 22, '#bfe8ff');
  // Diver + angler silhouettes.
  drawDiver(ctx, 420, 420, time, 0);
  drawEnemyShape(ctx, { shape: 'angler', color: '#7a5cff', glow: '#b7a6ff', block: 0, boss: false }, 860, 400, time);
  drawEnemyShape(ctx, { shape: 'eel', color: '#37c8a3', glow: '#8ff5d8', block: 0, boss: false }, 980, 470, time);
  const pulse = 0.75 + Math.sin(time / 300) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to dive', 640, 560, 20, '#ffd166', 'center', '700');
  ctx.restore();
  text(ctx, 'Build a deck · spend 3 energy a turn · read every intent · reach the Sunken King', 640, 596, 14, '#7fa8c0');
  text(ctx, 'Mouse to play cards · keys 1-7 play a card · E ends the turn · M mutes', 640, 622, 13, '#7fa8c0');
  if (game.bestScore > 0) text(ctx, `Best score: ${game.bestScore}`, 640, 656, 14, '#ffd166');
}

/** Draw the whole game for this frame. */
export function drawGame(ctx, game, time) {
  drawBackground(ctx, game, time);
  switch (game.screen) {
    case 'title': drawTitle(ctx, game, time); break;
    case 'map': drawMap(ctx, game, time); break;
    case 'combat': drawCombat(ctx, game, time); break;
    case 'reward': drawReward(ctx, game); break;
    case 'rest': drawRest(ctx, game); break;
    case 'victory': drawEnd(ctx, game, true); break;
    case 'defeat': drawEnd(ctx, game, false); break;
    default: drawTitle(ctx, game, time); break;
  }
}

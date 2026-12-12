// Mouse and keyboard: hit-tests against exactly what render.js draws.
// Every click resolves through the game's own methods, never by touching state.
import { CARD_W, CARD_H, discardPileRect, drawPileRect, endTurnRect, enemyHitRect, handCardRect } from './render.js';
import { nodeById } from './runmap.js';
import { endTurn, playCard } from './combat.js';

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
}

export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvasPos(canvas, event);
    game.hoverCardUid = null;
    game.hoverRest = null;
    if (game.screen === 'combat' && game.combat) {
      game.combat.hand.forEach((card, i) => {
        if (inside(handCardRect(i, game.combat.hand.length), x, y)) game.hoverCardUid = card.uid;
      });
    }
    if (game.screen === 'reward') {
      game.rewardChoices.forEach((card) => {
        const idx = game.rewardChoices.indexOf(card);
        if (inside({ x: 340 + idx * 200, y: 220, w: CARD_W, h: CARD_H }, x, y)) game.hoverCardUid = card.uid;
      });
    }
    if (game.screen === 'rest') {
      if (inside({ x: 330, y: 260, w: 250, h: 130 }, x, y)) game.hoverRest = 'heal';
      if (inside({ x: 700, y: 260, w: 250, h: 130 }, x, y)) game.hoverRest = 'upgrade';
    }
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = canvasPos(canvas, event);
    game.click(x, y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      game.toggleMute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (game.screen === 'victory' || game.screen === 'defeat' || game.screen === 'title') game.newRun();
      return;
    }
    if (game.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      game.newRun();
      return;
    }
    if (game.screen !== 'combat' || !game.combat) return;
    if (event.key === 'e' || event.key === 'E') {
      endTurn(game);
      return;
    }
    if (event.key === 'Escape') {
      game.combat.selectedUid = null;
      return;
    }
    const num = Number.parseInt(event.key, 10);
    if (num >= 1 && num <= game.combat.hand.length) {
      const card = game.combat.hand[num - 1];
      game.playCardByIndex(num - 1, card);
    }
  });
}

/** Handle one click at canvas coordinates (x, y). Used by the canvas listener. */
export function handleClick(game, x, y) {
  if (game.screen === 'title') {
    game.newRun();
    return;
  }
  if (game.screen === 'victory' || game.screen === 'defeat') {
    if (inside({ x: 540, y: 560, w: 200, h: 48 }, x, y)) game.newRun();
    return;
  }
  if (game.screen === 'map') {
    for (const row of game.run.map.rows) {
      for (const node of row) {
        if (node.available && inside({ x: node.x - 24, y: node.y - 24, w: 48, h: 48 }, x, y)) {
          game.enterNode(node);
          return;
        }
      }
    }
    return;
  }
  if (game.screen === 'combat' && game.combat) {
    const combat = game.combat;
    if (combat.over) return;
    // A selected card aimed at an enemy.
    if (combat.selectedUid !== null) {
      for (let i = 0; i < combat.enemies.length; i += 1) {
        if (inside(enemyHitRect(combat, i), x, y)) {
          const card = combat.hand.find((c) => c.uid === combat.selectedUid);
          if (card) playCard(game, card, i);
          return;
        }
      }
      // Clicking the selected card again cancels it.
      const idx = combat.hand.findIndex((c) => c.uid === combat.selectedUid);
      if (idx >= 0 && inside(handCardRect(idx, combat.hand.length), x, y)) {
        combat.selectedUid = null;
        return;
      }
      combat.selectedUid = null;
    }
    // Pick a card from the hand.
    for (let i = 0; i < combat.hand.length; i += 1) {
      if (inside(handCardRect(i, combat.hand.length), x, y)) {
        const card = combat.hand[i];
        game.playCardByIndex(i, card);
        return;
      }
    }
    if (inside(endTurnRect(), x, y)) endTurn(game);
    return;
  }
  if (game.screen === 'reward') {
    for (let i = 0; i < game.rewardChoices.length; i += 1) {
      if (inside({ x: 340 + i * 200, y: 220, w: CARD_W, h: CARD_H }, x, y)) {
        game.takeReward(i);
        return;
      }
    }
    if (inside({ x: 540, y: 480, w: 200, h: 48 }, x, y)) game.skipReward();
    return;
  }
  if (game.screen === 'rest') {
    if (inside({ x: 330, y: 260, w: 250, h: 130 }, x, y)) game.restHeal();
    else if (inside({ x: 700, y: 260, w: 250, h: 130 }, x, y)) game.restUpgrade();
    return;
  }
}

// Re-exported for main.js, which keeps the map lookup in one place.
export { nodeById, drawPileRect, discardPileRect };

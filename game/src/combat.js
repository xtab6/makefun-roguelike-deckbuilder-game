// Turn-based combat: energy, draw/discard piles, intents, statuses.
// The state lives in plain objects so render.js and shots.js can read it
// without calling back into the logic.
import { shuffle } from './random.js';
import { chooseIntent, encounterFor, makeEnemy } from './enemies.js';

export const HAND_SIZE = 5;
export const MAX_ENERGY = 3;

/** One damage instance, after Strength / Weak / Vulnerable and Block. */
export function damageAfterModifiers(attacker, target, base) {
  let dmg = base + (attacker.str || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function applyDamage(target, amount) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  return dealt;
}

export function createCombat(run, encounter, rng) {
  const combat = {
    enemies: encounter.enemies.map((id) => makeEnemy(id, run.floor)),
    hand: [],
    drawPile: shuffle(rng, run.deck.slice()),
    discardPile: [],
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    turn: 0,
    selectedUid: null,
    over: false,
    won: false,
    goldReward: encounter.gold,
    floaters: [],
    log: [],
    rng,
    playerBlock: 0,
    playerWeak: 0,
    playerVuln: 0,
    playerStr: 0,
  };
  for (const enemy of combat.enemies) chooseIntent(enemy, rng);
  drawCards(combat, HAND_SIZE);
  combat.turn = 1;
  return combat;
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(combat.rng, combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function floater(combat, x, y, text, color) {
  combat.floaters.push({ x, y, text, color, life: 1 });
}

export function enemyScreenPos(combat, index) {
  const n = combat.enemies.length;
  const baseX = n === 1 ? 880 : 780 + index * 200;
  return { x: baseX, y: 250 };
}

/** Play a card from the hand. Returns true when it resolved. */
export function playCard(game, card, targetIndex) {
  const combat = game.combat;
  if (!combat || combat.over) return false;
  if (card.cost > combat.energy) return false;
  const target = combat.enemies[targetIndex ?? 0];
  if (card.type === 'attack' && !target) return false;
  if (card.type === 'skill' && (card.vuln > 0 || card.weak > 0) && !target && !card.aoe) return false;

  combat.energy -= card.cost;
  combat.hand = combat.hand.filter((c) => c.uid !== card.uid);
  combat.discardPile.push(card);
  combat.selectedUid = null;
  game.run.cardsPlayed = (game.run.cardsPlayed ?? 0) + 1;

  const player = { str: combat.playerStr, weak: combat.playerWeak };
  if (card.type === 'attack') {
    const targets = card.aoe ? combat.enemies : [target];
    for (const enemy of targets) {
      for (let hit = 0; hit < card.hits; hit += 1) {
        const dmg = damageAfterModifiers(player, enemy, card.dmg);
        const dealt = applyDamage(enemy, dmg);
        const pos = enemyScreenPos(combat, combat.enemies.indexOf(enemy));
        floater(combat, pos.x, pos.y - 40, `-${dealt}`, '#ffd166');
      }
      if (card.vuln > 0) enemy.vuln += card.vuln;
    }
    if (card.heal > 0) healPlayer(game, card.heal);
    game.sfx('hit');
  } else {
    if (card.block > 0) {
      combat.playerBlock += card.block;
      floater(combat, 250, 320, `+${card.block} Block`, '#8fd3ff');
    }
    if (card.str > 0) {
      combat.playerStr += card.str;
      floater(combat, 250, 290, `+${card.str} Strength`, '#ffb347');
    }
    if (card.vuln > 0 || card.weak > 0) {
      const targets = card.aoe ? combat.enemies : [target];
      for (const enemy of targets) {
        if (card.vuln > 0) enemy.vuln += card.vuln;
        if (card.weak > 0) enemy.weak += card.weak;
      }
    }
    if (card.energy > 0) combat.energy += card.energy;
    if (card.heal > 0) healPlayer(game, card.heal);
    game.sfx('skill');
  }
  if (card.draw > 0) drawCards(combat, card.draw);

  const before = combat.enemies.length;
  combat.enemies = combat.enemies.filter((e) => e.hp > 0);
  game.run.kills += before - combat.enemies.length;
  if (combat.enemies.length === 0) {
    combat.over = true;
    combat.won = true;
    game.onCombatWon();
  }
  return true;
}

function healPlayer(game, amount) {
  const run = game.run;
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  const combat = game.combat;
  if (combat) floater(combat, 250, 320, `+${healed} HP`, '#7be495');
}

function hurtPlayer(game, amount, source) {
  const combat = game.combat;
  const dmg = damageAfterModifiers(source, { vuln: combat.playerVuln }, amount);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  game.run.hp = Math.max(0, game.run.hp - dealt);
  floater(combat, 250, 290, `-${dealt}`, '#ff6b6b');
  game.sfx('hurt');
  if (game.run.hp <= 0) {
    combat.over = true;
    combat.won = false;
    game.onCombatLost();
  }
}

/** End the player's turn: enemies act, then a fresh hand is drawn. */
export function endTurn(game) {
  const combat = game.combat;
  if (!combat || combat.over) return;
  combat.selectedUid = null;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies.slice()) {
    if (combat.over) break;
    const intent = enemy.intent;
    if (!intent) continue;
    const source = { str: enemy.str, weak: enemy.weak };
    if (intent.kind === 'attack' || intent.kind === 'attackblock') {
      for (let hit = 0; hit < intent.hits; hit += 1) {
        if (combat.over) break;
        hurtPlayer(game, intent.value, source);
      }
      if (intent.kind === 'attackblock') enemy.block += intent.block;
    } else if (intent.kind === 'block') {
      enemy.block += intent.value;
    } else if (intent.kind === 'buff') {
      enemy.str += intent.value;
      const pos = enemyScreenPos(combat, combat.enemies.indexOf(enemy));
      floater(combat, pos.x, pos.y - 40, `+${intent.value} STR`, '#ffb347');
    } else if (intent.kind === 'debuff') {
      if (intent.weak > 0) combat.playerWeak += intent.weak;
      if (intent.vuln > 0) combat.playerVuln += intent.vuln;
      floater(combat, 250, 290, intent.weak > 0 ? 'Weak!' : 'Vulnerable!', '#c792ff');
    }
    if (!combat.over) chooseIntent(enemy, combat.rng);
  }
  if (combat.over) return;
  combat.turn += 1;
  combat.playerBlock = 0;
  combat.energy = combat.maxEnergy;
  drawCards(combat, HAND_SIZE);
}

/** Start a combat for a map node of the given type on the current floor. */
export function startCombatFor(game, nodeType) {
  const kind = nodeType === 'boss' ? 'boss' : nodeType === 'elite' ? 'elite' : 'combat';
  const encounter = encounterFor(game.run.floor, kind, game.rng);
  game.combat = createCombat(game.run, encounter, game.rng);
  game.screen = 'combat';
}

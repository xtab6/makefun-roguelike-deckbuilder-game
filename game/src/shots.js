// Deterministic screenshot scenes behind ?shot=combat|map|reward|boss.
// Each one plays the real rules forward from a fresh run with a fixed seed,
// steered by a tiny autopilot, so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { mulberry32 } from './random.js';
import { sampleDistinct } from './random.js';
import { CARD_IDS } from './cards.js';
import { endTurn, playCard, startCombatFor } from './combat.js';
import { completeNode } from './runmap.js';

/** Play the strongest affordable attack, then end the turn. */
function autopilotTurn(game) {
  const combat = game.combat;
  let played = true;
  while (played && !combat.over) {
    played = false;
    for (const card of combat.hand.slice()) {
      if (combat.over) break;
      if (card.type === 'attack' && card.cost <= combat.energy) {
        if (playCard(game, card, 0)) { played = true; break; }
      }
    }
  }
  if (!combat.over) endTurn(game);
}

/**
 * Stage the named scene on a fresh game and return the screen to show.
 * Names: combat, map, reward, boss. Anything else stages the title.
 */
export function stageShot(name, game) {
  const rng = mulberry32(name === 'boss' ? 99 : name === 'reward' ? 41 : 7);
  game.rng = rng;
  game.newRun();
  if (name === 'map') {
    game.screen = 'map';
    return 'map';
  }
  if (name === 'boss') {
    // Walk the map to the throne: clear seven rooms, then stage the boss.
    for (let floor = 1; floor <= 7; floor += 1) {
      const node = game.run.map.rows[floor - 1].find((n) => n.available);
      completeNode(game.run.map, node.id);
      game.run.floor = floor;
      if (node.type === 'rest') {
        game.run.hp = Math.min(game.run.maxHp, game.run.hp + 10);
      } else {
        // Staging only: a fresh-looking diver for every staged fight.
        game.run.hp = game.run.maxHp;
        startCombatFor(game, node.type === 'elite' ? 'elite' : 'combat');
        for (let turn = 0; turn < 12 && !game.combat.over; turn += 1) autopilotTurn(game);
        game.run.kills += 1;
      }
    }
    const bossNode = game.run.map.rows[7].find((n) => n.available);
    completeNode(game.run.map, bossNode.id);
    game.run.floor = 8;
    game.run.hp = 40;
    startCombatFor(game, 'boss');
    autopilotTurn(game);
    return 'combat';
  }
  if (name === 'reward') {
    const node = game.run.map.rows[0].find((n) => n.available);
    completeNode(game.run.map, node.id);
    game.run.floor = 1;
    startCombatFor(game, 'combat');
    for (let turn = 0; turn < 12 && !game.combat.over; turn += 1) autopilotTurn(game);
    // If the autopilot somehow lost, force the win so the shot still shows it.
    if (!game.combat.won) {
      game.run.hp = game.run.maxHp;
      game.combat.enemies.forEach((e) => { e.hp = 0; });
      game.combat.enemies = [];
      game.combat.over = true;
      game.combat.won = true;
      game.onCombatWon();
    }
    return 'reward';
  }
  // combat: a mid-fight frame on floor 1, turn 2, hand full, intents showing.
  const node = game.run.map.rows[0].find((n) => n.available);
  completeNode(game.run.map, node.id);
  game.run.floor = 1;
  startCombatFor(game, 'combat');
  autopilotTurn(game);
  if (game.combat.over) {
    // The autopilot won (or lost) on turn one; stage a fresh fight instead.
    game.run.hp = game.run.maxHp;
    startCombatFor(game, 'combat');
  }
  return 'combat';
}

/** Three distinct reward cards for a fresh reward screen. */
export function rewardChoices(rng) {
  return sampleDistinct(rng, CARD_IDS, 3);
}

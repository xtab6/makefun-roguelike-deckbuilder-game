// Glimmerdeep: a deep-sea roguelike deckbuilder. The Game holds the run, the
// combat and the screen; the loop draws it, input.js drives it, combat.js
// fights it, render.js paints it.
import { mulberry32, sampleDistinct } from './random.js';
import { CARD_IDS, makeCard, starterDeck, upgradeCard } from './cards.js';
import { buildMap, completeNode } from './runmap.js';
import { playCard, startCombatFor } from './combat.js';
import { drawGame, H, W } from './render.js';
import { attachInput, handleClick } from './input.js';
import { playCue, toggleMute as audioToggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export class Game {
  constructor() {
    this.screen = 'title';
    this.rng = mulberry32((Math.random() * 0x7fffffff) | 0);
    this.run = null;
    this.combat = null;
    this.bubbles = [];
    for (let i = 0; i < 26; i += 1) {
      this.bubbles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 2 + Math.random() * 5,
        speed: 12 + Math.random() * 26,
        a: Math.random(),
      });
    }
    this.hoverCardUid = null;
    this.hoverRest = null;
    this.rewardChoices = [];
    this.rewardGold = 0;
    this.restMessage = '';
    this.restDone = false;
    this.bestScore = 0;
    try {
      this.bestScore = Number(window.localStorage.getItem('glimmerdeep-best') ?? 0) || 0;
    } catch {
      this.bestScore = 0;
    }
  }

  sfx(name) {
    try {
      playCue(name);
    } catch {
      // Audio is decoration; a missing context never breaks the game.
    }
  }

  toggleMute() {
    return audioToggleMute();
  }

  newRun() {
    this.run = {
      hp: 60,
      maxHp: 60,
      gold: 0,
      deck: starterDeck(),
      floor: 1,
      map: buildMap(this.rng),
      kills: 0,
      cardsPlayed: 0,
    };
    this.combat = null;
    this.rewardChoices = [];
    this.restMessage = '';
    this.restDone = false;
    this.screen = 'map';
    this.sfx('click');
  }

  enterNode(node) {
    completeNode(this.run.map, node.id);
    this.run.floor = node.row + 1;
    this.sfx('click');
    if (node.type === 'rest') {
      this.restMessage = '';
      this.restDone = false;
      this.screen = 'rest';
      return;
    }
    startCombatFor(this, node.type);
  }

  onCombatWon() {
    const gold = this.combat.goldReward;
    this.run.gold += gold;
    this.rewardGold = gold;
    this.rewardChoices = sampleDistinct(this.rng, CARD_IDS, 3).map((id) => makeCard(id));
    this.screen = 'reward';
    this.sfx('win');
  }

  onCombatLost() {
    this.screen = 'defeat';
    this.sfx('lose');
    const score = this.score();
    if (score > this.bestScore) {
      this.bestScore = score;
      try {
        window.localStorage.setItem('glimmerdeep-best', String(score));
      } catch {
        // Storage may be unavailable; the score still shows this session.
      }
    }
  }

  score() {
    return this.run.gold + this.run.floor * 10 + this.run.kills * 5 + Math.max(0, this.run.hp);
  }

  takeReward(index) {
    const card = this.rewardChoices[index];
    if (!card) return;
    this.run.deck.push(card);
    this.sfx('reward');
    this.screen = 'map';
  }

  skipReward() {
    this.run.gold += 8;
    this.sfx('click');
    this.screen = 'map';
  }

  restHeal() {
    if (this.restDone) {
      this.screen = 'map';
      return;
    }
    const healed = Math.min(Math.round(this.run.maxHp * 0.3), this.run.maxHp - this.run.hp);
    this.run.hp += healed;
    this.restMessage = `You soak in the warm vent and recover ${healed} HP. Click anywhere to continue.`;
    this.restDone = true;
    this.sfx('reward');
  }

  restUpgrade() {
    if (this.restDone) {
      this.screen = 'map';
      return;
    }
    const upgradable = this.run.deck.filter((c) => !c.upgraded);
    if (upgradable.length === 0) {
      this.restMessage = 'Every card is already sharpened. Click anywhere to continue.';
    } else {
      const card = upgradable[Math.floor(this.rng() * upgradable.length)];
      upgradeCard(card);
      this.restMessage = `${card.name} is sharpened. Click anywhere to continue.`;
    }
    this.restDone = true;
    this.sfx('reward');
  }

  /** Play a hand card by index: select it when it needs a target, else play it. */
  playCardByIndex(index, card) {
    const combat = this.combat;
    if (!combat || combat.over) return;
    if (combat.selectedUid === card.uid) {
      combat.selectedUid = null;
      return;
    }
    if (card.cost > combat.energy) return;
    const needsTarget = (card.type === 'attack' && !card.aoe) || ((card.vuln > 0 || card.weak > 0) && !card.aoe);
    if (needsTarget && combat.enemies.length > 1) {
      combat.selectedUid = card.uid;
      this.sfx('click');
      return;
    }
    if (playCard(this, card, 0)) this.sfx('play');
  }

  click(x, y) {
    unlockAudio();
    handleClick(this, x, y);
  }

  update(dt) {
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      if (b.y < -10) {
        b.y = H + 10;
        b.x = Math.random() * W;
      }
    }
    if (this.combat) {
      for (const f of this.combat.floaters) {
        f.y -= 34 * dt;
        f.life -= dt * 0.9;
      }
      this.combat.floaters = this.combat.floaters.filter((f) => f.life > 0);
    }
  }

  draw(time) {
    drawGame(ctx, this, time);
    const line = {
      title: 'Glimmerdeep. Press Enter to dive.',
      map: 'Choose your next room on the map.',
      combat: this.combat ? `Turn ${this.combat.turn}. ${this.combat.energy} energy. ${this.combat.hand.length} cards in hand.` : 'Combat.',
      reward: 'Choose one card.',
      rest: 'Rest at the thermal vent.',
      victory: 'You won the run.',
      defeat: 'Your run ended.',
    }[this.screen] ?? '';
    if (statusEl && statusEl.textContent !== line) statusEl.textContent = line;
  }
}

const game = new Game();
window.__game = game;
attachInput(canvas, game);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

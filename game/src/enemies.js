// The creatures of the trench. An enemy is data: hit points, the intents it can
// pick from, and how it is drawn (shape + colours live in render.js).
// Intent kinds:
//   attack       deal `value` damage (`hits` times)
//   attackblock  deal `value` damage and gain `block` block
//   block        gain `value` block
//   buff         gain `value` Strength
//   debuff       apply `weak` Weak / `vuln` Vulnerable to the player
export const ENEMIES = {
  angler: {
    name: 'Gloom Angler', hp: 26, shape: 'angler', color: '#7a5cff', glow: '#b7a6ff',
    intents: [
      { kind: 'attack', value: 6 },
      { kind: 'attackblock', value: 5, block: 5 },
      { kind: 'buff', value: 2 },
      { kind: 'attack', value: 5 },
    ],
  },
  urchin: {
    name: 'Spike Urchin', hp: 20, shape: 'urchin', color: '#c94f7c', glow: '#ff9ec4',
    intents: [
      { kind: 'attack', value: 5 },
      { kind: 'block', value: 8 },
      { kind: 'attack', value: 8 },
    ],
  },
  eel: {
    name: 'Razor Eel', hp: 22, shape: 'eel', color: '#37c8a3', glow: '#8ff5d8',
    intents: [
      { kind: 'attack', value: 4, hits: 2 },
      { kind: 'attack', value: 8 },
      { kind: 'debuff', value: 3, weak: 1 },
    ],
  },
  mawfish: {
    name: 'Mawfish', hp: 36, shape: 'mawfish', color: '#e0643a', glow: '#ffb08a',
    elite: true,
    intents: [
      { kind: 'attack', value: 9 },
      { kind: 'debuff', value: 6, vuln: 1 },
      { kind: 'attackblock', value: 7, block: 8 },
    ],
  },
  leviathan: {
    name: 'The Sunken King', hp: 70, shape: 'leviathan', color: '#d8b13a', glow: '#ffe9a3',
    boss: true,
    intents: [
      { kind: 'attack', value: 11 },
      { kind: 'attackblock', value: 8, block: 10 },
      { kind: 'buff', value: 2 },
      { kind: 'attack', value: 16 },
    ],
  },
};

/** A fresh enemy for the given floor (floors scale hit points a little). */
export function makeEnemy(id, floor) {
  const def = ENEMIES[id];
  const hp = def.hp + Math.max(0, floor - 1);
  return {
    id,
    name: def.name,
    shape: def.shape,
    color: def.color,
    glow: def.glow,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    str: 0,
    weak: 0,
    vuln: 0,
    intent: null,
    lastIntent: -1,
  };
}

/** Pick the enemy's next intent, avoiding an immediate repeat when possible. */
export function chooseIntent(enemy, rng) {
  const def = ENEMIES[enemy.id];
  let index = Math.floor(rng() * def.intents.length);
  if (def.intents.length > 1 && index === enemy.lastIntent) {
    index = (index + 1) % def.intents.length;
  }
  enemy.lastIntent = index;
  const intent = def.intents[index];
  enemy.intent = { kind: intent.kind, value: intent.value, hits: intent.hits ?? 1, block: intent.block ?? 0, weak: intent.weak ?? 0, vuln: intent.vuln ?? 0 };
  return enemy.intent;
}

/** Short label for an intent, drawn above the enemy. */
export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return intent.hits > 1 ? `${intent.value}x${intent.hits}` : `${intent.value}`;
    case 'attackblock': return `${intent.value}`;
    case 'block': return '';
    case 'buff': return '';
    case 'debuff': return '';
    default: return '';
  }
}

/** Which encounters a floor can roll: [enemy ids, gold bonus]. */
export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return { enemies: ['leviathan'], gold: 40 };
  if (kind === 'elite') return { enemies: ['mawfish'], gold: 28 };
  const table = floor <= 3
    ? [['angler'], ['urchin'], ['eel']]
    : [['angler', 'urchin'], ['eel', 'eel'], ['angler', 'eel'], ['mawfish']];
  // The last row is a rare single Mawfish before the elite floor; keep it uncommon.
  const roll = Math.floor(rng() * table.length);
  const picked = table[roll];
  return { enemies: picked, gold: 12 + floor * 3 };
}

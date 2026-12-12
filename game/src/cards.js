// The card pool of Glimmerdeep. A card is data: its effect fields are read by
// combat.js, so a new card is one row here and nothing else changes.
//   dmg    damage per hit (hits: how many hits)
//   block  block gained
//   draw   cards drawn
//   energy energy gained
//   weak   Weak applied to the target (they deal 25% less)
//   vuln   Vulnerable applied to the target (they take 50% more)
//   str    Strength gained by the player
//   heal   HP restored
//   aoe    the attack hits every enemy
export const CARDS = {
  harpoon:   { name: 'Harpoon Jab',   cost: 1, type: 'attack', dmg: 6,  text: 'Deal 6 damage.' },
  razorf:    { name: 'Razor Fin',     cost: 1, type: 'attack', dmg: 4, draw: 1, text: 'Deal 4 damage. Draw 1 card.' },
  eel:       { name: 'Eel Lunge',     cost: 2, type: 'attack', dmg: 11, text: 'Deal 11 damage.' },
  abyss:     { name: 'Abyssal Bite',  cost: 2, type: 'attack', dmg: 8, vuln: 1, text: 'Deal 8 damage. Apply 1 Vulnerable.' },
  inkburst:  { name: 'Ink Burst',     cost: 1, type: 'attack', dmg: 4, aoe: true, text: 'Deal 4 damage to ALL enemies.' },
  pressure:  { name: 'Pressure Spike', cost: 1, type: 'attack', dmg: 3, hits: 3, text: 'Deal 3 damage 3 times.' },
  tidecall:  { name: 'Tidecall',      cost: 2, type: 'attack', dmg: 5, aoe: true, vuln: 1, text: 'Deal 5 damage to ALL enemies. Apply 1 Vulnerable.' },
  feast:     { name: 'Feast',         cost: 2, type: 'attack', dmg: 7, heal: 4, text: 'Deal 7 damage. Heal 4 HP.' },
  shell:     { name: 'Shell Guard',   cost: 1, type: 'skill', block: 5, text: 'Gain 5 Block.' },
  bubble:    { name: 'Bubble Wall',   cost: 2, type: 'skill', block: 10, text: 'Gain 10 Block.' },
  kelp:      { name: 'Kelp Wrap',     cost: 1, type: 'skill', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  lantern:   { name: 'Lantern Flash', cost: 1, type: 'skill', vuln: 2, text: 'Apply 2 Vulnerable.' },
  inkcloud:  { name: 'Ink Cloud',     cost: 1, type: 'skill', weak: 2, text: 'Apply 2 Weak.' },
  surge:     { name: 'Surge Gland',   cost: 0, type: 'skill', energy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1 card.' },
  biolume:   { name: 'Biolume',       cost: 1, type: 'skill', str: 2, text: 'Gain 2 Strength.' },
  secondwind:{ name: 'Second Wind',   cost: 1, type: 'skill', draw: 2, text: 'Draw 2 cards.' },
};

export const CARD_IDS = Object.keys(CARDS);

/** The ten cards a new run starts with. */
export function starterDeck() {
  return [
    'harpoon', 'harpoon', 'harpoon', 'harpoon', 'harpoon',
    'shell', 'shell', 'shell',
    'inkcloud', 'razorf',
  ].map((id) => makeCard(id));
}

let nextUid = 1;

/** A fresh playable copy of a card definition. */
export function makeCard(id) {
  const def = CARDS[id];
  return {
    uid: nextUid++,
    id,
    name: def.name,
    cost: def.cost,
    type: def.type,
    dmg: def.dmg ?? 0,
    block: def.block ?? 0,
    draw: def.draw ?? 0,
    energy: def.energy ?? 0,
    weak: def.weak ?? 0,
    vuln: def.vuln ?? 0,
    str: def.str ?? 0,
    heal: def.heal ?? 0,
    hits: def.hits ?? 1,
    aoe: Boolean(def.aoe),
    text: def.text,
    upgraded: false,
  };
}

/** Upgrade a card in place: bigger numbers, same cost (except Surge Gland). */
export function upgradeCard(card) {
  if (card.upgraded) return card;
  card.upgraded = true;
  card.name = `${card.name}+`;
  if (card.dmg > 0) card.dmg += 3;
  if (card.block > 0) card.block += 3;
  if (card.draw > 0) card.draw += 1;
  if (card.id === 'surge') card.energy += 1;
  if (card.id === 'lantern' || card.id === 'inkcloud') {
    if (card.vuln > 0) card.vuln += 1;
    if (card.weak > 0) card.weak += 1;
  }
  if (card.id === 'biolume') card.str += 1;
  card.text = card.text
    .replace(/Deal (\d+) damage/, (_, n) => `Deal ${Number(n) + 3} damage`)
    .replace(/Gain (\d+) Block/, (_, n) => `Gain ${Number(n) + 3} Block`)
    .replace(/Draw (\d+) card/, (_, n) => `Draw ${Number(n) + 1} card`)
    .replace(/Heal (\d+) HP/, (_, n) => `Heal ${Number(n) + 3} HP`);
  return card;
}

/** The one-line rules text shown on a rendered card. */
export function cardText(card) {
  return card.text;
}

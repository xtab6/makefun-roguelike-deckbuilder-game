// The run map: eight rows of rooms from the surface down to the Sunken King.
// Row types are fixed so every run ends at the boss; within a row the player
// picks one of three rooms, and each room leads to one or two rooms below it.
import { randInt } from './random.js';

export const ROW_TYPES = ['combat', 'combat', 'choice', 'combat', 'elite', 'rest', 'combat', 'boss'];
export const ROW_LABELS = ['The Shallows', 'Kelp Forest', 'Crosscurrent', 'The Drop', 'Mawfish Den', 'Thermal Vent', 'The Dark', 'The Sunken Throne'];

/** Node types: combat, elite, rest, boss. */
export function buildMap(rng) {
  const rows = [];
  let id = 0;
  for (let row = 0; row < ROW_TYPES.length; row += 1) {
    const kind = ROW_TYPES[row];
    const nodes = [];
    for (let col = 0; col < 3; col += 1) {
      let type = kind;
      if (kind === 'choice') type = col === 1 ? 'rest' : 'combat';
      nodes.push({
        id: id,
        row,
        col,
        x: 340 + col * 300,
        y: 150 + row * 62,
        type,
        label: ROW_LABELS[row],
        done: false,
        available: row === 0,
        children: [],
      });
      id += 1;
    }
    rows.push(nodes);
  }
  // Link each room to the rooms below it: nearest column, plus sometimes the
  // neighbour, so the map always branches and always reaches the boss.
  for (let row = 0; row < rows.length - 1; row += 1) {
    for (const node of rows[row]) {
      const below = rows[row + 1];
      const nearest = below.reduce((best, n) => (Math.abs(n.col - node.col) < Math.abs(best.col - node.col) ? n : best), below[0]);
      node.children.push(nearest.id);
      if (rng() < 0.55) {
        const alt = node.col < 2 ? below[node.col + 1] : below[node.col - 1];
        if (alt && alt.id !== nearest.id) node.children.push(alt.id);
      }
    }
  }
  // Every room below the first must have at least one parent, or it is unreachable.
  for (let row = 1; row < rows.length; row += 1) {
    for (const node of rows[row]) {
      const hasParent = rows[row - 1].some((p) => p.children.includes(node.id));
      if (!hasParent) rows[row - 1][randInt(rng, 0, 2)].children.push(node.id);
    }
  }
  return { rows, currentId: null };
}

export function nodeById(map, id) {
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

/** Mark a room done and open its children. */
export function completeNode(map, id) {
  const node = nodeById(map, id);
  if (!node) return;
  node.done = true;
  node.available = false;
  for (const childId of node.children) {
    const child = nodeById(map, childId);
    if (child && !child.done) child.available = true;
  }
  map.currentId = id;
}

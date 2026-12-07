// The Last Light — the puzzle graph, with no drawing and no browser in it.
//
// This module is the game's single source of truth for what can be done:
// every item, every flag, every action and what it needs and changes.
// The browser game (world.js) plays it; main.ts proves it: a breadth-first
// search over the same graph shows the lamp can be lit, every action is
// reachable, and no step strands the player. Nothing here reads the clock,
// the network or any randomness, so the proof is the same on every run.
//
// The story: Wren, apprentice keeper of Grey Widow Light, must light the
// great lamp before the supply ship Meridian reaches the rocks at dawn.
// Old Tomas, the keeper, sits by the fire and remembers everything you do.

/** Items the player can carry. `icon` is the inventory glyph (drawn, not an emoji). */
export const ITEMS = {
  letter: { id: 'letter', name: "Captain's Letter", blurb: '“Light her, or we find the rocks.” — Capt. Anselm' },
  matchesDamp: { id: 'matchesDamp', name: 'Damp Matches', blurb: 'A box of matches, soaked through in the rain.' },
  matchesDry: { id: 'matchesDry', name: 'Dry Matches', blurb: 'Warm and dry from the hearth. Ready to strike.' },
  key: { id: 'key', name: 'Brass Key', blurb: 'Small, brass, warm from the flowerpot.' },
  oil: { id: 'oil', name: 'Oil Can', blurb: 'Lamp oil, black as treacle. The lamp drinks it.' },
  cloth: { id: 'cloth', name: 'Cleaning Cloth', blurb: 'Soft, grey, smelling faintly of beeswax.' },
};

/** Flags the story tracks. */
export const FLAGS = {
  talked: 'talked', // Wren has spoken to Tomas at least once
  keyFound: 'keyFound',
  cupboardOpen: 'cupboardOpen',
  oilTaken: 'oilTaken',
  clothTaken: 'clothTaken',
  lampOiled: 'lampOiled',
  matchesDried: 'matchesDried',
  lensCleaned: 'lensCleaned',
  lampLit: 'lampLit', // the win flag
  lookedWindow: 'lookedWindow',
};

/**
 * One thing the player can do. `needs` lists inventory items and flags that
 * must already be true; `gives` lists what the action adds; `takes` lists
 * what it consumes. `once` means it can only ever happen a single time.
 * `story` is the beat it belongs to, for the report main.ts prints.
 */
export const ACTIONS = [
  {
    id: 'talk-tomas',
    story: 'Ask Tomas what to do',
    needs: { items: [], flags: [] },
    gives: { items: [], flags: [FLAGS.talked] },
    takes: { items: [], flags: [] },
    once: false,
  },
  {
    id: 'look-window',
    story: 'Look out at the sea and the Meridian',
    needs: { items: [], flags: [] },
    gives: { items: [], flags: [FLAGS.lookedWindow] },
    takes: { items: [], flags: [] },
    once: false,
  },
  {
    id: 'search-pot',
    story: 'Search the flowerpot on the sill',
    needs: { items: [], flags: [] },
    gives: { items: ['key'], flags: [FLAGS.keyFound] },
    takes: { items: [], flags: [] },
    once: true,
  },
  {
    id: 'open-cupboard',
    story: 'Unlock the cupboard with the brass key',
    needs: { items: ['key'], flags: [FLAGS.keyFound] },
    gives: { items: [], flags: [FLAGS.cupboardOpen] },
    takes: { items: [], flags: [] },
    once: true,
  },
  {
    id: 'take-oil',
    story: 'Take the oil can from the cupboard',
    needs: { items: [], flags: [FLAGS.cupboardOpen] },
    gives: { items: ['oil'], flags: [FLAGS.oilTaken] },
    takes: { items: [], flags: [] },
    once: true,
  },
  {
    id: 'open-drawer',
    story: 'Open the drawer and take the cleaning cloth',
    needs: { items: [], flags: [] },
    gives: { items: ['cloth'], flags: [FLAGS.clothTaken] },
    takes: { items: [], flags: [] },
    once: true,
  },
  {
    id: 'oil-lamp',
    story: 'Fill the lamp with oil',
    needs: { items: ['oil'], flags: [] },
    gives: { items: [], flags: [FLAGS.lampOiled] },
    takes: { items: ['oil'], flags: [] },
    once: true,
  },
  {
    id: 'dry-matches',
    story: 'Dry the damp matches at the fireplace',
    needs: { items: ['matchesDamp'], flags: [] },
    gives: { items: ['matchesDry'], flags: [FLAGS.matchesDried] },
    takes: { items: ['matchesDamp'], flags: [] },
    once: true,
  },
  {
    id: 'clean-lens',
    story: 'Wipe the lamp lens clean',
    needs: { items: ['cloth'], flags: [FLAGS.lampOiled] },
    gives: { items: [], flags: [FLAGS.lensCleaned] },
    takes: { items: [], flags: [] },
    once: true,
  },
  {
    id: 'light-lamp',
    story: 'Strike a match and light the lamp',
    needs: { items: ['matchesDry'], flags: [FLAGS.lampOiled, FLAGS.lensCleaned] },
    gives: { items: [], flags: [FLAGS.lampLit] },
    takes: { items: ['matchesDry'], flags: [] },
    once: true,
  },
];

/** What Wren starts with: the letter and the damp matches. */
export const START_ITEMS = ['letter', 'matchesDamp'];

/** The three chores the lamp needs before it will light, in story order. */
export const LAMP_CHORES = [FLAGS.lampOiled, FLAGS.matchesDried, FLAGS.lensCleaned];

/** A game state: sorted lists, so two equal states serialise to one key. */
export function startState() {
  return { items: [...START_ITEMS].sort(), flags: [] };
}

function stateKey(state) {
  return `${state.items.join(',')}|${state.flags.join(',')}`;
}

function hasAll(list, wanted) {
  return wanted.every((w) => list.includes(w));
}

/** True when the action's needs are met in this state. */
export function canDo(action, state) {
  if (action.once && action.gives.flags.some((f) => state.flags.includes(f))) return false;
  if (action.once && action.gives.items.some((i) => state.items.includes(i))) return false;
  return hasAll(state.items, action.needs.items) && hasAll(state.flags, action.needs.flags);
}

/** The state after doing the action (the input state is left untouched). */
export function doAction(action, state) {
  const items = new Set(state.items);
  const flags = new Set(state.flags);
  for (const item of action.takes.items) items.delete(item);
  for (const flag of action.takes.flags) flags.delete(flag);
  for (const item of action.gives.items) items.add(item);
  for (const flag of action.gives.flags) flags.add(flag);
  return { items: [...items].sort(), flags: [...flags].sort() };
}

/** True when the lamp is lit: the game is won. */
export function isWon(state) {
  return state.flags.includes(FLAGS.lampLit);
}

/**
 * Breadth-first proof of the puzzle graph. From the start state it explores
 * every action in declaration order and returns:
 *   reachable — every state reached, in first-seen order
 *   solution  — the shortest list of action ids that lights the lamp
 *   deadActions — actions no reachable state can ever do (a design bug)
 *   deadEnds  — reachable states that are not the win and offer no action
 * The search is fully deterministic: same graph, same answer, every run.
 */
export function proveSolvable() {
  const start = startState();
  const seen = new Map([[stateKey(start), null]]);
  const queue = [start];
  const order = [start];
  const parent = new Map();
  parent.set(stateKey(start), { from: null, action: null });

  while (queue.length > 0) {
    const state = queue.shift();
    for (const action of ACTIONS) {
      if (!canDo(action, state)) continue;
      const next = doAction(action, state);
      const key = stateKey(next);
      if (seen.has(key)) continue;
      seen.set(key, next);
      parent.set(key, { from: stateKey(state), action: action.id });
      queue.push(next);
      order.push(next);
    }
  }

  const winKey = order.find((s) => isWon(s)) ? stateKey(order.find((s) => isWon(s))) : null;
  const solution = [];
  if (winKey !== null) {
    let key = winKey;
    while (parent.get(key).action !== null) {
      solution.unshift(parent.get(key).action);
      key = parent.get(key).from;
    }
  }

  const doneByState = new Map();
  for (const state of order) {
    const done = new Set();
    for (const action of ACTIONS) if (canDo(action, state)) done.add(action.id);
    doneByState.set(stateKey(state), done);
  }
  const everDone = new Set();
  for (const done of doneByState.values()) for (const id of done) everDone.add(id);
  const deadActions = ACTIONS.filter((a) => !everDone.has(a.id)).map((a) => a.id);
  const deadEnds = order
    .filter((s) => !isWon(s) && doneByState.get(stateKey(s)).size === 0)
    .map((s) => stateKey(s));

  return {
    statesReached: order.length,
    solution,
    winReachable: winKey !== null,
    deadActions,
    deadEnds,
    // The states, in first-seen order, for the report.
    states: order.map((s) => ({ items: s.items, flags: s.flags })),
  };
}

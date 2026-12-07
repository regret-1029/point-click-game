// The Last Light — the game state, with no drawing in it: the player's
// inventory, the flags, the hotspots and what each one says and does.
// Every rule comes from logic.mjs; this file only turns actions into
// moments: which hotspot answers, what Tomas says, what the player hears.
//
// Hotspots live in scene coordinates (1280x556). Each one names the action
// it performs, or a `look` line when it is only worth looking at. Tomas
// remembers: his lines change with the flags, so the same click says
// something different after the lamp is oiled, the matches are dry, or
// the lens is clean.

import { ACTIONS, FLAGS, ITEMS, canDo, doAction, isWon, startState } from './logic.mjs';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_WIN = 2;

const ACTION_BY_ID = new Map(ACTIONS.map((a) => [a.id, a]));

/** Every hotspot in the cottage: where it is, what it is, what it does. */
export const HOTSPOTS = [
  {
    id: 'tomas', label: 'Old Tomas', kind: 'talk',
    x: 150, y: 250, w: 150, h: 240,
    action: 'talk-tomas',
  },
  {
    id: 'fireplace', label: 'Fireplace', kind: 'use',
    x: 330, y: 300, w: 170, h: 190,
    action: 'dry-matches', item: 'matchesDamp',
  },
  {
    id: 'window', label: 'Window — the sea', kind: 'look',
    x: 545, y: 60, w: 190, h: 190,
    action: 'look-window',
  },
  {
    id: 'flowerpot', label: 'Flowerpot', kind: 'use',
    x: 700, y: 218, w: 60, h: 52,
    action: 'search-pot',
  },
  {
    id: 'lamp', label: 'The great lamp', kind: 'use',
    x: 800, y: 250, w: 120, h: 170,
    action: 'light-lamp',
  },
  {
    id: 'drawer', label: 'Drawer', kind: 'use',
    x: 985, y: 380, w: 130, h: 90,
    action: 'open-drawer',
  },
  {
    id: 'cupboard', label: 'Cupboard', kind: 'use',
    x: 1000, y: 90, w: 150, h: 270,
    action: 'open-cupboard',
  },
  {
    id: 'cat', label: 'Mackerel the cat', kind: 'look',
    x: 480, y: 470, w: 110, h: 50,
    action: null,
  },
];

/** Tomas's lines, chosen by what the player has already done. */
function tomasLine(state) {
  const f = state.flags;
  if (f.includes(FLAGS.lampLit)) return 'There she is. The Meridian will see her ten miles out. You did it, Wren.';
  if (f.includes(FLAGS.lensCleaned) && f.includes(FLAGS.matchesDried) && f.includes(FLAGS.lampOiled)) {
    return 'Oil in, lens clear, matches dry. Strike one, Wren. Light her.';
  }
  if (f.includes(FLAGS.lampOiled) && f.includes(FLAGS.matchesDried)) {
    return 'The lens is still grey as dishwater. A clean lens throws the light twice as far — the cloth is in the drawer.';
  }
  if (f.includes(FLAGS.lampOiled) && f.includes(FLAGS.lensCleaned)) {
    return 'Those matches are soaked through, lad. Dry them at the hearth before you strike one.';
  }
  if (f.includes(FLAGS.matchesDried) && f.includes(FLAGS.lensCleaned)) {
    return 'She needs oil before she will burn. The can is in the cupboard — the key is somewhere about the room.';
  }
  if (f.includes(FLAGS.cupboardOpen)) return 'Oil can, top shelf of the cupboard. Mind you fill her to the line, no higher.';
  if (f.includes(FLAGS.keyFound)) return 'That key fits the cupboard, if I remember my own house. Oil can lives in there.';
  if (f.includes(FLAGS.talked)) return 'The lamp wants three things: oil, dry matches, and a clean lens. Start with the flowerpot — I hide things in odd places.';
  return 'Wren. The lamp is dark, and the Meridian comes in with the dawn. Light her, or she finds the rocks.';
}

/** What the window shows, and what Wren thinks of it. */
function windowLine(state) {
  if (state.flags.includes(FLAGS.lampLit)) {
    return 'Dawn breaks over the water. The Meridian rounds the point, safe, her lamps answering ours.';
  }
  if (state.flags.includes(FLAGS.lookedWindow)) {
    return 'Black water, black rocks. Somewhere out there the Meridian is feeling her way in. No time to waste.';
  }
  return 'The sea is black glass tonight. A light out there, moving slow — the Meridian, on her way in.';
}

const CAT_LINES = [
  'Mackerel opens one eye, considers you, and goes back to sleep. The cat has no opinion on lamps.',
  'Mackerel stretches, kneads the rug, and settles again. Priorities, the cat has them.',
];

/** Feedback when an item is used on the wrong thing, or a thing is used wrongly. */
function wrongUseLine(itemId, hotspotId) {
  if (itemId === 'key' && hotspotId !== 'cupboard') return 'The brass key fits nothing here.';
  if (itemId === 'oil' && hotspotId !== 'lamp') return 'Lamp oil belongs in the lamp, not on the furniture.';
  if (itemId === 'cloth' && hotspotId !== 'lamp') return 'The cloth is for the lens. Everything else is already clean enough.';
  if (itemId === 'matchesDry' && hotspotId !== 'lamp') return 'Best not strike a match anywhere but the lamp.';
  if (itemId === 'matchesDamp' && hotspotId !== 'fireplace') return 'These matches are soaked. The hearth could dry them.';
  if (itemId === 'letter') return 'The captain’s letter is not a tool. It is a promise.';
  return 'That does nothing here.';
}

/** Lines for using an item on the lamp before its time. */
function lampEarlyLine(state) {
  const f = state.flags;
  if (!f.includes(FLAGS.lampOiled)) return 'The lamp is dry as a bone. She needs oil first.';
  if (!f.includes(FLAGS.lensCleaned)) return 'The lens is filmed with soot. Light would smother in there — wipe it first.';
  if (!f.includes(FLAGS.matchesDried)) return 'Your matches are damp. Dry them at the hearth first.';
  return 'Strike a dry match to her wick.';
}

/**
 * The game. `onEvent` hears everything the player does (for sound and the
 * status line); `dialogue` is the line now showing in the dialogue bar.
 */
export function createGame(onEvent) {
  let screen = SCREEN_TITLE;
  let state = startState();
  let selected = null; // inventory item id, or null
  let dialogue = { speaker: 'Old Tomas', text: '' };
  let dialogueQueue = [];
  let moves = 0;
  let startedAt = 0;
  let wonAt = 0;
  let catLine = 0;
  let showHints = false;

  function say(speaker, text) {
    dialogue = { speaker, text };
  }

  function emit(type, detail) {
    if (onEvent) onEvent(type, detail);
  }

  function start() {
    screen = SCREEN_PLAY;
    state = startState();
    selected = null;
    moves = 0;
    startedAt = Date.now();
    wonAt = 0;
    say('Old Tomas', tomasLine(state));
    emit('start', {});
  }

  function win() {
    screen = SCREEN_WIN;
    wonAt = Date.now();
    const seconds = Math.max(1, Math.round((wonAt - startedAt) / 1000));
    say('Old Tomas', 'There she is. The Meridian will see her ten miles out. You did it, Wren.');
    emit('win', { moves, seconds });
  }

  function applyAction(action, hotspot) {
    const before = state;
    state = doAction(action, state);
    moves += 1;
    return before;
  }

  function talk() {
    applyAction(ACTION_BY_ID.get('talk-tomas'), null);
    say('Old Tomas', tomasLine(state));
    emit('talk', {});
  }

  function lookWindow() {
    const first = !state.flags.includes(FLAGS.lookedWindow);
    applyAction(ACTION_BY_ID.get('look-window'), null);
    say('Wren', windowLine(state));
    if (first) emit('look', {});
  }

  function lookCat() {
    say('Wren', CAT_LINES[catLine % CAT_LINES.length]);
    catLine += 1;
    emit('look', {});
  }

  /** The heart of the game: a click on a hotspot, with or without an item in hand. */
  function useHotspot(hotspot) {
    if (screen !== SCREEN_PLAY) return;
    if (selected) {
      const itemId = selected;
      selected = null;
      useItemOn(itemId, hotspot);
      return;
    }
    switch (hotspot.id) {
      case 'tomas': talk(); return;
      case 'window': lookWindow(); return;
      case 'cat': lookCat(); return;
      case 'flowerpot': {
        const action = ACTION_BY_ID.get('search-pot');
        if (state.flags.includes(FLAGS.keyFound)) {
          say('Wren', 'The pot holds only soil and a very smug geranium now.');
          emit('noop', {});
          return;
        }
        applyAction(action, hotspot);
        say('Wren', 'Under the geranium — a brass key! Tomas hides things in odd places.');
        emit('pickup', { item: 'key' });
        return;
      }
      case 'drawer': {
        const action = ACTION_BY_ID.get('open-drawer');
        if (state.flags.includes(FLAGS.clothTaken)) {
          say('Wren', 'The drawer holds string, a stub of candle and nothing else useful.');
          emit('noop', {});
          return;
        }
        applyAction(action, hotspot);
        say('Wren', 'A cleaning cloth, soft grey, smelling of beeswax. Just right for the lens.');
        emit('pickup', { item: 'cloth' });
        return;
      }
      case 'cupboard': {
        if (state.flags.includes(FLAGS.cupboardOpen)) {
          if (state.flags.includes(FLAGS.oilTaken)) {
            say('Wren', 'The cupboard stands open and empty. The oil is already in my hand — or in the lamp.');
            emit('noop', {});
            return;
          }
          const action = ACTION_BY_ID.get('take-oil');
          applyAction(action, hotspot);
          say('Wren', 'The oil can, black as treacle. The lamp will drink it gladly.');
          emit('pickup', { item: 'oil' });
          return;
        }
        if (!state.items.includes('key')) {
          say('Wren', 'Locked. The key must be somewhere in this room.');
          emit('locked', {});
          return;
        }
        applyAction(ACTION_BY_ID.get('open-cupboard'), hotspot);
        say('Wren', 'The key turns. Inside, on the top shelf: the oil can.');
        emit('unlock', {});
        return;
      }
      case 'lamp': {
        if (state.flags.includes(FLAGS.lampLit)) {
          say('Wren', 'She burns steady and bright. The Meridian will see her.');
          emit('noop', {});
          return;
        }
        say('Wren', lampEarlyLine(state));
        emit('noop', {});
        return;
      }
      case 'fireplace': {
        if (state.flags.includes(FLAGS.matchesDried)) {
          say('Wren', 'The hearth crackles. The matches are already dry.');
          emit('noop', {});
          return;
        }
        say('Wren', 'The fire is warm. Damp matches held near it would dry — if I had them in hand.');
        emit('noop', {});
        return;
      }
      default:
        say('Wren', 'Nothing to do here.');
        emit('noop', {});
    }
  }

  /** An inventory item used on a hotspot: the item-led half of every puzzle. */
  function useItemOn(itemId, hotspot) {
    const action = ACTION_BY_ID.get(
      hotspot.id === 'fireplace' ? 'dry-matches'
        : hotspot.id === 'lamp' && itemId === 'oil' ? 'oil-lamp'
        : hotspot.id === 'lamp' && itemId === 'cloth' ? 'clean-lens'
        : hotspot.id === 'lamp' && itemId === 'matchesDry' ? 'light-lamp'
        : hotspot.id === 'cupboard' && itemId === 'key' ? 'open-cupboard'
        : '',
    );
    if (!action || !canDo(action, state)) {
      // A near-miss with a helpful word is better than silence.
      if (hotspot.id === 'lamp' && itemId === 'matchesDamp') {
        say('Wren', 'These matches are soaked — they would only hiss. Dry them at the hearth.');
      } else if (hotspot.id === 'lamp' && itemId === 'matchesDry' && !state.flags.includes(FLAGS.lampOiled)) {
        say('Wren', lampEarlyLine(state));
      } else if (hotspot.id === 'lamp' && itemId === 'matchesDry') {
        say('Wren', lampEarlyLine(state));
      } else {
        say('Wren', wrongUseLine(itemId, hotspot.id));
      }
      emit('wrong', { item: itemId, hotspot: hotspot.id });
      return;
    }
    applyAction(action, hotspot);
    if (action.id === 'dry-matches') {
      say('Wren', 'Held to the hearth, the matches steam and dry. Ready to strike.');
      emit('pickup', { item: 'matchesDry' });
    } else if (action.id === 'oil-lamp') {
      say('Wren', 'Glug, glug. The lamp drinks to the line. She is ready for a flame — once the lens is clean.');
      emit('pour', {});
    } else if (action.id === 'clean-lens') {
      say('Wren', 'The cloth comes away grey; the lens shines like a held moon. Now she can throw her light.');
      emit('clean', {});
    } else if (action.id === 'light-lamp') {
      say('Old Tomas', 'Steady… steady… there! Oh, she burns beautiful, Wren.');
      emit('light', {});
      win();
    } else if (action.id === 'open-cupboard') {
      say('Wren', 'The key turns. Inside, on the top shelf: the oil can.');
      emit('unlock', {});
    }
  }

  function selectItem(itemId) {
    if (screen !== SCREEN_PLAY) return;
    selected = selected === itemId ? null : itemId;
    emit('select', { item: selected });
  }

  function advanceDialogue() {
    if (dialogueQueue.length > 0) {
      const next = dialogueQueue.shift();
      say(next.speaker, next.text);
    }
  }

  function hotspotAt(x, y) {
    for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
      const h = HOTSPOTS[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function inventoryHit(x, y) {
    // Inventory strip: one slot per item, laid out left to right.
    const slotW = 92;
    const slotH = 56;
    const startX = 24;
    const startY = 660;
    const index = Math.floor((x - startX) / slotW);
    if (index < 0 || index >= state.items.length) return null;
    if (y < startY || y > startY + slotH) return null;
    return state.items[index];
  }

  function toggleHints() {
    showHints = !showHints;
    emit('hints', { on: showHints });
  }

  function choresDone() {
    return LAMP_CHORES_COUNT(state);
  }

  function LAMP_CHORES_COUNT(s) {
    let n = 0;
    if (s.flags.includes(FLAGS.lampOiled)) n += 1;
    if (s.flags.includes(FLAGS.matchesDried)) n += 1;
    if (s.flags.includes(FLAGS.lensCleaned)) n += 1;
    return n;
  }

  function elapsedSeconds() {
    if (!startedAt) return 0;
    const end = wonAt || Date.now();
    return Math.max(0, Math.round((end - startedAt) / 1000));
  }

  return {
    get screen() { return screen; },
    get state() { return state; },
    get selected() { return selected; },
    get dialogue() { return dialogue; },
    get moves() { return moves; },
    get showHints() { return showHints; },
    get items() { return state.items.map((id) => ITEMS[id]); },
    start,
    useHotspot,
    selectItem,
    advanceDialogue,
    hotspotAt,
    inventoryHit,
    toggleHints,
    choresDone,
    elapsedSeconds,
    say,
  };
}

// The Last Light — every tuning number, colour and layout rect in one place.
// The scene is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The painted scene occupies the top; dialogue and inventory are bars below it. */
export const LAYOUT = {
  sceneHeight: 556,
  dialogueY: 556,
  dialogueHeight: 78,
  inventoryY: 634,
  inventoryHeight: 86,
};

/** Hand-painted dusk palette: warm lamp-light against a cold blue night. */
export const PALETTE = {
  wall: '#8a6a4e',
  wallDark: '#6d5138',
  wainscot: '#4a3423',
  floor: '#5d4128',
  floorDark: '#4a3018',
  stone: '#7d7468',
  stoneDark: '#5d554a',
  fireCore: '#ffd97a',
  fireMid: '#f08c2e',
  fireEdge: '#b34a1d',
  lampGlow: '#ffca6a',
  night: '#1c2b4a',
  nightDeep: '#101a30',
  sea: '#274b63',
  skyDusk: '#e8a06a',
  skyNight: '#2c3e63',
  brass: '#c9a24a',
  brassDark: '#8f6f2a',
  cloth: '#d8cfc0',
  text: '#f3e9d2',
  muted: '#c9b896',
  panel: '#241a12',
  panelEdge: '#c9a24a',
  hotspot: '#ffe9a8',
};

/** The painter's ink for outlines and the grain's colour. */
export const INK = '#2a1c10';
export const GRAIN = 'rgba(42, 28, 16, 0.10)';

/** Where the best (fastest) finish is kept between visits, this browser only. */
export const BEST_KEY = 'last-light.best-seconds';

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", Verdana, sans-serif';

/** Dialogue fades and the lamp's glow pulse, in milliseconds. */
export const TIMING = {
  dialogueCharMs: 18,
  glowPulseMs: 2400,
  fireFlickerMs: 90,
  dawnMs: 2600,
};

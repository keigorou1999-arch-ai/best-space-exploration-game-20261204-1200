// Every tuning number of Long Sounding in one place: the sector, the tug's handling, the contract
// clock, the scanner, harvesting, docking and the prices at the stations.

export const WORLD = { width: 9000, height: 6000, seed: 7 };

export const SHIP = {
  thrust: 150, // m/s² from the main engine
  turnRate: 3.4, // radians per second
  maxSpeed: 560,
  fuelPerSecond: 7,
  boostThrust: 2.1, // thrust multiplier while Shift is held
  boostFuel: 2.6, // fuel multiplier while boosting
  radius: 13,
  baseTank: 100,
  tankPerLevel: 40,
  maxHull: 100,
  sensorRange: 900,
  sensorPerLevel: 500,
};

export const TIME = {
  daysPerSecond: 0.1,
  contractDays: 50,
  harvestDaysPerSecond: 0.7,
  dockDays: 0.5,
  towDays: 6,
};

export const SCAN = { range: 320, rangePerLevel: 150, seconds: 2.6, fastFactor: 0.7, nebulaFactor: 0.6 };
export const HARVEST = { reach: 150, maxSpeed: 70 };
export const DOCK = { reach: 160, maxSpeed: 70 };
export const HIDDEN_SENSE = 400; // a cold hull, a lattice fragment or the Choir shows only this close
export const CRUISE = { slow: 230, fast: 460 };
export const FOG_CELL = 150;
export const START_CREDITS = 60;
export const CHOIR_BONUS = 600;

export const PRICES = { fuel: 1, relayFuel: 1.6, hull: 2 };

export const UPGRADES = [
  { id: 'tank', label: 'Long-range tanks', detail: '+40 fuel capacity', costs: [140, 260] },
  { id: 'scanner', label: 'Focused scanner head', detail: '+150 km reach, 30% faster scans', costs: [120] },
  { id: 'engine', label: 'Tuned injectors', detail: '20% less fuel per burn', costs: [180] },
  { id: 'sensor', label: 'Wide-field array', detail: '+500 km passive sensor reach', costs: [110] },
];

export const COLORS = {
  space: '#070b16',
  panel: 'rgba(11, 17, 32, 0.95)',
  rule: 'rgba(233, 220, 192, 0.26)',
  cream: '#e9dcc0',
  dim: '#958f7f',
  amber: '#f0a54a',
  teal: '#7cc6b0',
  rose: '#e0705c',
  gold: '#e6c36a',
  blue: '#8fb4e0',
};

export const FONTS = {
  label: '600 11px "Avenir Next", "Helvetica Neue", Arial, sans-serif',
  small: '12px "Avenir Next", "Helvetica Neue", Arial, sans-serif',
  mono: '12px "SF Mono", Menlo, Consolas, monospace',
  monoBig: '600 18px "SF Mono", Menlo, Consolas, monospace',
  serif: '"Iowan Old Style", Palatino, Georgia, serif',
};

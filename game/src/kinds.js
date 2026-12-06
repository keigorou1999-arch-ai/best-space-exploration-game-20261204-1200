// What each kind of star and site is: its look, its survey value, whether it can be harvested
// for fuel, and the field notes the survey log writes when it is scanned.

export const STAR_CLASSES = {
  red: { label: 'Red dwarf', color: '#ff8a5c', core: '#ffe0c8', radius: 55, weight: 0.35, heat: 6 },
  amber: { label: 'Amber star', color: '#ffb85a', core: '#fff2d6', radius: 70, weight: 0.35, heat: 8 },
  white: { label: 'White star', color: '#efe9da', core: '#ffffff', radius: 82, weight: 0.2, heat: 10 },
  blue: { label: 'Blue giant', color: '#9cc3ff', core: '#f0f6ff', radius: 95, weight: 0.1, heat: 14 },
};

export const KINDS = {
  barren: {
    label: 'Barren rock', data: 20, radius: [22, 34], gravity: 40, harvest: 0,
    palette: ['#5e544a', '#8a7d6f', '#b9ab98'],
    notes: ['basalt plains, old impact basins', 'airless, a dust of fine regolith', 'one crater wall 9 km high', 'iron-rich crust, magnetic anomaly'],
  },
  ice: {
    label: 'Ice moon', data: 30, radius: [16, 26], gravity: 30, harvest: 9,
    palette: ['#7fa2b8', '#cfe0e6', '#f6faf7'],
    notes: ['cracked water ice over a brine sea', 'plumes venting from the south pole', 'nitrogen frost, very clean volatiles'],
  },
  molten: {
    label: 'Molten world', data: 40, radius: [24, 34], gravity: 50, harvest: 0, heat: 5,
    palette: ['#2a1210', '#5a2a20', '#f2a04a'],
    notes: ['tidally heated, lava seas on the day side', 'sulphur rain, crust renewed every century', 'glowing rifts 400 km long'],
  },
  ocean: {
    label: 'Ocean world', data: 90, radius: [30, 40], gravity: 55, harvest: 0,
    palette: ['#1d4560', '#3f86a0', '#b59b62'],
    notes: ['liquid water, a thin nitrogen sky', 'island arcs and shallow green shelves', 'oxygen lines in the spectrum: worth a return crew'],
  },
  gas: {
    label: 'Gas giant', data: 45, radius: [56, 76], gravity: 70, harvest: 5,
    palette: ['#a87a52', '#e7cfa4', '#7a4c32'],
    notes: ['ammonia cloud decks, deuterium rich', 'a storm wider than three Earths', 'helium-3 in the upper bands'],
  },
  ringed: {
    label: 'Ringed giant', data: 60, radius: [50, 66], gravity: 65, harvest: 5,
    palette: ['#7d978f', '#dfe3cf', '#4f6b69'],
    notes: ['ring of water ice, sharp gaps cut by shepherd moons', 'pale methane bands, slow winds', 'rings 2 km thick, bright in the near infrared'],
  },
  derelict: {
    label: 'Derelict hull', data: 50, radius: [12, 12], gravity: 0, harvest: 0,
    notes: ['a dead survey tender, its log still readable', 'hull breached, reactor cold for decades'],
  },
  relic: {
    label: 'Lattice fragment', data: 120, radius: [16, 16], gravity: 0, harvest: 0,
    notes: ['a lattice of grown crystal, humming in the radio band', 'not made by any crew on record'],
  },
  choir: {
    label: 'The Choir', data: 400, radius: [28, 28], gravity: 0, harvest: 0,
    notes: ['the signal source: a ring of lattices singing in unison'],
  },
};

export const HARVESTABLE = new Set(['ice', 'gas', 'ringed']);
export const SOLID = new Set(['barren', 'ice', 'molten', 'ocean', 'gas', 'ringed']);

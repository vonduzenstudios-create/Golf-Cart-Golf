// The Deep Sea world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import coralReef from '../courses/reef.js';
import kelp from '../courses/kelp.js';
import atlantis from '../courses/atlantis.js';
import trench from '../courses/trench.js';
import whale from '../courses/whale.js';

export default {
  id: 'ocean', name: 'Deep Sea', icon: '🐙',
  describe: "Low-gravity golf on the sea bed: reefs, a kelp forest, a lost city, the deepest trench and the inside of a whale.",
  swatch: 'linear-gradient(#0d4f8c 45%, #1f9fc4 45% 65%, #ff8f7a 65% 75%, #f0dca0 75%)',
  holes: [coralReef, kelp, atlantis, trench, whale],
};

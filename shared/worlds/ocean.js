// The Deep Sea world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import coralReef from '../courses/reef.js';

export default {
  id: 'ocean', name: 'Deep Sea', icon: '🐙',
  describe: "Low-gravity golf on the sea bed: reefs, wrecks and sea creatures.",
  swatch: 'linear-gradient(#0d4f8c 45%, #1f9fc4 45% 65%, #ff8f7a 65% 75%, #f0dca0 75%)',
  holes: [coralReef],
};

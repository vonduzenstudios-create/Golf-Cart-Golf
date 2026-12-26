// The Castle Kingdom world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import castleSiege from '../courses/castle.js';

export default {
  id: 'castle', name: 'Castle Kingdom', icon: '🏰',
  describe: "Drawbridges, dungeons, siege engines and knights.",
  swatch: 'linear-gradient(#a9c8f0 40%, #8d93a3 40% 68%, #5da04a 68%)',
  holes: [castleSiege],
};

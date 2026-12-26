// The Ancient Egypt world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import tomb from '../courses/tomb.js';

export default {
  id: 'egypt', name: 'Ancient Egypt', icon: '🐫',
  describe: "Pyramids, tombs, quicksand and traps.",
  swatch: 'linear-gradient(#ffd98a 45%, #d99a3e 45% 62%, #f0c878 62%)',
  holes: [tomb],
};

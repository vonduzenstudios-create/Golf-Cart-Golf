// The Dinosaur Land world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import dinoValley from '../courses/dino.js';
import swamp from '../courses/swamp.js';
import fossil from '../courses/fossil.js';
import ptero from '../courses/ptero.js';
import meteor from '../courses/meteor.js';

export default {
  id: 'dino', name: 'Dinosaur Land', icon: '🦖',
  describe: "Longnecks, a spinosaur swamp, a fossil dig, pterosaur cliffs and the night the meteors came.",
  swatch: 'linear-gradient(#ffc27a 42%, #7a5a3c 42% 55%, #4f9a45 55%)',
  holes: [dinoValley, swamp, fossil, ptero, meteor],
};

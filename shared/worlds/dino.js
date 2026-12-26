// The Dinosaur Land world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import dinoValley from '../courses/dino.js';

export default {
  id: 'dino', name: 'Dinosaur Land', icon: '🦖',
  describe: "Longnecks, eggs, tar pits and a T. rex or two.",
  swatch: 'linear-gradient(#ffc27a 42%, #7a5a3c 42% 55%, #4f9a45 55%)',
  holes: [dinoValley],
};

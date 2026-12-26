// The Haunted Hills world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import hauntedManor from '../courses/haunted.js';
import witch from '../courses/witch.js';
import catacombs from '../courses/catacombs.js';
import clocktower from '../courses/clocktower.js';
import ghosttrain from '../courses/ghosttrain.js';

export default {
  id: 'haunted', name: 'Haunted Hills', icon: '👻',
  describe: "A creaky manor, a witch's swamp, bone-filled catacombs, a ghost train and a clock tower at midnight.",
  swatch: 'linear-gradient(#3a2460 45%, #f07c1e 45% 55%, #6b4ea0 55%)',
  holes: [hauntedManor, witch, catacombs, ghosttrain, clocktower],
};

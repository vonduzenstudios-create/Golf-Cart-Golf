// The Back Yard world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import backyard from '../courses/backyard.js';

export default {
  id: 'yard', name: 'Back Yard', icon: '🌻',
  describe: "Ant-size golf outdoors: sprinklers, mowers, mole holes and flower beds.",
  swatch: 'linear-gradient(#bfe6ff 40%, #b9824f 40% 55%, #6ec24f 55%)',
  holes: [backyard],
};

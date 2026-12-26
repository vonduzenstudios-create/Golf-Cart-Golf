// The Back Yard world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import backyard from '../courses/backyard.js';
import koipond from '../courses/koipond.js';
import treehouse from '../courses/treehouse.js';
import greenhouse from '../courses/greenhouse.js';
import campout from '../courses/campout.js';

export default {
  id: 'yard', name: 'Back Yard', icon: '🌻',
  describe: "Ant-size golf outdoors: sprinklers, a koi pond, a greenhouse, a treehouse and a night in the tent.",
  swatch: 'linear-gradient(#bfe6ff 40%, #b9824f 40% 55%, #6ec24f 55%)',
  holes: [backyard, koipond, greenhouse, treehouse, campout],
};

// The Big House world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import kitchen from '../courses/kitchen.js';
import bedroom from '../courses/bedroom.js';
import bathroom from '../courses/bathroom.js';
import livingroom from '../courses/livingroom.js';
import garage from '../courses/garage.js';

export default {
  id: 'house', name: 'Big House', icon: '🏠',
  describe: "Toy-size golf indoors: worktops, bedrooms, bathtubs, the piano and the garage.",
  swatch: 'linear-gradient(#f7d9a8 45%, #e2574c 45% 58%, #fff3dc 58%)',
  holes: [kitchen, bedroom, bathroom, livingroom, garage],
};

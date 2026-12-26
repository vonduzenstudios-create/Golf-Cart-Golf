// The Ancient Egypt world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import tomb from '../courses/tomb.js';
import nile from '../courses/nile.js';
import pyramid from '../courses/pyramid.js';
import suntemple from '../courses/suntemple.js';
import senet from '../courses/senet.js';

export default {
  id: 'egypt', name: 'Ancient Egypt', icon: '🐫',
  describe: "The river Nile, a trapped tomb, a temple of mirrors, a half-built pyramid and a giant board game.",
  swatch: 'linear-gradient(#ffd98a 45%, #d99a3e 45% 62%, #f0c878 62%)',
  holes: [nile, tomb, suntemple, pyramid, senet],
};

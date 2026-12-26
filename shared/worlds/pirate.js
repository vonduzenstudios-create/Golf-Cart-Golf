// The Pirate Seas world. To add a hole: import it here and append it to `holes` (five per world, played in this order).
import pirateCove from '../courses/pirate.js';
import pirateport from '../courses/pirateport.js';
import smugglers from '../courses/smugglers.js';
import treasuremap from '../courses/treasuremap.js';
import broadside from '../courses/broadside.js';

export default {
  id: 'pirate', name: 'Pirate Seas', icon: '🏴‍☠️',
  describe: "Shipwrecks, cannons, sea monsters and buried treasure.",
  swatch: 'linear-gradient(#a6e4ff 45%, #3ccf9a 45% 60%, #f6e2a8 60%)',
  holes: [pirateCove, pirateport, smugglers, treasuremap, broadside],
};

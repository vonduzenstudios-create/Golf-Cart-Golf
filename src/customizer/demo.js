// Standalone garage page (customizer.html), for working on carts without the game.

import { createCustomizer } from './index.js';

const customizer = createCustomizer({
  onDone(config) {
    console.log('Cart saved', config);
    // In the game this is where the menu comes back. Here we just reopen.
    setTimeout(() => customizer.open(), 300);
  },
});
customizer.open();

// handy for poking at it from the console
window.customizer = customizer;

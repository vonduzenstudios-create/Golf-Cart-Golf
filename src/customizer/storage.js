// Saving the player's cart in the browser.

import { sanitizeCartConfig, DEFAULT_CART_CONFIG } from '../cart/config.js';

export const CART_STORAGE_KEY = 'gcg.cart.v1';

/** The saved cart, or the default one. Always returns a complete, valid config. */
export function loadCartConfig() {
  try {
    const raw = globalThis.localStorage?.getItem(CART_STORAGE_KEY);
    if (raw) return sanitizeCartConfig(JSON.parse(raw));
  } catch {
    /* private mode, blocked storage or bad JSON: fall through */
  }
  return sanitizeCartConfig(DEFAULT_CART_CONFIG);
}

/** Saves the cart. Returns the sanitized config that was stored. */
export function saveCartConfig(config) {
  const clean = sanitizeCartConfig(config);
  try {
    globalThis.localStorage?.setItem(CART_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* storage unavailable: the choice just will not persist */
  }
  return clean;
}

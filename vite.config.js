import { defineConfig } from 'vite';

// Dev: Vite serves the client on :5173 and proxies the WebSocket to the game server on :3000.
// Prod: `npm run build` emits dist/, which server/index.js serves next to the WebSocket.
// base './' keeps asset URLs relative, so the same build works at a domain root (Render) and under a
// GitHub Pages subpath like /Golf-Cart-Golf/.
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});

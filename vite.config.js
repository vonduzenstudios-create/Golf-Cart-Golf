import { defineConfig } from 'vite';

// Dev: Vite serves the client on :5173 and proxies the WebSocket to the game server on :3000.
// Prod: `npm run build` emits dist/, which server/index.js serves next to the WebSocket.
export default defineConfig({
  server: {
    port: 5173,
    proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});

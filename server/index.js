// Scaffold server stub. Replaced by the real game server.
import http from 'node:http';
const port = process.env.PORT || 3000;
http.createServer((req, res) => res.end('Golf Cart Golf server')).listen(port, () => console.log('listening on', port));

// ═══════════════════════════════════════════════════════════════════════════════
// Daneel — Custom Node.js Server
// Runs Next.js + WebSocket on the same port.
// ═══════════════════════════════════════════════════════════════════════════════
require('dotenv').config({ path: '.env.local' });

const { createServer }      = require('http');
const { parse }             = require('url');
const next                  = require('next');
const { WebSocketServer }   = require('ws');
const { createOrchestrator } = require('./lib/ws-orchestrator');

const port     = parseInt(process.env.PORT || '3050', 10);
const hostname = '0.0.0.0';

const app    = next({ dev: false, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    const parsedUrl = parse(req.url, true);
    await handle(req, res, parsedUrl);
  });

  // WebSocket server — attached to the same HTTP server
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url);
    if (pathname === '/daneel-ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const orch = createOrchestrator(ws);
    orch.onVisitorConnect();

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        orch.onVisitorMessage(msg);
      } catch (e) {
        console.error('[WS] Parse error:', e.message);
      }
    });

    ws.on('close', () => {
      orch.onVisitorDisconnect();
    });

    ws.on('error', (e) => {
      console.error('[WS] Error:', e.message);
    });
  });

  httpServer.listen(port, hostname, () => {
    console.log(`> Daneel ready on http://localhost:${port}`);
    console.log(`> WebSocket on ws://localhost:${port}/daneel-ws`);
  });

}).catch((err) => {
  console.error('[Daneel] Failed to start:', err);
  process.exit(1);
});

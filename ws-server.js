const WebSocket = require('ws');
const http = require('http');

const server = http.createServer((req, res) => {
  // POST /push — internal API for backend to push to browsers
  if (req.method === 'POST' && req.url === '/push') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      try {
        const msg = JSON.parse(body);
        // broadcast to all connected ws clients (or filter by sessionId)
        broadcast(msg);
        res.writeHead(200); res.end('ok');
      } catch(e) { res.writeHead(400); res.end('bad json'); }
    });
    return;
  }
  // GET /status
  if (req.url === '/status') {
    res.writeHead(200, {'Content-Type':'application/json'});
    res.end(JSON.stringify({ clients: wss.clients.size, uptime: process.uptime() }));
    return;
  }
  res.writeHead(404); res.end();
});

const wss = new WebSocket.Server({ server });

function broadcast(msg, excludeWs) {
  const data = JSON.stringify(msg);
  wss.clients.forEach(client => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

wss.on('connection', (ws) => {
  console.log('[WS] client connected, total:', wss.clients.size);
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      // relay messages from browser to other backends if needed
      console.log('[WS] from browser:', msg.type);
    } catch(e) {}
  });
  ws.on('close', () => console.log('[WS] client disconnected, total:', wss.clients.size));
});

server.listen(3051, () => console.log('[Daneel WS] running on :3051'));

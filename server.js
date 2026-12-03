const WebSocket = require('ws');
const http = require('http');

// CHANGE THIS: use only letters and numbers, 12+ characters
const SECRET = '123456';

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname !== '/' || url.searchParams.get('key') !== SECRET) {
    res.writeHead(200, {'Content-Type': 'text/plain'});
    return res.end('OK');
  }
  res.writeHead(200, {'Content-Type': 'text/html'});
  res.end(`<body style="margin:0;background:#000">
<img id="v" style="width:100%">
<script>
const k = new URLSearchParams(location.search).get('key');
const ws = new WebSocket('wss://' + location.host + '/view?key=' + k);
let last;
ws.onmessage = e => {
  const u = URL.createObjectURL(e.data);
  v.src = u;
  if (last) URL.revokeObjectURL(last);
  last = u;
};
</script></body>`);
});

const cam = new WebSocket.Server({ noServer: true });
const viewers = new WebSocket.Server({ noServer: true });

server.on('upgrade', (req, sock, head) => {
  const url = new URL(req.url, 'http://x');
  if (url.searchParams.get('key') !== SECRET) return sock.destroy();
  let wss = null;
  if (url.pathname === '/cam') wss = cam;
  else if (url.pathname === '/view') wss = viewers;
  if (!wss) return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => wss.emit('connection', ws));
});

cam.on('connection', ws => {
  console.log('CAMERA CONNECTED');
  ws.on('close', () => console.log('CAMERA DISCONNECTED'));
  ws.on('message', data => {
    viewers.clients.forEach(c => {
      if (c.readyState === 1 && c.bufferedAmount < 200000) c.send(data);
    });
  });
});
server.listen(process.env.PORT || 3000);

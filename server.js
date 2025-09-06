// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const chokidar = require('chokidar');
const fs = require('fs');
const YAML = require('yaml');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

function readYaml(path = './ui.yaml') {
  try {
    const text = fs.readFileSync(path, 'utf8');
    const doc = YAML.parse(text);
    return doc && doc.components ? doc : { components: [] };
  } catch (e) {
    console.error('[server] YAML parse error:', e && e.message ? e.message : e);
    return { components: [] };
  }
}

let lastLayoutJson = null;
function broadcastLayout() {
  const layout = readYaml('./ui.yaml');
  const json = JSON.stringify(layout);
  if (json !== lastLayoutJson) {
    lastLayoutJson = json;
    io.emit('layout', layout);
    console.log('[server] broadcast layout —', (layout.components || []).length, 'components');
  } else {
    // unchanged
  }
}

// init watcher
const watcher = chokidar.watch('./ui.yaml', { ignoreInitial: false });
watcher.on('all', (event, path) => {
  console.log('[watcher]', event, path);
  // small debounce to allow atomic saves
  setTimeout(broadcastLayout, 40);
});

io.on('connection', (socket) => {
  console.log('[server] client connected');
  socket.emit('layout', readYaml('./ui.yaml'));
  socket.on('request_layout', () => socket.emit('layout', readYaml('./ui.yaml')));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server started — visit http://localhost:${PORT}`));

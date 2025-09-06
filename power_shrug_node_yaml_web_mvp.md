# PowerShrug — Node YAML Web MVP (Repo Skeleton)

This document contains a ready-to-copy Git repository layout for the simplified PowerShrug MVP: a Node.js server watches a YAML file and broadcasts the parsed layout to connected browsers which render components using plain DOM/CSS.

---

## Repo tree

```
powershrug-mvp/
├── package.json
├── server.js
├── ui.yaml
├── README.md
├── .gitignore
└── public/
    ├── index.html
    └── assets/
        └── (put images/fonts here)
```

---

## package.json

```json
{
  "name": "powershrug-mvp",
  "version": "0.1.0",
  "description": "PowerShrug YAML -> Browser renderer (MVP)",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "keywords": [],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "chokidar": "^3.5.3",
    "express": "^4.18.2",
    "socket.io": "^4.7.2",
    "yaml": "^2.2.2"
  }
}
```

> Note: versions are examples — `npm install` will resolve compatible versions.

---

## server.js

```js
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
```

---

## public/index.html

```html
<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PowerShrug — MVP</title>
  <style>
    html,body{height:100%;margin:0;background:#111;color:#eee;font-family:system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif}
    #stage{position:relative;width:100%;height:100%;overflow:hidden}
    .component{position:absolute;box-sizing:border-box;padding:6px}
    .heading{font-weight:700;font-size:2.2rem}
    .text{font-size:1rem;white-space:pre-wrap}
    .image img{width:100%;height:100%;object-fit:contain;display:block}
  </style>
</head>
<body>
  <div id="stage"></div>
  <script src="/socket.io/socket.io.js"></script>
  <script>
    const socket = io();
    const stage = document.getElementById('stage');

    function clearStage() { stage.innerHTML = ''; }

    function applyLayout(el, comp) {
      const [x, y] = comp.position || [0, 0];
      const [w, h] = comp.size || [0.1, 0.1];
      el.style.left = (x * 100) + '%';
      el.style.top  = (y * 100) + '%';
      el.style.width = (w * 100) + '%';
      el.style.height = (h * 100) + '%';
      el.style.zIndex = (comp.z || 0);
    }

    function render(components) {
      clearStage();
      components = (components || []).slice().sort((a,b) => (a.z||0) - (b.z||0));
      for (const comp of components) {
        const el = document.createElement('div');
        el.className = 'component ' + (comp.type || '');
        el.dataset.id = comp.id || '';
        applyLayout(el, comp);

        if (comp.type === 'image' && comp.path) {
          el.classList.add('image');
          const img = document.createElement('img');
          img.src = comp.path;
          img.alt = comp.id || '';
          el.appendChild(img);
        } else if (comp.type === 'heading') {
          el.classList.add('heading');
          el.textContent = comp.text || '';
        } else {
          el.classList.add('text');
          el.textContent = comp.text || '';
        }

        stage.appendChild(el);
      }
    }

    socket.on('layout', (layout) => {
      console.log('[client] layout received', layout);
      render(layout.components || []);
    });

    window.addEventListener('resize', () => socket.emit('request_layout'));
  </script>
</body>
</html>
```

---

## ui.yaml (example)

```yaml
components:
  - id: title
    type: heading
    text: "PowerShrug"
    position: [0.05, 0.05]
    size: [0.9, 0.12]
    z: 10

  - id: avatar
    type: image
    path: "/assets/logo.png"
    position: [0.8, 0.75]
    size: [0.15, 0.15]
    z: 5

  - id: body
    type: text
    text: "Edit ui.yaml and save. The browser will update automatically.\nNormalized coords: [x, y] 0..1"
    position: [0.05, 0.22]
    size: [0.9, 0.5]
    z: 1
```

Place local images referenced by `path` in `public/assets/` (or adjust paths).

---

## .gitignore

```
node_modules/
.DS_Store
.env
```

---

## README.md (quick start)

```md
# PowerShrug - Node YAML Web MVP

Quick demo server: edit `ui.yaml`, save, and watch the browser update.

## Setup

```bash
git clone <this-repo>
cd powershrug-mvp
npm install
npm start
# then open http://localhost:3000
```

## How it works
- `server.js` watches `ui.yaml` and broadcasts the parsed layout via Socket.IO.
- `public/index.html` receives the layout and creates absolutely-positioned DOM nodes for each component.

## Extending
- Swap DOM renderer for Konva/Pixi for canvas-based rendering.
- Add endpoints to let the browser post edits and persist them back to `ui.yaml`.
```

---

## Next steps / Suggestions
- Add YAML validation (JSON Schema or simple checks) to give helpful errors on parse failures.
- Add a small Node script to create example assets in `public/assets/` (logo.png) so the example is immediately visible.
- If you want a downloadable zip or a GitHub repo created with these files, tell me and I can produce a zip you can download.

---

*End of skeleton.*


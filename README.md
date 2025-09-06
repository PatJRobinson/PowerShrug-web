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

## ToDo
- set background colour
- set text colour, size and font
    - 'text' components explicitly have live in a text box
    - text box has 'background colour' (default is the slide background colour) and 'outline' (default is none)
    - 'outline' has weight, style and colour
- 'size' field appears to have no effect on text components
    - this should set the size of the text box, applying wrapping and displaying `...` on overflow
    - then, `textsize`/`fontsize` should be used to set the size of the actual typeface
- apply layout (e.g., scan ~/config/powershrug/layouts, merge layout file with current file, overwriting any conflicts)
- macros like 'heading' and 'subheading' to quickly add these
- support for basic shapes (svg) such as rectangles, circles and triangles

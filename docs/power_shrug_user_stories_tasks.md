# PowerShrug — User Stories, Technical Requirements & Tasks

This document captures the product-level user stories, technical requirements, and a task breakdown for the PowerShrug project based on our entire conversation so far. It’s formatted as Markdown (downloadable) and includes mermaid diagrams to visualise flows and components.

---

## Table of contents
- Overview
- Personas
- Epics
- User stories (with acceptance criteria)
- Technical requirements (linked IDs)
- Mapping: which user stories each technical requirement supports
- Tasks (with links to user stories / technical reqs)
- Milestones & Releases
- Diagrams (Mermaid): component, sequence, flow
- Notes & assumptions

---

## Overview
PowerShrug is a lightweight system that renders a declarative YAML UI description into a live preview in a browser. The YAML file is the source of truth. The server watches for updates (via file watch, optional temp-file or HTTP live buffer) and broadcasts parsed layouts to connected browsers for rendering. The system should be modular so backends can be swapped (console renderer, in-app GUI, or web renderer). The app is designed to remain as stateless as possible: YAML is the canonical source, runtime caches may be used for assets only.

---

## Personas
- **Author**: edits the YAML (in `nvim`) and expects near-instant preview updates while typing. Wants cursor-based highlighting and accurate, non-destructive workflow.
- **Developer**: extends or swaps renderers, configures layouts or macros, and adds features.
- **Viewer**: watches the rendered output in a browser (or other renderer) to validate appearance.

---

## Epics
1. Live preview from YAML edits (fast feedback loop)
2. Declarative YAML schema and macros for common layouts
3. Modular, swappable rendering backends (DOM, canvas, console) and clear separation of concerns
4. Visual styling features: background, text styles, outlines, shapes
5. Editor integration for cursor/metadata (highlighting)
6. Project configuration: layout presets, macros, and merge rules

---

## User stories
Each story has an ID for linking from technical requirements and tasks.

### US-001 — Live preview on edit (non-destructive)
**As a** Author
**I want** to see the browser preview update as I type in my YAML buffer without overwriting my real YAML file until I explicitly save
**So that** I can iterate quickly without fear of accidental writes

**Acceptance criteria**
- Preview updates while typing in `nvim` (near-instant, debounced).
- The canonical YAML file is not modified by the preview mechanism.
- If using temp-file approach, temp files are cleaned up on exit.
- If using HTTP/IPC approach, server receives buffer contents and broadcasts layout.

### US-002 — YAML as single source of truth
**As a** Developer
**I want** the YAML file to remain the single source of truth, with the server stateless (apart from asset caches)
**So that** different clients/backends always render the same desired state

**Acceptance criteria**
- Server broadcasts parsed YAML to clients; server does not persist application state beyond cache.
- Clients render solely from the latest parsed YAML + optional ephemeral metadata.

### US-003 — Cursor-based highlighting metadata
**As an** Author
**I want** cursor position metadata from my editor to be available to the preview client
**So that** the preview can highlight the current component under the cursor

**Acceptance criteria**
- Cursor metadata is transmitted alongside live buffer previews (via temp meta file or HTTP POST or websocket message).
- Client can receive `meta` events and use them to highlight components.

### US-004 — Basic component CRUD in YAML
**As an** Author
**I want** to declare components (text, heading, image, shape) in YAML and create/update/delete them by editing the file
**So that** I can manage every UI element declaratively

**Acceptance criteria**
- YAML schema supports components with `id`, `type`, `position`, `size`, `z`, and component-specific properties.
- Adding/removing entries in YAML appears/disappears in preview after edit.

### US-005 — Styling controls per component
**As an** Author
**I want** to set background colour, text colour, font, font-size, outlines and box background per component
**So that** I can tune visuals per element

**Acceptance criteria**
- YAML fields map to CSS/rendering properties (background, text_color, font_family, text_size, outline weight/style/color).
- Preview reflects these styles.

### US-006 — Text box sizing vs font sizing & ellipsis
**As an** Author
**I want** `size` to control the text box and `text_size`/`font_size` to control type size, with overflow truncated with `...`
**So that** I can design boxes that constrain text layout with predictable wrapping

**Acceptance criteria**
- Text boxes wrap content within box area.
- Overflow behavior supports an `ellipsis` property; single-line and multiline clamping supported (webkit or JS fallback).
- `size` sets box; `text_size` sets font size.

### US-007 — Shapes support
**As an** Author
**I want** to define basic shapes (rect, circle, triangle) with fill, stroke and stroke_width
**So that** I can add simple decorative or layout primitives

**Acceptance criteria**
- YAML `type: shape` with `shape: rect|circle|triangle` renders in preview as SVG elements.
- Stroke and fill properties respected.

### US-008 — Macros & layout presets
**As a** Developer/Author
**I want** macros (eg `heading`, `subheading`) and layout presets loaded from `~/config/powershrug/layouts` that can be merged with the current YAML
**So that** I can reuse common layouts and quickly create content

**Acceptance criteria**
- Server expands macros into concrete component definitions before broadcast.
- If `use_layout` is declared, the server merges the chosen preset with current YAML; conflict resolution policy documented.

### US-009 — Switchable backends (console, GUI, web)
**As a** Developer
**I want** the rendering backend to be swappable so I can run a console dummy renderer, an in-app GUI frontend, or a browser renderer
**So that** the same YAML can be previewed in different environments

**Acceptance criteria**
- Core parsing and preprocessing logic is separated from rendering adapters.
- At least two adapters exist: browser (web socket) and console dumper (prints full state on changes).

---

## Technical requirements (TR)
Each technical requirement ID maps to stories.

- TR-01: Use **Node.js server** with `chokidar` (or similar) for file watching and `socket.io` for live update broadcast. (Supports US-001, US-004, US-005)
- TR-02: YAML parsing with `yaml` or `js-yaml`. (Supports US-004, US-006)
- TR-03: Optionally support buffer POST (HTTP `/live`) endpoint for immediate preview from editor. (Supports US-001, US-003)
- TR-04: Use DOM rendering (absolutely-positioned elements) as default renderer; optional canvas libs (Konva/Pixi) for advanced features. (Supports US-009, US-005, US-007)
- TR-05: Keep server stateless: YAML is source-of-truth; server caches only static assets. (Supports US-002)
- TR-06: Implement macro expansion & layout preset merge on server prior to broadcasting. Preset path: `~/.config/powershrug/layouts/` or `~/config/powershrug/layouts/`. (Supports US-008)
- TR-07: Provide metadata channel (socket event `meta`) for cursor information and ephemeral metadata. (Supports US-003)
- TR-08: Implement CSS mapping: `background`, `text_color`, `font_family`, `text_size`, `outline` → `border`. (Supports US-005)
- TR-09: Implement text overflow handling: prefer `-webkit-line-clamp`, fallback to JS truncation. (Supports US-006)
- TR-10: Shape rendering via inline SVG (rect, circle, triangle). (Supports US-007)
- TR-11: Console backend that prints full application state on each change. (Supports US-009)
- TR-12: Editor-side helpers (Neovim snippets) for temp-file autosave or POSTing buffer. (Supports US-001, US-003)
- TR-13: Provide a clear schema (YAML spec) and example files under `examples/`. (Supports US-004, US-005)

---

## Mapping: User stories ↔ Technical requirements
(Short mapping table)

- US-001 → TR-01, TR-03, TR-12
- US-002 → TR-05, TR-02
- US-003 → TR-07, TR-03, TR-12
- US-004 → TR-02, TR-13
- US-005 → TR-08, TR-04
- US-006 → TR-02, TR-09, TR-04
- US-007 → TR-10, TR-04
- US-008 → TR-06, TR-13
- US-009 → TR-04, TR-11, TR-05

---

## Tasks
Each task is small enough to be a ticket; they link to one or more stories & TRs. I include recommended priority and an estimate (T-shirt: S/M/L) for planning.

### TSK-001: Create repository skeleton & README
- Links: US-002, TR-01, TR-13
- Priority: High
- Size: S
- Description: Create project skeleton, basic `server.js`, `public/index.html`, `ui.yaml` example, and README with quick-start.

### TSK-002: Implement YAML watcher + broadcast (basic)
- Links: US-001, US-004, TR-01, TR-02
- Priority: High
- Size: S
- Description: Node server with chokidar, parse YAML, broadcast `layout` via socket.io.

### TSK-003: Implement DOM renderer (client) with normalized coords
- Links: US-004, US-005, TR-04
- Priority: High
- Size: S
- Description: Client renders components with absolute positioning, z-index, default styles.

### TSK-004: Add component styling (background, text color, font, outline)
- Links: US-005, TR-08
- Priority: High
- Size: S
- Description: Map YAML properties to CSS; support `outline` object → `border`.

### TSK-005: Add shapes rendering (SVG)
- Links: US-007, TR-10
- Priority: Medium
- Size: S
- Description: Render rect/circle/triangle shapes via inline SVG.

### TSK-006: Implement `text_size` vs `size` behavior and `ellipsis`
- Links: US-006, TR-09
- Priority: High
- Size: M
- Description: Text box respects `size` for layout; `text_size` controls font size; implement `ellipsis` via CSS and JS fallback.

### TSK-007: Implement macro expansion engine (server)
- Links: US-008, TR-06
- Priority: Medium
- Size: M
- Description: Server transforms `macro: heading` or `use_layout` into concrete components before broadcasting.

### TSK-008: Implement layout preset loading and merge rules
- Links: US-008, TR-06
- Priority: Medium
- Size: M
- Description: Load preset YAML files from `~/config/powershrug/layouts`, merge with current parsed YAML using id-based override.

### TSK-009: Add `meta` channel & Neovim helper for buffer POST
- Links: US-001, US-003, TR-03, TR-07, TR-12
- Priority: Medium
- Size: M
- Description: Add `/live` HTTP endpoint and Neovim curl-job snippet to POST buffer and cursor metadata; emit `meta` to clients.

### TSK-010: Implement console dummy renderer backend
- Links: US-009, TR-11
- Priority: Low
- Size: S
- Description: Add a command-line mode that prints "Entity XX created" and the full state when layout changes.

### TSK-011: Add examples & schema docs
- Links: US-004, US-005, TR-13
- Priority: High
- Size: S
- Description: Add example YAMLs for headings, shapes, macros and layout presets; produce a JSON Schema or simple spec file.

### TSK-012: Add editor temp-file autosave snippet (fallback)
- Links: US-001, TR-12
- Priority: Low
- Size: S
- Description: Provide the `init.lua` snippet for writing preview temp-files on `TextChanged` events.

### TSK-013: Implement JS fallback truncator (if needed)
- Links: US-006, TR-09
- Priority: Low
- Size: M
- Description: JS utility to truncate long text to fit a box and append ellipsis; use only if CSS clamp isn’t sufficient.

### TSK-014: Integrate font loading & asset caching
- Links: US-005, TR-05
- Priority: Low
- Size: M
- Description: Provide `@font-face` setup in `public` and server caches for local assets; ensure server is safe to serve local images.

---

## Milestones & Releases
- **M0 — Repo & basic preview**: TSK-001, TSK-002, TSK-003, TSK-011.
- **M1 — Styling, shapes & ellipsis**: TSK-004, TSK-005, TSK-006.
- **M2 — Macros & presets**: TSK-007, TSK-008.
- **M3 — Editor integration & meta**: TSK-009, TSK-012.
- **M4 — Backends & polishing**: TSK-010, TSK-013, TSK-014.

---

## Diagrams

### Component diagram
```mermaid
graph TD
  A[Editor (nvim)] -->|POST /temp or /live| B[Node server]
  A -->|writes preview temp file| C[Preview file]
  B -->|socket.io broadcast| D[Browser client]
  B -->|console mode| E[Console renderer]
  D -->|cursor highlight| F[DOM renderer]
  B -->|reads| G[Layout presets dir]
```

### Sequence: live edit -> preview (HTTP POST mode)
```mermaid
sequenceDiagram
  Editor->>Server: POST /live {yaml, meta}
  Server->>Server: parse YAML, expand macros, merge layouts
  Server->>Clients: emit layout (socket.io)
  Server->>Clients: emit meta (socket.io)
  Client->>DOM: render layout, highlight based on meta
```

### Flow: merge & macro expansion
```mermaid
flowchart TD
  YAML_FILE --> PARSER[Parse YAML]
  PARSER --> MERGER{use_layout?}
  MERGER -- yes --> LOAD_PRESET[load preset YAML]
  LOAD_PRESET --> MERGE[merge with content]
  MERGER -- no --> SKIP
  MERGE --> MACRO_EXPAND[expand macros]
  SKIP --> MACRO_EXPAND
  MACRO_EXPAND --> BROADCAST[emit layout & meta]
```

---

## Notes & assumptions
- Default coordinates are **normalized** [0..1] for both position and size; client maps to viewport pixels.
- YAML is the canonical source. We treat server as stateless to match your preference—only caches assets.
- Editor integrations: two viable approaches — temp-file autosave (easiest) or POST/IPC (recommended for performance & cleanliness).
- This doc prioritises modularity and small, testable tasks.

---

If you want, I can:
- produce a ZIP of this markdown file, or
- convert this into GitHub issues (one issue per task) and output the `gh` CLI commands you can paste, or
- generate a lightweight CSV/Backlog file for import into Jira/Trello.

---

*End of document.*


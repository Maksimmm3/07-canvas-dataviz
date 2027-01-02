# Canvas Dataviz

**CSV viewer with table and Canvas charts — vanilla HTML, CSS, JavaScript, and Node.js.**

A small data visualization tool: upload a CSV file, see it parsed into a table, and explore it as a bar chart rendered on Canvas 2D. Parsing happens in a Web Worker so the UI never freezes.

## Features

- **CSV upload** — reads a local file via `FileReader`, no server-side upload.
- **Web Worker parsing** — CSV parsing runs off the main thread; the UI stays responsive for large files.
- **Table view** — parsed rows rendered as an HTML table with safe text rendering (`textContent`, no `innerHTML`).
- **Bar chart on Canvas 2D** — selected numeric column plotted as bars, with axes, value labels, and category labels.
- **Column selector** — choose any numeric column to chart; non-numeric columns are marked in the dropdown.
- **Animated chart** — bars grow from zero with `requestAnimationFrame` and an ease-out curve.
- **Responsive canvas** — adapts to container width on resize.
- **Retina-ready** — `devicePixelRatio` handling for crisp rendering on high-DPI displays.
- **Automatic column detection** — finds the first numeric column (starting from the second) to chart.
- **RFC 4180 CSV parsing** — handles quoted fields, escaped quotes (`""`), and line breaks inside quotes.
- **PNG export** — download the current chart as a PNG file via `canvas.toDataURL`.

## Tech Stack

| Layer    | Technology                                                                                         |
| -------- | -------------------------------------------------------------------------------------------------- |
| Frontend | HTML5, CSS3, Vanilla JavaScript (`FileReader`, `Canvas 2D`, `Web Worker`, `requestAnimationFrame`) |
| Backend  | Node.js (`http`, `fs`, `path`) — static file serving only                                          |
| Parsing  | Custom CSV parser in a Web Worker                                                                  |

## Why vanilla?

No frameworks, no chart libraries (Chart.js, D3), no build step, no `npm install`.

The goal is to understand what happens under the hood:

- CSV parsing runs in a Web Worker, not the main thread — the UI stays responsive.
- The chart is drawn directly on Canvas 2D with `fillRect`, `fillText`, and `requestAnimationFrame` — no chart library.
- Retina rendering is handled manually with `devicePixelRatio` and `ctx.setTransform`.

## Project Structure

```text
canvas-dataviz/
├── server.js          # Static file server (no API)
├── public/
│   ├── index.html     # Markup
│   ├── style.css      # Styles
│   ├── script.js      # Main thread: file input, table, Canvas chart
│   └── worker.js      # Web Worker: CSV parsing
├── .gitignore
└── README.md
```

## Getting Started

### Requirements

- Node.js 18+

### Installation

```bash
git clone <repo-url>
cd canvas-dataviz
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Upload a CSV file. The first row is treated as headers. The first numeric column (starting from the second) is plotted as a bar chart.

### Example CSV

```csv
name,value
Apples,10
Bananas,25
Cherries,15
Dates,30
```

## Architecture

- **Parsing off the main thread** — `worker.js` receives the raw text via `postMessage`, parses it, and sends the rows back. The main thread never blocks on parsing, even for large files.
- **Safe rendering** — table cells are created with `document.createElement` and filled with `textContent`. No `innerHTML` with file data, so a malicious CSV cannot inject HTML.
- **Canvas over SVG** — the chart is drawn on Canvas 2D, not built as DOM. This is the point of the project: to work with the 2D context directly rather than delegate to a library.
- **Animation with `requestAnimationFrame`** — bars grow from zero over 500 ms with an ease-out cubic curve. The browser syncs frames with the display and pauses when the tab is hidden.
- **DPR handling** — `canvas.width = cssWidth * devicePixelRatio`, and `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` scales all drawing coordinates. The chart is crisp on Retina displays without changing the drawing code.
- **Column selection** — the dropdown lists all columns; numeric ones are charted, non-numeric ones are marked. The first numeric column (starting from index 1) is selected by default. The first column is assumed to be category labels.

## Known Limitations

- **Labels may still overlap at extreme density** — beyond ~25 bars, every second label is skipped to keep the chart readable.
- **No file size limit** — a very large CSV could exhaust memory in the Worker.

## License

MIT

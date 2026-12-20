# Canvas Dataviz

**CSV viewer with table and Canvas charts — vanilla HTML, CSS, JavaScript, and Node.js.**

A small data visualization tool: upload a CSV file, see it parsed into a table, and explore it as a bar chart rendered on Canvas 2D. Parsing happens in a Web Worker so the UI never freezes.

## Status

🚧 Scaffold. Project structure and README only.

## Planned

- HTTP server with static file serving
- CSV file input and parsing
- Web Worker for parsing (off the main thread)
- Table rendering
- Bar chart on Canvas 2D
- Animation with `requestAnimationFrame`
- Responsive canvas with `devicePixelRatio` handling

## Why vanilla?

No frameworks, no chart libraries, no build step. Canvas 2D, Web Workers, and File API are used directly.

self.addEventListener('message', (e) => {
  const { text } = e.data;
  const rows = parseCsv(text);
  self.postMessage({ rows });
});

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  return lines.map((line) => line.split(','));
}

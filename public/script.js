const fileInput = document.getElementById('csv-input');
const outputEl = document.getElementById('output');

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.addEventListener('load', () => {
    const text = reader.result;
    const rows = parseCsv(text);
    outputEl.textContent = JSON.stringify(rows, null, 2);
  });

  reader.addEventListener('error', () => {
    outputEl.textContent = 'Error reading file';
  });

  reader.readAsText(file);
});

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  return lines.map((line) => line.split(','));
}

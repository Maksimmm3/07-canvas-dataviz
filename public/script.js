const fileInput = document.getElementById('csv-input');
const outputEl = document.getElementById('output');

const worker = new Worker('worker.js');

worker.addEventListener('message', (e) => {
  const { rows } = e.data;
  outputEl.textContent = JSON.stringify(rows, null, 2);
});

worker.addEventListener('error', (e) => {
  outputEl.textContent = `Worker error: ${e.message}`;
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.addEventListener('load', () => {
    worker.postMessage({ text: reader.result });
  });

  reader.addEventListener('error', () => {
    outputEl.textContent = 'Error reading file';
  });

  reader.readAsText(file);
});

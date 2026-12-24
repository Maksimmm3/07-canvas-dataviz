const fileInput = document.getElementById('csv-input');
const tableContainer = document.getElementById('table-container');

const worker = new Worker('worker.js');

worker.addEventListener('message', (e) => {
  const { rows } = e.data;
  renderTable(rows);
});

worker.addEventListener('error', (e) => {
  tableContainer.textContent = `Worker error: ${e.message}`;
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.addEventListener('load', () => {
    worker.postMessage({ text: reader.result });
  });

  reader.addEventListener('error', () => {
    tableContainer.textContent = 'Error reading file';
  });

  reader.readAsText(file);
});

function renderTable(rows) {
  tableContainer.innerHTML = '';

  if (rows.length === 0) {
    tableContainer.textContent = 'CSV is empty';
    return;
  }

  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const cell of rows[0]) {
    const th = document.createElement('th');
    th.textContent = cell;
    headerRow.appendChild(th);
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let i = 1; i < rows.length; i++) {
    const tr = document.createElement('tr');
    for (const cell of rows[i]) {
      const td = document.createElement('td');
      td.textContent = cell;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  tableContainer.appendChild(table);
}

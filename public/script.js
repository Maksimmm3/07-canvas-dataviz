const fileInput = document.getElementById('csv-input');
const tableContainer = document.getElementById('table-container');

const worker = new Worker('worker.js');

worker.addEventListener('message', (e) => {
  const { rows } = e.data;
  renderTable(rows);
  populateColumnSelect(rows);
  renderChart(rows);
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

function populateColumnSelect(rows) {
  columnSelect.innerHTML = '';

  if (rows.length < 2) {
    columnSelect.disabled = true;
    return;
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);

  for (let col = 0; col < headers.length; col++) {
    const option = document.createElement('option');
    option.value = col;

    const isNumeric = dataRows.every(
      (r) => r[col] !== '' && !isNaN(Number(r[col])),
    );
    option.textContent = isNumeric
      ? headers[col]
      : `${headers[col]} (not numeric)`;

    columnSelect.appendChild(option);
  }

  let defaultCol = -1;
  for (let col = 1; col < headers.length; col++) {
    const isNumeric = dataRows.every(
      (r) => r[col] !== '' && !isNaN(Number(r[col])),
    );
    if (isNumeric) {
      defaultCol = col;
      break;
    }
  }

  if (defaultCol !== -1) {
    columnSelect.value = String(defaultCol);
  }
  columnSelect.disabled = false;
}

const canvas = document.getElementById('chart');
const ctx = canvas.getContext('2d');
const columnSelect = document.getElementById('column-select');

let lastRows = null;

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const cssWidth = rect.width || 800;
  const cssHeight = Math.round(cssWidth * 0.5);

  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  canvas.style.height = `${cssHeight}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (lastRows) {
    renderChart(lastRows);
  }
}

window.addEventListener('resize', resizeCanvas);

function renderChart(rows) {
  lastRows = rows;

  if (rows.length < 2) {
    const cssWidth = canvas.width / (window.devicePixelRatio || 1);
    const cssHeight = canvas.height / (window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    return;
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);

  const valueCol = Number(columnSelect.value);
  if (Number.isNaN(valueCol)) return;

  const isNumeric = dataRows.every(
    (r) => r[valueCol] !== '' && !isNaN(Number(r[valueCol])),
  );
  if (!isNumeric) {
    drawMessage('Selected column is not numeric');
    return;
  }

  const labels = dataRows.map((r) => r[0]);
  const values = dataRows.map((r) => Number(r[valueCol]));

  drawBarChart(labels, values);
}

function drawMessage(text) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#666';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

function drawBarChart(labels, values) {
  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  const padding = 40;
  const chartWidth = cssWidth - padding * 2;
  const chartHeight = cssHeight - padding * 2;
  const maxValue = Math.max(...values);

  if (maxValue <= 0) {
    drawMessage('No positive values to chart');
    return;
  }

  const duration = 500;
  const startTime = performance.now();

  function frame(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutCubic(progress);

    drawBarChartFrame(
      labels,
      values,
      maxValue,
      padding,
      chartWidth,
      chartHeight,
      eased,
    );

    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function drawBarChartFrame(
  labels,
  values,
  maxValue,
  padding,
  chartWidth,
  chartHeight,
  progress,
) {
  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const barWidth = chartWidth / values.length;
  const barGap = barWidth * 0.2;

  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, padding + chartHeight);
  ctx.lineTo(padding + chartWidth, padding + chartHeight);
  ctx.stroke();

  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const barHeight = (value / maxValue) * chartHeight * progress;
    const x = padding + i * barWidth + barGap / 2;
    const y = padding + chartHeight - barHeight;

    ctx.fillStyle = '#4a90e2';
    ctx.fillRect(x, y, barWidth - barGap, barHeight);

    if (progress > 0.5) {
      ctx.fillStyle = '#222';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(value), x + (barWidth - barGap) / 2, y - 4);
    }

    ctx.fillStyle = '#666';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(
      labels[i],
      x + (barWidth - barGap) / 2,
      padding + chartHeight + 6,
    );
  }
}

resizeCanvas();

columnSelect.addEventListener('change', () => {
  if (lastRows) {
    renderChart(lastRows);
  }
});

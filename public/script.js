const fileInput = document.getElementById('csv-input');
const tableContainer = document.getElementById('table-container');
const columnSelect = document.getElementById('column-select');
const canvas = document.getElementById('chart');
const downloadBtn = document.getElementById('download-png');

downloadBtn.disabled = true;

const ctx = canvas.getContext('2d');

const worker = new Worker('worker.js');

let lastRows = null;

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

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const cssWidth = rect.width || 800;
  const cssHeight = Math.min(Math.round(cssWidth * 0.6), 500);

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

  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  if (rows.length < 2) {
    downloadBtn.disabled = true;
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    return;
  }

  const dataRows = rows.slice(1);

  const valueCol = Number(columnSelect.value);
  if (Number.isNaN(valueCol)) return;

  const isNumeric = dataRows.every(
    (r) => r[valueCol] !== '' && !isNaN(Number(r[valueCol])),
  );
  if (!isNumeric) {
    downloadBtn.disabled = true;
    drawMessage('Selected column is not numeric');
    return;
  }

  downloadBtn.disabled = false;

  const labels = dataRows.map((r) => r[0]);
  const values = dataRows.map((r) => Number(r[valueCol]));

  drawBarChart(labels, values);
}

function drawMessage(text) {
  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  ctx.clearRect(0, 0, cssWidth, cssHeight);
  ctx.fillStyle = '#666';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cssWidth / 2, cssHeight / 2);
}

function drawBarChart(labels, values) {
  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  const padding = {
    top: 30,
    right: 40,
    bottom: values.length > 8 ? 80 : 40,
    left: 40,
  };
  const chartWidth = cssWidth - padding.left - padding.right;
  const chartHeight = cssHeight - padding.top - padding.bottom;
  const maxValue = Math.max(...values);
  const rotateLabels = values.length > 8;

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
      rotateLabels,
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
  rotateLabels,
) {
  const cssWidth = canvas.width / (window.devicePixelRatio || 1);
  const cssHeight = canvas.height / (window.devicePixelRatio || 1);

  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const barWidth = chartWidth / values.length;
  const barGap = barWidth * (rotateLabels ? 0.4 : 0.2);

  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartHeight);
  ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
  ctx.stroke();

  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const barHeight = (value / maxValue) * chartHeight * progress;
    const x = padding.left + i * barWidth + barGap / 2;
    const y = padding.top + chartHeight - barHeight;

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
    ctx.font = rotateLabels
      ? '10px system-ui, sans-serif'
      : '12px system-ui, sans-serif';

    if (rotateLabels) {
      const skip = values.length > 25 ? 2 : 1;
      if (i % skip !== 0) continue;

      ctx.save();
      ctx.translate(x + (barWidth - barGap) / 2, padding.top + chartHeight + 6);
      ctx.rotate(-Math.PI / 4);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(labels[i], 0, 0);
      ctx.restore();
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        labels[i],
        x + (barWidth - barGap) / 2,
        padding.top + chartHeight + 6,
      );
    }
  }
}

columnSelect.addEventListener('change', () => {
  if (lastRows) {
    renderChart(lastRows);
  }
});

downloadBtn.addEventListener('click', () => {
  const url = canvas.toDataURL('image/png');

  const link = document.createElement('a');
  link.href = url;
  link.download = 'chart.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
});

resizeCanvas();

const IMPORTABLE_FIGURE_TYPES = ["CIRCLE", "SQUARE", "TRIANGLE", "STAR", "FREEHAND", "POINTS"];

function escapeXml(text) {
  const characters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
  return String(text).replace(/[&<>"']/g, (character) => characters[character]);
}

function drawingFileName() {
  const name = form?.inputName.value || "drawing";
  return name.trim().replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "drawing";
}

function downloadFile(fileName, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJSON() {
  const data = {
    name: form ? form.inputName.value : "",
    width: canvas.width,
    height: canvas.height,
    figures,
  };

  const jsonText = JSON.stringify(data, null, 2);
  downloadFile(`${drawingFileName()}.json`, jsonText, "application/json");
}

function calculateStarVertices(cx, cy, outerRadius) {
  const points = [];
  for (let i = 0; i < 14; i++) {
    const radius = i % 2 === 0 ? outerRadius : outerRadius * 0.4;
    const angle = (i * Math.PI) / 7 - Math.PI / 2;
    const x = (cx + Math.cos(angle) * radius).toFixed(2);
    const y = (cy + Math.sin(angle) * radius).toFixed(2);
    points.push(`${x},${y}`);
  }
  return points.join(" ");
}

function strokeToSvg(fig, color) {
  const points = fig.points || [];
  if (points.length === 0) return "";

  const pointList = points.map((p) => `${p.x},${p.y}`).join(" ");
  let svg = `<polyline points="${pointList}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

  if (fig.type === "POINTS") {
    for (const p of points) {
      svg += `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${color}"/>`;
    }
  }
  return svg;
}

function figureToSvgElement(fig) {
  const color = escapeXml(fig.color || "#000000");
  const radius = (fig.size || 50) / 2;

  switch (fig.type) {
    case "CIRCLE":
      return `<circle cx="${fig.x}" cy="${fig.y}" r="${radius}" fill="${color}"/>`;

    case "SQUARE":
      return `<rect x="${fig.x - radius}" y="${fig.y - radius}" width="${radius * 2}" height="${radius * 2}" fill="${color}"/>`;

    case "TRIANGLE":
      return `<polygon points="${fig.x},${fig.y - radius} ${fig.x - radius},${fig.y + radius} ${fig.x + radius},${fig.y + radius}" fill="${color}"/>`;

    case "STAR":
      return `<polygon points="${calculateStarVertices(fig.x, fig.y, radius)}" fill="${color}"/>`;

    case "FREEHAND":
    case "POINTS":
      return strokeToSvg(fig, color);

    default:
      return "";
  }
}

function exportSVG() {
  const figuresSvg = figures.map(figureToSvgElement).join("\n  ");
  const documentSvg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">`,
    `  <rect width="100%" height="100%" fill="#ffffff"/>`,
    `  ${figuresSvg}`,
    `</svg>`,
  ].join("\n");

  downloadFile(`${drawingFileName()}.svg`, documentSvg, "image/svg+xml");
}

function normalizePoints(points) {
  if (!Array.isArray(points)) return [];
  return points.map((p) => ({
    x: Math.round(Number(p?.x) || 0),
    y: Math.round(Number(p?.y) || 0),
  }));
}

function normalizeImportedFigure(figure, index) {
  if (!figure || typeof figure !== "object") return null;

  const type = String(figure.type || "").toUpperCase();
  if (!IMPORTABLE_FIGURE_TYPES.includes(type)) return null;

  const isValidColor = typeof figure.color === "string" && /^#[0-9a-f]{3,8}$/i.test(figure.color);

  const normalizedFigure = {
    name: String(figure.name || `Figure ${index + 1}`),
    type: type,
    color: isValidColor ? figure.color : "#000000",
    x: Math.round(Number(figure.x) || 0),
    y: Math.round(Number(figure.y) || 0),
    size: Math.max(1, Math.round(Number(figure.size) || 50)),
  };

  if (isStrokeFigure(normalizedFigure)) {
    normalizedFigure.points = normalizePoints(figure.points);
  }

  return normalizedFigure;
}

function applyImportedDrawingProperties(data) {
  if (Array.isArray(data) || !data) return;

  applyImportedDimension("width", data.width, inputCanvasWidth);
  applyImportedDimension("height", data.height, inputCanvasHeight);

  if (typeof data.name === "string" && form?.inputName) {
    form.inputName.value = data.name;
  }
}

function applyImportedDimension(property, value, input) {
  value = Number(value);
  if (!Number.isInteger(value) || value <= 0) return;

  canvas[property] = value;
  if (input) input.value = value;
}

function applyImportedData(data) {
  const list = Array.isArray(data) ? data : data?.figures;
  if (!Array.isArray(list)) {
    throw new Error("The JSON does not contain a list of figures.");
  }

  saveUndoStep();

  figures = list.map(normalizeImportedFigure).filter(Boolean);
  selectedFigures = [];
  currentPointsFigure = null;
  currentFreehandFigure = null;
  isDrawing = false;
  isDragging = false;

  applyImportedDrawingProperties(data);

  resizeCanvasDisplay();
  applyViewTransform();
  redraw();
  renderFigureList();
  saveDrawing();

  const saveStatus = document.getElementById("saveStatus");
  if (saveStatus) saveStatus.textContent = "Imported!";
}

function importJSON(file) {
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      applyImportedData(data);
    } catch (error) {
      alert("Could not import JSON: " + error.message);
    }
  };

  reader.onerror = () => alert("Could not read the file.");
  reader.readAsText(file);
}
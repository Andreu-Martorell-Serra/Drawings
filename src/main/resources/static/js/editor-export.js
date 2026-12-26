// SVG/JSON export and JSON import.

function escapeXml(text) {
  const characters = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  };
  return String(text).replace(/[&<>"']/g, (character) => characters[character]);
}

function drawingFileName() {
  const name = inputName?.value || "drawing";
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
    name: inputName ? inputName.value : "",
    width: canvas.width,
    height: canvas.height,
    figures,
  };

  downloadFile(
    `${drawingFileName()}.json`,
    JSON.stringify(data, null, 2),
    "application/json"
  );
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

function figureToSvgElement(figure) {
  const color = escapeXml(figure.color || "#000000");
  const radius = figureHalfSize(figure);

  switch (figure.type) {
    case "CIRCLE":
      return `<circle cx="${figure.x}" cy="${figure.y}" r="${radius}" fill="${color}"/>`;

    case "SQUARE":
      return `<rect x="${figure.x - radius}" y="${figure.y - radius}" width="${radius * 2}" height="${radius * 2}" fill="${color}"/>`;

    case "TRIANGLE":
      return `<polygon points="${figure.x},${figure.y - radius} ${figure.x - radius},${figure.y + radius} ${figure.x + radius},${figure.y + radius}" fill="${color}"/>`;

    case "STAR":
      return `<polygon points="${starSvgPoints(figure, radius)}" fill="${color}"/>`;

    case "FREEHAND":
    case "POINTS":
      return strokeToSvg(figure, color);

    default:
      return "";
  }
}

function starSvgPoints(figure, radius) {
  return starVertices(figure.x, figure.y, radius)
    .map((vertex) => `${vertex.x.toFixed(2)},${vertex.y.toFixed(2)}`)
    .join(" ");
}

function strokeToSvg(figure, color) {
  const points = figure.points || [];
  if (points.length === 0) {
    return "";
  }

  const pointList = points.map((point) => `${point.x},${point.y}`).join(" ");
  let svg = `<polyline points="${pointList}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

  if (figure.type === "POINTS") {
    points.forEach((point) => {
      svg += `<circle cx="${point.x}" cy="${point.y}" r="4" fill="${color}"/>`;
    });
  }
  return svg;
}

function normalizePoints(points) {
  if (!Array.isArray(points)) {
    return [];
  }
  if (points.length > MAX_IMPORTED_POINTS) {
    throw new Error(`A figure cannot contain more than ${MAX_IMPORTED_POINTS} points.`);
  }
  return points.map((point) => ({
    x: Math.round(Number(point?.x) || 0),
    y: Math.round(Number(point?.y) || 0),
  }));
}

function normalizeImportedFigure(figure, index) {
  if (!figure || typeof figure !== "object") {
    return null;
  }

  const type = String(figure.type || "").toUpperCase();
  if (!IMPORTABLE_FIGURE_TYPES.includes(type)) {
    return null;
  }

  const normalizedFigure = {
    name: String(figure.name || `Figure ${index + 1}`),
    type,
    color: isValidColor(figure.color) ? figure.color : "#000000",
    x: Math.round(Number(figure.x) || 0),
    y: Math.round(Number(figure.y) || 0),
    size: Math.max(1, Math.round(Number(figure.size) || DEFAULT_FIGURE_SIZE)),
  };

  if (isStrokeFigure(normalizedFigure)) {
    normalizedFigure.points = normalizePoints(figure.points);
  }

  return normalizedFigure;
}

function isValidColor(color) {
  return typeof color === "string"
    && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color);
}

function applyImportedData(data) {
  const figuresList = extractImportedFigures(data);
  if (figuresList.length > MAX_IMPORTED_FIGURES) {
    throw new Error(`A drawing cannot contain more than ${MAX_IMPORTED_FIGURES} figures.`);
  }

  const importedFigures = figuresList.map(normalizeImportedFigure).filter(Boolean);
  const totalPoints = importedFigures.reduce(
    (total, figure) => total + (figure.points?.length || 0),
    0
  );
  if (totalPoints > MAX_TOTAL_IMPORTED_POINTS) {
    throw new Error(`A drawing cannot contain more than ${MAX_TOTAL_IMPORTED_POINTS} points.`);
  }

  saveUndoStep();

  figures = importedFigures;
  resetImportedInteractionState();
  applyImportedDrawingProperties(data);

  resizeCanvasDisplay();
  applyViewTransform();
  refreshEditorAndSave();

  setSaveStatus(byId("saveStatus"), window.drawingsI18n?.t("imported") || "Imported!");
}

function extractImportedFigures(data) {
  const figuresList = Array.isArray(data) ? data : data?.figures;
  if (!Array.isArray(figuresList)) {
    throw new Error("The JSON does not contain a list of figures.");
  }
  return figuresList;
}

function resetImportedInteractionState() {
  selectedFigures = [];
  currentPointsFigure = null;
  currentFreehandFigure = null;
  isDrawing = false;
  isDragging = false;
}

function applyImportedDrawingProperties(data) {
  if (Array.isArray(data) || !data) {
    return;
  }

  applyImportedDimension("width", data.width, inputCanvasWidth);
  applyImportedDimension("height", data.height, inputCanvasHeight);

  if (typeof data.name === "string" && inputName) {
    inputName.value = data.name;
  }
}

function applyImportedDimension(property, value, input) {
  const dimension = Number(value);
  if (!Number.isInteger(dimension) || dimension <= 0 || dimension > MAX_CANVAS_SIZE) {
    return;
  }

  canvas[property] = dimension;
  if (input) {
    input.value = dimension;
  }
}

function importJSON(file) {
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    alert(window.drawingsI18n?.t("importTooLarge") || "Could not import JSON: the file is larger than 20 MB.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      applyImportedData(JSON.parse(String(reader.result)));
    } catch (error) {
      alert(window.drawingsI18n?.t("importFailed", { message: error.message }) || `Could not import JSON: ${error.message}`);
    }
  };

  reader.onerror = () => alert(window.drawingsI18n?.t("fileReadFailed") || "Could not read the file.");
  reader.readAsText(file);
}

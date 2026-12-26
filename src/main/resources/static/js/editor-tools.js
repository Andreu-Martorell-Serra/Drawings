// Tool selection and creation of new figures.

const TOOL_MODES = {
  SELECT: "select",
  PAN: "pan",
  EYEDROPPER: "eyedropper",
};

const TOOL_BUTTONS = [
  ["btnSelect", "SELECT"],
  ["btnEyedropper", "EYEDROPPER"],
  ["btnPan", "PAN"],
  ["btnAddCircle", "CIRCLE"],
  ["btnAddSquare", "SQUARE"],
  ["btnAddTriangle", "TRIANGLE"],
  ["btnAddStar", "STAR"],
  ["btnAddFreehand", "FREEHAND"],
  ["btnAddPoints", "POINTS"],
];

function selectTool(type, buttonId) {
  applyToolMode(type);
  currentPointsFigure = null;
  clearSelection();
  redraw();
  renderFigureList();
  updateCanvasToolCursor();
  updateActiveToolButton(buttonId);
}

function applyToolMode(type) {
  if (TOOL_MODES[type]) {
    toolMode = TOOL_MODES[type];
    return;
  }
  toolMode = "draw";
  currentType = type;
}

function updateCanvasToolCursor() {
  canvas.style.cursor = "";
  canvas.classList.toggle("tool-select", toolMode === "select");
  canvas.classList.toggle("tool-pan", toolMode === "pan");
  canvas.classList.toggle("tool-eyedropper", toolMode === "eyedropper");
}

function updateActiveToolButton(buttonId) {
  document.querySelectorAll(".sidebar button").forEach((button) => {
    button.classList.remove("active");
  });
  byId(buttonId)?.classList.add("active");
}

function addFigureAt(position) {
  if (currentType === "FREEHAND") {
    startFreehandFigure(position);
    return;
  }
  if (currentType === "POINTS") {
    addPoint(position);
    return;
  }
  addShape(position);
}

function startFreehandFigure(position) {
  isDrawing = true;
  addRecentColor(drawingColor());

  currentFreehandFigure = {
    name: `${window.drawingsI18n?.t("freehandName") || "Stroke"} ${figures.length + 1}`,
    type: "FREEHAND",
    color: drawingColor(),
    x: position.x,
    y: position.y,
    size: drawingSize(),
    points: [position],
  };
  figures.push(currentFreehandFigure);
  renderFigureList();
}

function addPoint(position) {
  if (!currentPointsFigure) {
    addRecentColor(drawingColor());
    currentPointsFigure = {
      name: `${window.drawingsI18n?.t("pointsName") || "Points"} ${figures.length + 1}`,
      type: "POINTS",
      color: drawingColor(),
      x: position.x,
      y: position.y,
      size: drawingSize(),
      points: [],
    };
    figures.push(currentPointsFigure);
  }

  currentPointsFigure.points.push(position);
  refreshEditorAndSave();
}

function addShape(position) {
  addRecentColor(drawingColor());
  figures.push({
    name: `${window.drawingsI18n?.t(currentType.toLowerCase()) || capitalise(currentType)} ${figures.length + 1}`,
    type: currentType,
    color: drawingColor(),
    x: position.x,
    y: position.y,
    size: drawingSize(),
  });
  refreshEditorAndSave();
}

function drawingColor() {
  return inputColor ? inputColor.value : "#0000ff";
}

function drawingSize() {
  return inputSize ? Number(inputSize.value) || DEFAULT_FIGURE_SIZE : DEFAULT_FIGURE_SIZE;
}

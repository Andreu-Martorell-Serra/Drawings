function hasMultiSelectModifier(event) {
  return event.shiftKey || event.ctrlKey || event.metaKey;
}

function findClickedFigure(pos) {
  for (let i = figures.length - 1; i >= 0; i--) {
    const fig = figures[i];
    if (isStrokeFigure(fig)) {
      if (figureHasPoint(fig, pos)) return fig;
    } else if (Math.hypot(pos.x - fig.x, pos.y - fig.y) <= (fig.size || 50) / 2) {
      return fig;
    }
  }
  return null;
}

function startFreehandFigure(pos) {
  isDrawing = true;
  addRecentColor(inputColor.value);
  currentFreehandFigure = {
    name: "Stroke " + (figures.length + 1),
    type: "FREEHAND",
    color: inputColor.value,
    points: [pos],
  };
  figures.push(currentFreehandFigure);
  renderFigureList();
}

function addPoint(pos) {
  if (!currentPointsFigure) {
    addRecentColor(inputColor.value);
    currentPointsFigure = {
      name: "Points " + (figures.length + 1),
      type: "POINTS",
      color: inputColor.value,
      points: [],
    };
    figures.push(currentPointsFigure);
  }
  currentPointsFigure.points.push(pos);
  redraw();
  renderFigureList();
  saveDrawing();
}

function addShape(pos) {
  addRecentColor(inputColor.value);
  figures.push({
    name: `${currentType.charAt(0)}${currentType.slice(1).toLowerCase()} ${figures.length + 1}`,
    type: currentType,
    color: inputColor.value,
    x: pos.x,
    y: pos.y,
    size: Number(inputSize.value) || 50,
  });
  redraw();
  renderFigureList();
  saveDrawing();
}

function addFigureAt(pos) {
  if (currentType === "FREEHAND") startFreehandFigure(pos);
  else if (currentType === "POINTS") addPoint(pos);
  else addShape(pos);
}

function findResizeHandle(pos) {
  if (toolMode !== "select" || !form || selectedFigures.length === 0) return null;

  const bounds = getSelectionBounds();
  if (!bounds) return null;

  const scale = canvas.getBoundingClientRect().width / canvas.width || 1;
  const hitRadius = 12 / scale;
  const handles = [
    { name: "nw", x: bounds.minX, y: bounds.minY, anchorX: bounds.maxX, anchorY: bounds.maxY },
    { name: "ne", x: bounds.maxX, y: bounds.minY, anchorX: bounds.minX, anchorY: bounds.maxY },
    { name: "se", x: bounds.maxX, y: bounds.maxY, anchorX: bounds.minX, anchorY: bounds.minY },
    { name: "sw", x: bounds.minX, y: bounds.maxY, anchorX: bounds.maxX, anchorY: bounds.minY },
  ];

  return handles.find(
    (handle) => Math.hypot(pos.x - handle.x, pos.y - handle.y) <= hitRadius,
  ) || null;
}

function resizeSelectedFigures(pos) {
  if (!resizeState) return;

  const distance = Math.hypot(
    pos.x - resizeState.anchorX,
    pos.y - resizeState.anchorY,
  );
  const factor = Math.max(0.05, Math.min(20, distance / resizeState.startDistance));

  resizeState.figures.forEach((fig, index) => {
    const original = resizeState.originals[index];
    if (isStrokeFigure(original)) {
      fig.points = (original.points || []).map((point) => ({
        x: Math.round(resizeState.anchorX + (point.x - resizeState.anchorX) * factor),
        y: Math.round(resizeState.anchorY + (point.y - resizeState.anchorY) * factor),
      }));
      return;
    }

    fig.x = Math.round(resizeState.anchorX + (original.x - resizeState.anchorX) * factor);
    fig.y = Math.round(resizeState.anchorY + (original.y - resizeState.anchorY) * factor);
    fig.size = Math.max(1, Math.round((original.size || 50) * factor));
  });

  redraw();
}

function beginResize(handle, pos) {
  const startDistance = Math.hypot(pos.x - handle.anchorX, pos.y - handle.anchorY);
  if (startDistance < 1) return false;

  resizeState = {
    figures: selectedFigures.slice(),
    originals: cloneFigures(selectedFigures),
    anchorX: handle.anchorX,
    anchorY: handle.anchorY,
    startDistance,
  };
  startEditing();
  return true;
}

function handleCanvasMouseDown(event) {
  if (event.pointerType && event.pointerType !== "mouse") {
    event.preventDefault();
  }

  if (canvas.setPointerCapture && event.pointerId !== undefined) {
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {}
  }

  if (toolMode === "pan" || event.button === 1 || isSpaceDown) {
    event.preventDefault();
    isPanning = true;
    panStart = { x: event.clientX, y: event.clientY, panX: view.panX, panY: view.panY };
    canvas.classList.add("panning");
    return;
  }

  const pos = getMousePos(event);
  if (!pos) return;

  if (toolMode === "eyedropper") {
    const color = pickCanvasColor(pos);
    if (color) {
      inputColor.value = color;
      addRecentColor(color);
    }
    selectTool("SELECT", "btnSelect");
    return;
  }

  const resizeHandle = findResizeHandle(pos);
  if (resizeHandle && beginResize(resizeHandle, pos)) {
    canvas.style.cursor =
      resizeHandle.name === "nw" || resizeHandle.name === "se"
        ? "nwse-resize"
        : "nesw-resize";
    return;
  }

  const clicked = findClickedFigure(pos);
  if (clicked) {
    if (hasMultiSelectModifier(event)) {
      toggleFigureSelection(clicked);
      return;
    }
    if (!isFigureSelected(clicked)) setSelectedFigures([clicked]);

    isDragging = true;
    lastDragPos = pos;
    startEditing();
    inputColor.value = clicked.color;
    inputSize.value = clicked.size || 50;
    redraw();
    renderFigureList();
    return;
  }

  if (toolMode === "draw") {
    if (!hasMultiSelectModifier(event)) clearSelection();
    saveUndoStep();
    addFigureAt(pos);
    return;
  }

  if (!hasMultiSelectModifier(event)) clearSelection();
  selectionBase = hasMultiSelectModifier(event) ? selectedFigures.slice() : [];
  isSelecting = true;
  selectionStart = pos;
  selectionRect = normalizeRect(pos, pos);
  redraw();
}

function moveSelectedFigures(pos) {
  const dx = pos.x - lastDragPos.x;
  const dy = pos.y - lastDragPos.y;
  if (dx === 0 && dy === 0) return;

  selectedFigures.forEach((fig) => applyDisplacement(fig, dx, dy));
  lastDragPos = pos;
  redraw();
}

function finishSelection() {
  if (!selectionRect) {
    redraw();
    renderFigureList();
    return;
  }

  const combined = selectionBase.slice();
  figures.filter((fig) => figureIntersectsRect(fig, selectionRect)).forEach((fig) => {
    if (!combined.includes(fig)) combined.push(fig);
  });
  setSelectedFigures(combined);
}

function resetCanvasInteraction() {
  isPanning = false;
  panStart = null;
  isDragging = false;
  resizeState = null;
  isDrawing = false;
  isSelecting = false;
  selectionStart = null;
  selectionRect = null;
  selectionBase = [];
  currentFreehandFigure = null;
  lastDragPos = null;
}

function handleCanvasMouseMove(event) {
  if (isPanning && panStart) {
    view.panX = panStart.panX + (event.clientX - panStart.x);
    view.panY = panStart.panY + (event.clientY - panStart.y);
    applyViewTransform();
    return;
  }

  const pos = getMousePos(event, Boolean(resizeState));
  if (!pos) {
    canvas.style.cursor = "";
    return;
  }

  if (resizeState) {
    resizeSelectedFigures(pos);
  } else if (isDragging) {
    moveSelectedFigures(pos);
  } else if (isSelecting && selectionStart) {
    selectionRect = normalizeRect(selectionStart, pos);
    redraw();
  } else if (isDrawing && currentFreehandFigure) {
    currentFreehandFigure.points.push(pos);
    redraw();
  } else if (toolMode === "select") {
    const handle = findResizeHandle(pos);
    canvas.style.cursor = handle
      ? handle.name === "nw" || handle.name === "se" ? "nwse-resize" : "nesw-resize"
      : "";
  }
}

function handleCanvasMouseUp() {
  if (isPanning) {
    canvas.classList.remove("panning");
  } else if (resizeState) {
    finishEditing();
    renderFigureList();
  } else if (isDragging) {
    finishEditing();
  } else if (isSelecting) {
    finishSelection();
    selectionRect = null;
    redraw();
  } else if (isDrawing) {
    saveDrawing();
  }

  resetCanvasInteraction();
}

function bindClick(id, handler) {
  document.getElementById(id).addEventListener("click", handler);
}

function bindToolButtons() {
  const tools = [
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

  tools.forEach(([id, type]) => {
    bindClick(id, () => selectTool(type, id));
  });
}

function bindFileButtons() {
  bindClick("btnExportSvg", exportSVG);
  bindClick("btnExportJson", exportJSON);

  const importInput = document.getElementById("importJsonFile");
  bindClick("btnImportJson", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    if (file) importJSON(file);
    importInput.value = "";
  });
}

function bindDimensionInput(input, prop) {
  input.addEventListener("focus", startEditing);
  input.addEventListener("input", () => {
    const value = Number(input.value);
    if (Number.isInteger(value) && value > 0) {
      canvas[prop] = value;
      resizeCanvasDisplay();
      redraw();
    }
  });
  input.addEventListener("change", finishEditing);
}

function bindAppearanceInputs() {
  inputColor.addEventListener("focus", startEditing);
  inputColor.addEventListener("input", () => {
    if (selectedFigures.length === 0) return;
    selectedFigures.forEach((fig) => (fig.color = inputColor.value));
    redraw();
  });
  inputColor.addEventListener("change", () => {
    finishEditing();
    addRecentColor(inputColor.value);
    renderFigureList();
  });

  inputSize.addEventListener("focus", startEditing);
  inputSize.addEventListener("input", () => {
    if (selectedFigures.length === 0) return;
    selectedFigures.forEach((fig) => {
      if (fig.x !== undefined) fig.size = Number(inputSize.value) || 50;
    });
    redraw();
  });
  inputSize.addEventListener("change", () => {
    finishEditing();
    renderFigureList();
  });
}

function bindDeleteButtons() {
  bindClick("btnDeleteSelected", () => {
    if (selectedFigures.length > 0) deleteSelectedFigures();
  });

  bindClick("btnDeleteAll", () => {
    if (figures.length === 0) return;
    if (!window.confirm("Clear all figures? This action can be undone with Ctrl+Z.")) return;
    saveUndoStep();
    figures = [];
    selectedFigures = [];
    currentPointsFigure = null;
    redraw();
    renderFigureList();
    saveDrawing();
  });
}

function bindFormEvents() {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveDrawing();
  });

  form.inputName.addEventListener("focus", startEditing);
  form.inputName.addEventListener("change", finishEditing);

  bindClick("btnUndo", undoDrawing);
  bindClick("btnRedo", redoDrawing);
  bindClick("btnCopy", copySelection);
  bindClick("btnCut", cutSelection);
  bindClick("btnPaste", pasteFigures);
  bindClick("btnDuplicate", duplicateSelection);
  bindClick("btnZoomIn", () => zoomCentered(1.2));
  bindClick("btnZoomOut", () => zoomCentered(1 / 1.2));
  bindClick("btnZoomReset", resetView);

  bindToolButtons();
  bindFileButtons();
  bindDimensionInput(inputCanvasWidth, "width");
  bindDimensionInput(inputCanvasHeight, "height");
  bindAppearanceInputs();
  bindDeleteButtons();
}

function handleCanvasWheel(event) {
  event.preventDefault();
  zoomAtCursor(event.clientX, event.clientY, event.deltaY < 0 ? 1.12 : 1 / 1.12);
}

function bindCanvasEvents() {
  canvas.addEventListener("pointerdown", handleCanvasMouseDown);
  window.addEventListener("pointermove", handleCanvasMouseMove);
  window.addEventListener("pointerup", handleCanvasMouseUp);
  window.addEventListener("pointercancel", handleCanvasMouseUp);
  canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
}

function bindEditorEvents() {
  if (!form) return;
  bindFormEvents();
  bindCanvasEvents();
  selectTool("SELECT", "btnSelect");
}
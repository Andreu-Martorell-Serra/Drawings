function hasMultiSelectModifier(event) {
  return event.shiftKey || event.ctrlKey || event.metaKey;
}

function findClickedFigure(pos) {
  for (let i = figures.length - 1; i >= 0; i--) {
    const fig = figures[i];
    if (esFiguraDeTraç(fig)) {
      if (figuraTePunts(fig, pos)) return fig;
    } else if (Math.hypot(pos.x - fig.x, pos.y - fig.y) <= (fig.size || 50) / 2) {
      return fig;
    }
  }
  return null;
}

function startFreehandFigure(pos) {
  isDrawing = true;
  afegirColorRecent(inputColor.value);
  currentFreehandFigure = {
    name: "Traç " + (figures.length + 1),
    type: "FREEHAND",
    color: inputColor.value,
    points: [pos],
  };
  figures.push(currentFreehandFigure);
  renderFigureList();
}

function addPoint(pos) {
  if (!currentPointsFigure) {
    afegirColorRecent(inputColor.value);
    currentPointsFigure = {
      name: "Punts " + (figures.length + 1),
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
  afegirColorRecent(inputColor.value);
  figures.push({
    name: currentType + " " + (figures.length + 1),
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
    const color = agafarColorDeCanvas(pos);
    if (color) {
      inputColor.value = color;
      afegirColorRecent(color);
    }
    seleccionarEina("SELECT", "btnSelect");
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
    iniciarEdicio();
    inputColor.value = clicked.color;
    inputSize.value = clicked.size || 50;
    redraw();
    renderFigureList();
    return;
  }

  if (toolMode === "draw") {
    if (!hasMultiSelectModifier(event)) clearSelection();
    guardarPasUndo();
    addFigureAt(pos);
    return;
  }

  if (!hasMultiSelectModifier(event)) clearSelection();
  selectionBase = hasMultiSelectModifier(event) ? selectedFigures.slice() : [];
  isSelecting = true;
  selectionStart = pos;
  selectionRect = normalitzarRect(pos, pos);
  redraw();
}

function moveSelectedFigures(pos) {
  const dx = pos.x - lastDragPos.x;
  const dy = pos.y - lastDragPos.y;
  if (dx === 0 && dy === 0) return;

  selectedFigures.forEach((fig) => aplicarDesplacament(fig, dx, dy));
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
  figures.filter((fig) => figuraIntersecaRect(fig, selectionRect)).forEach((fig) => {
    if (!combined.includes(fig)) combined.push(fig);
  });
  setSelectedFigures(combined);
}

function resetCanvasInteraction() {
  isPanning = false;
  panStart = null;
  isDragging = false;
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

  const pos = getMousePos(event);
  if (!pos) return;

  if (isDragging) {
    moveSelectedFigures(pos);
  } else if (isSelecting && selectionStart) {
    selectionRect = normalitzarRect(selectionStart, pos);
    redraw();
  } else if (isDrawing && currentFreehandFigure) {
    currentFreehandFigure.points.push(pos);
    redraw();
  }
}

function handleCanvasMouseUp() {
  if (isPanning) {
    canvas.classList.remove("panning");
  } else if (isDragging) {
    acabarEdicio();
  } else if (isSelecting) {
    finishSelection();
  } else if (isDrawing) {
    saveDrawing();
  }

  resetCanvasInteraction();
}

function bindClick(id, handler) {
  document.getElementById(id).addEventListener("click", handler);
}

function bindToolButtons() {
  const eines = [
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

  eines.forEach(([id, tipus]) => {
    bindClick(id, () => seleccionarEina(tipus, id));
  });
}

function bindFileButtons() {
  bindClick("btnExportSvg", exportarSVG);
  bindClick("btnExportJson", exportarJSON);

  const importInput = document.getElementById("importJsonFile");
  bindClick("btnImportJson", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    if (file) importarJSON(file);
    importInput.value = "";
  });
}

function bindDimensionInput(input, prop) {
  input.addEventListener("focus", iniciarEdicio);
  input.addEventListener("input", () => {
    const valor = Number(input.value);
    if (Number.isInteger(valor) && valor > 0) {
      canvas[prop] = valor;
      resizeCanvasDisplay();
      redraw();
    }
  });
  input.addEventListener("change", acabarEdicio);
}

function bindAppearanceInputs() {
  inputColor.addEventListener("focus", iniciarEdicio);
  inputColor.addEventListener("input", () => {
    if (selectedFigures.length === 0) return;
    selectedFigures.forEach((fig) => (fig.color = inputColor.value));
    redraw();
  });
  inputColor.addEventListener("change", () => {
    acabarEdicio();
    afegirColorRecent(inputColor.value);
    renderFigureList();
  });

  inputSize.addEventListener("focus", iniciarEdicio);
  inputSize.addEventListener("input", () => {
    if (selectedFigures.length === 0) return;
    selectedFigures.forEach((fig) => {
      if (fig.x !== undefined) fig.size = Number(inputSize.value) || 50;
    });
    redraw();
  });
  inputSize.addEventListener("change", () => {
    acabarEdicio();
    renderFigureList();
  });
}

function bindDeleteButtons() {
  bindClick("btnDeleteSelected", () => {
    if (selectedFigures.length > 0) eliminarSeleccionades();
  });

  bindClick("btnDeleteAll", () => {
    if (figures.length === 0) return;
    if (!window.confirm("Vols esborrar totes les figures? Aquesta acció es pot desfer amb Ctrl+Z.")) return;
    guardarPasUndo();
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

  form.inputName.addEventListener("focus", iniciarEdicio);
  form.inputName.addEventListener("change", acabarEdicio);

  bindClick("btnUndo", undoDrawing);
  bindClick("btnRedo", redoDrawing);
  bindClick("btnCopy", copiarSeleccio);
  bindClick("btnCut", retallarSeleccio);
  bindClick("btnPaste", enganxarFigures);
  bindClick("btnDuplicate", duplicarSeleccio);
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
  seleccionarEina("SELECT", "btnSelect");
}
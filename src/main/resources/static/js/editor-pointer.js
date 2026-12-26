// Pointer interactions on the canvas: select, drag, resize, draw, pan and
// eyedropper.

const activeTouchPointers = new Map();
const suppressedTouchPointers = new Set();
let touchPinch = null;
let pendingTouchStart = null;
let pendingTouchTimer = null;

function hasMultiSelectModifier(event) {
  return event.shiftKey || event.ctrlKey || event.metaKey;
}

function findClickedFigure(position) {
  for (let index = figures.length - 1; index >= 0; index--) {
    const figure = figures[index];
    if (isStrokeFigure(figure)) {
      if (figureHasPoint(figure, position)) {
        return figure;
      }
      continue;
    }

    if (distance(position, figure) <= figureHalfSize(figure)) {
      return figure;
    }
  }
  return null;
}

function findResizeHandle(position) {
  if (toolMode !== "select" || !form || selectedFigures.length === 0) {
    return null;
  }

  const bounds = getFiguresBounds(selectedFigures);
  if (!bounds) {
    return null;
  }

  const hitRadius = RESIZE_HIT_RADIUS / getCanvasScale();
  return getResizeHandles(bounds).find((handle) => distance(position, handle) <= hitRadius) || null;
}

function getResizeHandles(bounds) {
  return [
    { name: "nw", x: bounds.minX, y: bounds.minY, anchorX: bounds.maxX, anchorY: bounds.maxY },
    { name: "ne", x: bounds.maxX, y: bounds.minY, anchorX: bounds.minX, anchorY: bounds.maxY },
    { name: "se", x: bounds.maxX, y: bounds.maxY, anchorX: bounds.minX, anchorY: bounds.minY },
    { name: "sw", x: bounds.minX, y: bounds.maxY, anchorX: bounds.maxX, anchorY: bounds.minY },
  ];
}

function resizeCursor(handle) {
  if (!handle) {
    return "";
  }
  return handle.name === "nw" || handle.name === "se" ? "nwse-resize" : "nesw-resize";
}

function beginResize(handle, position) {
  const startDistance = Math.hypot(
    position.x - handle.anchorX,
    position.y - handle.anchorY
  );
  if (startDistance < 1) {
    return false;
  }

  resizeState = {
    figures: selectedFigures.slice(),
    originals: cloneData(selectedFigures),
    anchorX: handle.anchorX,
    anchorY: handle.anchorY,
    startDistance,
  };
  startEditing();
  return true;
}

function resizeSelectedFigures(position) {
  if (!resizeState) {
    return;
  }

  const factor = getResizeFactor(position);
  resizeState.figures.forEach((figure, index) => {
    resizeFigure(figure, resizeState.originals[index], factor);
  });
  redraw();
}

function getResizeFactor(position) {
  const distanceFromAnchor = Math.hypot(
    position.x - resizeState.anchorX,
    position.y - resizeState.anchorY
  );
  return clamp(distanceFromAnchor / resizeState.startDistance, 0.05, 20);
}

function resizeFigure(figure, original, factor) {
  if (isStrokeFigure(original)) {
    resizeStrokeFigure(figure, original, factor);
    return;
  }
  resizeShapeFigure(figure, original, factor);
}

function resizeStrokeFigure(figure, original, factor) {
  figure.points = (original.points || []).map((point) => ({
    x: Math.round(resizeState.anchorX + (point.x - resizeState.anchorX) * factor),
    y: Math.round(resizeState.anchorY + (point.y - resizeState.anchorY) * factor),
  }));
}

function resizeShapeFigure(figure, original, factor) {
  figure.x = Math.round(resizeState.anchorX + (original.x - resizeState.anchorX) * factor);
  figure.y = Math.round(resizeState.anchorY + (original.y - resizeState.anchorY) * factor);
  figure.size = Math.max(1, Math.round((original.size || DEFAULT_FIGURE_SIZE) * factor));
}

function handleCanvasPointerDown(event) {
  if (event.pointerType === "touch") {
    preparePointerCapture(event);
    activeTouchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activeTouchPointers.size >= 2) {
      clearPendingTouchStart();
      beginTouchPinch();
      return;
    }

    pendingTouchStart = event;
    pendingTouchTimer = window.setTimeout(() => {
      const start = pendingTouchStart;
      pendingTouchStart = null;
      pendingTouchTimer = null;
      if (!start || activeTouchPointers.size !== 1 || touchPinch) {
        return;
      }
      handleSinglePointerDown(start);
      const position = activeTouchPointers.get(start.pointerId);
      if (position && (position.x !== start.clientX || position.y !== start.clientY)) {
        handleCanvasPointerMove({
          clientX: position.x,
          clientY: position.y,
          pointerId: start.pointerId,
          pointerType: "touch",
        });
      }
    }, 80);
    return;
  }

  preparePointerCapture(event);
  handleSinglePointerDown(event);
}

function handleSinglePointerDown(event) {
  if (shouldStartPan(event)) {
    beginPan(event);
    return;
  }

  const position = getMousePos(event);
  if (!position) {
    return;
  }

  if (toolMode === "eyedropper") {
    pickColorAt(position);
    return;
  }

  if (startResizeIfPossible(position)) {
    return;
  }

  const clickedFigure = findClickedFigure(position);
  if (clickedFigure) {
    handleFigureClick(event, clickedFigure, position);
    return;
  }

  if (toolMode === "draw") {
    drawFigureAt(event, position);
    return;
  }

  beginMarqueeSelection(event, position);
}

function preparePointerCapture(event) {
  if (event.pointerType && event.pointerType !== "mouse") {
    event.preventDefault();
  }

  if (canvas.setPointerCapture && event.pointerId !== undefined) {
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an enhancement; the editor still works without it.
    }
  }
}

function shouldStartPan(event) {
  return toolMode === "pan" || event.button === 1 || isSpaceDown;
}

function beginPan(event) {
  event.preventDefault();
  isPanning = true;
  panStart = {
    x: event.clientX,
    y: event.clientY,
    panX: view.panX,
    panY: view.panY,
  };
  canvas.classList.add("panning");
}

function pickColorAt(position) {
  const color = pickCanvasColor(position);
  if (color) {
    if (inputColor) {
      inputColor.value = color;
    }
    addRecentColor(color);
  }
  selectTool("SELECT", "btnSelect");
}

function pickCanvasColor(position) {
  const figure = findClickedFigure(position);
  if (figure?.color) {
    return figure.color;
  }

  try {
    const [red, green, blue, alpha] = ctx.getImageData(position.x, position.y, 1, 1).data;
    if (alpha > 0) {
      return rgbToHex(red, green, blue);
    }
  } catch {
    // The canvas may be temporarily unavailable; no colour can be picked.
  }
  return null;
}

function rgbToHex(red, green, blue) {
  return "#" + [red, green, blue]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function startResizeIfPossible(position) {
  const handle = findResizeHandle(position);
  if (!handle || !beginResize(handle, position)) {
    return false;
  }

  canvas.style.cursor = resizeCursor(handle);
  return true;
}

function handleFigureClick(event, figure, position) {
  if (hasMultiSelectModifier(event)) {
    toggleFigureSelection(figure);
    return;
  }

  if (!isFigureSelected(figure)) {
    setSelectedFigures([figure]);
  }

  isDragging = true;
  lastDragPos = position;
  startEditing();
  if (inputColor) {
    inputColor.value = figure.color;
  }
  if (inputSize) {
    inputSize.value = figure.size || DEFAULT_FIGURE_SIZE;
  }
  redraw();
  renderFigureList();
}

function drawFigureAt(event, position) {
  if (!hasMultiSelectModifier(event)) {
    clearSelection();
  }
  saveUndoStep();
  addFigureAt(position);
}

function beginMarqueeSelection(event, position) {
  if (!hasMultiSelectModifier(event)) {
    clearSelection();
  }
  selectionBase = hasMultiSelectModifier(event) ? selectedFigures.slice() : [];
  isSelecting = true;
  selectionStart = position;
  selectionRect = normalizeRect(position, position);
  redraw();
}

function moveSelectedFigures(position) {
  const dx = position.x - lastDragPos.x;
  const dy = position.y - lastDragPos.y;
  if (dx === 0 && dy === 0) {
    return;
  }

  selectedFigures.forEach((figure) => applyDisplacement(figure, dx, dy));
  lastDragPos = position;
  redraw();
}

function finishSelection() {
  if (!selectionRect) {
    redraw();
    renderFigureList();
    return;
  }

  const selected = [...selectionBase];
  figures
    .filter((figure) => figureIntersectsRect(figure, selectionRect))
    .forEach((figure) => {
      if (!selected.includes(figure)) {
        selected.push(figure);
      }
    });
  setSelectedFigures(selected);
}

function handleCanvasPointerMove(event) {
  if (event.pointerType === "touch" && activeTouchPointers.has(event.pointerId)) {
    activeTouchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touchPinch) {
      updateTouchPinch();
      return;
    }
    if (pendingTouchStart) {
      return;
    }
    if (suppressedTouchPointers.has(event.pointerId)) {
      return;
    }
  }

  if (isPanning && panStart) {
    updatePan(event);
    return;
  }

  const position = getMousePos(event, Boolean(resizeState));
  if (!position) {
    canvas.style.cursor = "";
    return;
  }

  if (resizeState) {
    resizeSelectedFigures(position);
    return;
  }
  if (isDragging) {
    moveSelectedFigures(position);
    return;
  }
  if (isSelecting && selectionStart) {
    updateSelectionRect(position);
    return;
  }
  if (isDrawing && currentFreehandFigure) {
    appendFreehandPoint(position);
    return;
  }
  if (toolMode === "select") {
    updateSelectionCursor(position);
  }
}

function updatePan(event) {
  view.panX = panStart.panX + (event.clientX - panStart.x);
  view.panY = panStart.panY + (event.clientY - panStart.y);
  applyViewTransform();
}

function updateSelectionRect(position) {
  selectionRect = normalizeRect(selectionStart, position);
  redraw();
}

function appendFreehandPoint(position) {
  currentFreehandFigure.points.push(position);
  redraw();
}

function updateSelectionCursor(position) {
  canvas.style.cursor = resizeCursor(findResizeHandle(position));
}

function handleCanvasPointerUp(event) {
  if (event.pointerType === "touch") {
    handleTouchPointerUp(event);
    return;
  }

  finishCanvasInteraction();
}

function handleTouchPointerUp(event) {
  const pointerId = event.pointerId;
  const pendingStart = pendingTouchStart;
  const wasPendingStart = pendingStart?.pointerId === pointerId;
  if (wasPendingStart) {
    clearPendingTouchStart();
    if (event.type === "pointerup" && !touchPinch && !suppressedTouchPointers.has(pointerId)) {
      handleSinglePointerDown(pendingStart);
    }
  }

  activeTouchPointers.delete(pointerId);
  if (touchPinch) {
    activeTouchPointers.forEach((position, remainingId) => {
      suppressedTouchPointers.add(remainingId);
    });
    touchPinch = null;
    resetCanvasInteraction();
    return;
  }

  const wasSuppressed = suppressedTouchPointers.delete(pointerId);
  if (wasSuppressed) {
    return;
  }
  finishCanvasInteraction();
}

function finishCanvasInteraction() {
  try {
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
  } finally {
    resetCanvasInteraction();
  }
}

function clearPendingTouchStart() {
  if (pendingTouchTimer !== null) {
    window.clearTimeout(pendingTouchTimer);
  }
  pendingTouchTimer = null;
  pendingTouchStart = null;
}

function beginTouchPinch() {
  const [first, second] = Array.from(activeTouchPointers.values()).slice(0, 2);
  if (!first || !second) {
    return;
  }
  touchPinch = {
    distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
    midpoint: {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    },
  };
  canvas.classList.remove("panning");
  resetCanvasInteraction();
}

function updateTouchPinch() {
  const [first, second] = Array.from(activeTouchPointers.values()).slice(0, 2);
  if (!first || !second || !touchPinch) {
    return;
  }

  const distanceBetweenPointers = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
  const midpoint = {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  };
  zoomAtCursor(
    midpoint.x,
    midpoint.y,
    distanceBetweenPointers / touchPinch.distance
  );
  view.panX += midpoint.x - touchPinch.midpoint.x;
  view.panY += midpoint.y - touchPinch.midpoint.y;
  touchPinch = {
    distance: distanceBetweenPointers,
    midpoint,
  };
  applyViewTransform();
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

function handleCanvasWheel(event) {
  event.preventDefault();
  const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
  zoomAtCursor(event.clientX, event.clientY, factor);
}

function bindCanvasEvents() {
  canvas.addEventListener("pointerdown", handleCanvasPointerDown);
  window.addEventListener("pointermove", handleCanvasPointerMove);
  window.addEventListener("pointerup", handleCanvasPointerUp);
  window.addEventListener("pointercancel", handleCanvasPointerUp);
  canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
}

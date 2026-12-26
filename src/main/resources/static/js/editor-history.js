// Undo/redo history. Each step is a JSON snapshot of the editable drawing state.

function getCurrentState() {
  return JSON.stringify({
    figures,
    width: canvas.width,
    height: canvas.height,
    name: inputName ? inputName.value : "",
  });
}

function hasUnsavedLocalChanges() {
  return Boolean(form && lastSavedState !== null && getCurrentState() !== lastSavedState);
}

function recordStep(stateJson) {
  undoStack.push(stateJson);
  redoStack.length = 0;
}

function saveUndoStep() {
  stateBeforeEdit = null;
  recordStep(getCurrentState());
}

function startEditing() {
  stateBeforeEdit = getCurrentState();
}

function finishEditing() {
  if (stateBeforeEdit === null) {
    return;
  }

  const previousState = stateBeforeEdit;
  const currentState = getCurrentState();
  stateBeforeEdit = currentState;

  if (previousState !== currentState) {
    recordStep(previousState);
    saveDrawing();
  }
}

function clearEditingState() {
  selectedFigures = [];
  currentPointsFigure = null;
  currentFreehandFigure = null;
  isDragging = false;
  isDrawing = false;
  isSelecting = false;
  selectionStart = null;
  selectionRect = null;
  selectionBase = [];
  stateBeforeEdit = null;
}

function applyState(stateJson) {
  const state = JSON.parse(stateJson);
  figures = state.figures;
  canvas.width = state.width;
  canvas.height = state.height;
  resizeCanvasDisplay();

  if (inputName) {
    inputName.value = state.name;
  }
  if (inputCanvasWidth) {
    inputCanvasWidth.value = state.width;
  }
  if (inputCanvasHeight) {
    inputCanvasHeight.value = state.height;
  }

  clearEditingState();
  redraw();
  renderFigureList();
  saveDrawing();
}

function moveHistory(source, destination) {
  if (source.length === 0) {
    return;
  }
  destination.push(getCurrentState());
  applyState(source.pop());
}

function undoDrawing() {
  moveHistory(undoStack, redoStack);
}

function redoDrawing() {
  moveHistory(redoStack, undoStack);
}

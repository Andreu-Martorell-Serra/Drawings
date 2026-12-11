function obtenirEstatActual() {
  return JSON.stringify({
    figures,
    width: canvas.width,
    height: canvas.height,
    name: form ? form.inputName.value : "",
  });
}

function registrarPas(estatJson) {
  undoStack.push(estatJson);
  redoStack.length = 0;
}

function guardarPasUndo() {
  estatAbansEditar = null;
  registrarPas(obtenirEstatActual());
}

function iniciarEdicio() {
  estatAbansEditar = obtenirEstatActual();
}

function acabarEdicio() {
  if (estatAbansEditar === null) return;

  const estatAnterior = estatAbansEditar;
  const estatActual = obtenirEstatActual();
  estatAbansEditar = estatActual;

  if (estatAnterior !== estatActual) {
    registrarPas(estatAnterior);
    saveDrawing();
  }
}

function reiniciarEstatInteraccio() {
  selectedFigures = [];
  currentPointsFigure = null;
  currentFreehandFigure = null;
  isDragging = false;
  isDrawing = false;
  isSelecting = false;
  selectionStart = null;
  selectionRect = null;
  selectionBase = [];
  estatAbansEditar = null;
}

function aplicarEstat(estatJson) {
  const estat = JSON.parse(estatJson);
  figures = estat.figures;
  canvas.width = estat.width;
  canvas.height = estat.height;
  resizeCanvasDisplay();

  if (form?.inputName) form.inputName.value = estat.name;
  if (inputCanvasWidth) inputCanvasWidth.value = estat.width;
  if (inputCanvasHeight) inputCanvasHeight.value = estat.height;

  reiniciarEstatInteraccio();
  redraw();
  renderFigureList();
  saveDrawing();
}

function moureHistorial(origen, desti) {
  if (origen.length === 0) return;
  desti.push(obtenirEstatActual());
  aplicarEstat(origen.pop());
}

function undoDrawing() {
  moureHistorial(undoStack, redoStack);
}

function redoDrawing() {
  moureHistorial(redoStack, undoStack);
}
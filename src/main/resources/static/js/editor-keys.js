function esCampEditable(target) {
  if (!target) return false;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable === true;
}

function esControlInteractiu(target) {
  return Boolean(target && ["BUTTON", "A", "SUMMARY"].includes(target.tagName));
}

function obtenirDialogAjuda() {
  return document.getElementById("helpDialog");
}

function obrirAjuda() {
  const dialog = obtenirDialogAjuda();
  if (!dialog || dialog.open) return;
  dialog.showModal ? dialog.showModal() : dialog.setAttribute("open", "");
}

function tancarAjuda() {
  const dialog = obtenirDialogAjuda();
  if (!dialog) return;
  dialog.close && dialog.open ? dialog.close() : dialog.removeAttribute("open");
}

function alternarAjuda() {
  const dialog = obtenirDialogAjuda();
  if (dialog) dialog.open ? tancarAjuda() : obrirAjuda();
}

function desplacarSeleccio(dx, dy) {
  if (selectedFigures.length === 0) return;

  guardarPasUndo();
  selectedFigures.forEach((fig) => aplicarDesplacament(fig, dx, dy));
  redraw();
  renderFigureList();
  saveDrawing();
}

function gestionarEscape() {
  tancarAjuda();
  if (toolMode === "eyedropper" || toolMode === "pan") {
    seleccionarEina("SELECT", "btnSelect");
  }
  if (isSelecting) {
    isSelecting = false;
    selectionStart = null;
    selectionRect = null;
    selectionBase = [];
    redraw();
  }
}

function gestionarDreceresControl(event) {
  const accions = {
    c: copiarSeleccio,
    x: retallarSeleccio,
    v: enganxarFigures,
    d: duplicarSeleccio,
    a: () => setSelectedFigures(figures.slice()),
    z: () => (event.shiftKey ? redoDrawing() : undoDrawing()),
    y: redoDrawing,
  };

  const accio = accions[event.key.toLowerCase()];
  if (!accio) return;
  event.preventDefault();
  accio();
}

function gestionarTeclesFletxa(event) {
  if (!selectedFigures.length) return;

  const direccions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  const direccio = direccions[event.key];
  if (!direccio) return;

  event.preventDefault();
  const pas = event.shiftKey ? 10 : 1;
  desplacarSeleccio(direccio[0] * pas, direccio[1] * pas);
}

function handleEditorKeyDown(event) {
  if (event.key === "Escape") {
    gestionarEscape();
    return;
  }

  if (esCampEditable(event.target)) return;

  if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
    event.preventDefault();
    alternarAjuda();
    return;
  }

  if (!form || obtenirDialogAjuda()?.open) return;

  if (event.code === "Space" && !esControlInteractiu(event.target)) {
    isSpaceDown = true;
    event.preventDefault();
    return;
  }

  if (event.ctrlKey || event.metaKey) {
    gestionarDreceresControl(event);
    return;
  }

  if ((event.key === "Delete" || event.key === "Backspace") && selectedFigures.length > 0) {
    event.preventDefault();
    eliminarSeleccionades();
    return;
  }

  gestionarTeclesFletxa(event);
}

function handleEditorKeyUp(event) {
  if (event.code === "Space") isSpaceDown = false;
}

function bindKeyboardShortcuts() {
  document.addEventListener("keydown", handleEditorKeyDown);
  document.addEventListener("keyup", handleEditorKeyUp);

  document.getElementById("btnHelp")?.addEventListener("click", alternarAjuda);
  document.getElementById("btnCloseHelp")?.addEventListener("click", tancarAjuda);

  const dialog = obtenirDialogAjuda();
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) tancarAjuda();
  });
}
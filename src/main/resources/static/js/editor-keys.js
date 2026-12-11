function isEditableField(target) {
  if (!target) return false;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable === true;
}

function isInteractiveControl(target) {
  return Boolean(target && ["BUTTON", "A", "SUMMARY"].includes(target.tagName));
}

function getHelpDialog() {
  return document.getElementById("helpDialog");
}

function openHelp() {
  const dialog = getHelpDialog();
  if (!dialog || dialog.open) return;
  dialog.showModal ? dialog.showModal() : dialog.setAttribute("open", "");
}

function closeHelp() {
  const dialog = getHelpDialog();
  if (!dialog) return;
  dialog.close && dialog.open ? dialog.close() : dialog.removeAttribute("open");
}

function toggleHelp() {
  const dialog = getHelpDialog();
  if (dialog) dialog.open ? closeHelp() : openHelp();
}

function moveSelection(dx, dy) {
  if (selectedFigures.length === 0) return;

  saveUndoStep();
  selectedFigures.forEach((fig) => applyDisplacement(fig, dx, dy));
  redraw();
  renderFigureList();
  saveDrawing();
}

function handleEscape() {
  closeHelp();
  if (toolMode === "eyedropper" || toolMode === "pan") {
    selectTool("SELECT", "btnSelect");
  }
  if (isSelecting) {
    isSelecting = false;
    selectionStart = null;
    selectionRect = null;
    selectionBase = [];
    redraw();
  }
}

function handleControlShortcuts(event) {
  const actions = {
    c: copySelection,
    x: cutSelection,
    v: pasteFigures,
    d: duplicateSelection,
    a: () => setSelectedFigures(figures.slice()),
    z: () => (event.shiftKey ? redoDrawing() : undoDrawing()),
    y: redoDrawing,
  };

  const action = actions[event.key.toLowerCase()];
  if (!action) return;
  event.preventDefault();
  action();
}

function handleArrowKeys(event) {
  if (!selectedFigures.length) return;

  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  const direction = directions[event.key];
  if (!direction) return;

  event.preventDefault();
  const step = event.shiftKey ? 10 : 1;
  moveSelection(direction[0] * step, direction[1] * step);
}

function handleEditorKeyDown(event) {
  if (event.key === "Escape") {
    handleEscape();
    return;
  }

  if (isEditableField(event.target)) return;

  if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
    event.preventDefault();
    toggleHelp();
    return;
  }

  if (!form || getHelpDialog()?.open) return;

  if (event.code === "Space" && !isInteractiveControl(event.target)) {
    isSpaceDown = true;
    event.preventDefault();
    return;
  }

  if (event.ctrlKey || event.metaKey) {
    handleControlShortcuts(event);
    return;
  }

  if ((event.key === "Delete" || event.key === "Backspace") && selectedFigures.length > 0) {
    event.preventDefault();
    deleteSelectedFigures();
    return;
  }

  handleArrowKeys(event);
}

function handleEditorKeyUp(event) {
  if (event.code === "Space") isSpaceDown = false;
}

function bindKeyboardShortcuts() {
  document.addEventListener("keydown", handleEditorKeyDown);
  document.addEventListener("keyup", handleEditorKeyUp);

  document.getElementById("btnHelp")?.addEventListener("click", toggleHelp);
  document.getElementById("btnCloseHelp")?.addEventListener("click", closeHelp);

  const dialog = getHelpDialog();
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) closeHelp();
  });
}
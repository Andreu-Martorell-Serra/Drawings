// Keyboard shortcuts and the help dialog.

const SHORTCUT_ACTIONS = {
  c: copySelection,
  x: cutSelection,
  v: pasteFigures,
  d: duplicateSelection,
  a: () => setSelectedFigures(figures.slice()),
  z: (event) => (event.shiftKey ? redoDrawing() : undoDrawing()),
  y: redoDrawing,
};

function isEditableField(target) {
  if (!target) {
    return false;
  }
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable === true;
}

function isInteractiveControl(target) {
  return Boolean(target && ["BUTTON", "A", "SUMMARY"].includes(target.tagName));
}

function getHelpDialog() {
  return byId("helpDialog");
}

function openHelp() {
  const dialog = getHelpDialog();
  if (!dialog || dialog.open) {
    return;
  }
  dialog.showModal ? dialog.showModal() : dialog.setAttribute("open", "");
}

function closeHelp() {
  const dialog = getHelpDialog();
  if (!dialog) {
    return;
  }
  dialog.close && dialog.open ? dialog.close() : dialog.removeAttribute("open");
}

function toggleHelp() {
  const dialog = getHelpDialog();
  if (!dialog) {
    return;
  }
  dialog.open ? closeHelp() : openHelp();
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
  const action = SHORTCUT_ACTIONS[event.key.toLowerCase()];
  if (!action) {
    return;
  }

  event.preventDefault();
  action(event);
}

function handleArrowKeys(event) {
  if (selectedFigures.length === 0) {
    return;
  }

  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  const direction = directions[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  const step = event.shiftKey ? 10 : 1;
  moveSelection(direction[0] * step, direction[1] * step);
}

function handleEditorKeyDown(event) {
  if (event.key === "Escape") {
    handleEscape();
    return;
  }

  if (isEditableField(event.target)) {
    return;
  }

  if (isHelpShortcut(event)) {
    event.preventDefault();
    toggleHelp();
    return;
  }

  if (!form || getHelpDialog()?.open) {
    return;
  }

  if (handleSpaceKey(event)) {
    return;
  }

  if (event.ctrlKey || event.metaKey) {
    handleControlShortcuts(event);
    return;
  }

  if (handleDeleteKey(event)) {
    return;
  }

  handleArrowKeys(event);
}

function isHelpShortcut(event) {
  return event.key === "?" || (event.key === "/" && event.shiftKey);
}

function handleSpaceKey(event) {
  if (event.code !== "Space" || isInteractiveControl(event.target)) {
    return false;
  }

  isSpaceDown = true;
  event.preventDefault();
  return true;
}

function handleDeleteKey(event) {
  const isDelete = event.key === "Delete" || event.key === "Backspace";
  if (!isDelete || selectedFigures.length === 0) {
    return false;
  }

  event.preventDefault();
  deleteSelectedFigures();
  return true;
}

function handleEditorKeyUp(event) {
  if (event.code === "Space") {
    isSpaceDown = false;
  }
}

function bindKeyboardShortcuts() {
  document.addEventListener("keydown", handleEditorKeyDown);
  document.addEventListener("keyup", handleEditorKeyUp);

  bindClick("btnHelp", toggleHelp);
  bindClick("btnCloseHelp", closeHelp);

  const dialog = getHelpDialog();
  if (dialog) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        closeHelp();
      }
    });
  }
}

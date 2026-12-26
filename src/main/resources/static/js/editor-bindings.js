// Binding of form fields, toolbar buttons and file controls.

function bindEditorEvents() {
  if (!form) {
    return;
  }

  bindFormEvents();
  bindCanvasEvents();
}

function bindFormEvents() {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveDrawing();
  });

  bindDrawingNameInput();
  bindHistoryButtons();
  bindZoomButtons();
  bindClick("btnReloadRemote", reloadRemoteDrawing);
  bindToolButtons();
  bindFileButtons();
  bindDimensionInput(inputCanvasWidth, "width");
  bindDimensionInput(inputCanvasHeight, "height");
  bindAppearanceInputs();
  bindDeleteButtons();
}

function bindDrawingNameInput() {
  bindEvent(inputName, "focus", startEditing);
  bindEvent(inputName, "change", finishEditing);
}

function bindHistoryButtons() {
  bindClick("btnUndo", undoDrawing);
  bindClick("btnRedo", redoDrawing);
  bindClick("btnCopy", copySelection);
  bindClick("btnCut", cutSelection);
  bindClick("btnPaste", pasteFigures);
  bindClick("btnDuplicate", duplicateSelection);
}

function bindZoomButtons() {
  bindClick("btnZoomIn", () => zoomCentered(ZOOM_STEP));
  bindClick("btnZoomOut", () => zoomCentered(1 / ZOOM_STEP));
  bindClick("btnZoomReset", resetView);
}

function bindToolButtons() {
  TOOL_BUTTONS.forEach(([buttonId, type]) => {
    bindClick(buttonId, () => selectTool(type, buttonId));
  });
}

function bindFileButtons() {
  bindClick("btnExportSvg", exportSVG);
  bindClick("btnExportJson", exportJSON);

  const importInput = byId("importJsonFile");
  if (!importInput) {
    return;
  }

  bindClick("btnImportJson", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    if (file) {
      importJSON(file);
    }
    importInput.value = "";
  });
}

function bindDimensionInput(input, property) {
  if (!input) {
    return;
  }

  input.addEventListener("focus", startEditing);
  input.addEventListener("input", () => {
    const value = Number(input.value);
    if (Number.isInteger(value) && value > 0 && value <= MAX_CANVAS_SIZE) {
      canvas[property] = value;
      resizeCanvasDisplay();
      redraw();
    }
  });
  input.addEventListener("change", finishEditing);
}

function bindAppearanceInputs() {
  bindColorInput();
  bindSizeInput();
}

function bindColorInput() {
  if (!inputColor) {
    return;
  }

  inputColor.addEventListener("focus", startEditing);
  inputColor.addEventListener("input", () => {
    if (selectedFigures.length === 0) {
      return;
    }
    selectedFigures.forEach((figure) => {
      figure.color = inputColor.value;
    });
    redraw();
  });
  inputColor.addEventListener("change", () => {
    finishEditing();
    addRecentColor(inputColor.value);
    renderFigureList();
  });
}

function bindSizeInput() {
  if (!inputSize) {
    return;
  }

  inputSize.addEventListener("focus", startEditing);
  inputSize.addEventListener("input", () => {
    if (selectedFigures.length === 0) {
      return;
    }
    selectedFigures.forEach((figure) => {
      if (figure.x !== undefined) {
        figure.size = Number(inputSize.value) || DEFAULT_FIGURE_SIZE;
      }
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
    if (selectedFigures.length > 0) {
      deleteSelectedFigures();
    }
  });
  bindClick("btnDeleteAll", clearAllFigures);
}

function clearAllFigures() {
  if (figures.length === 0) {
    return;
  }
  const confirmText = window.drawingsI18n?.t("clearAllConfirm")
    || "Clear all figures? This action can be undone with Ctrl+Z.";
  if (!window.confirm(confirmText)) {
    return;
  }
  deleteFigures(figures.slice());
}

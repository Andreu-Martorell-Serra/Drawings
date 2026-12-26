// Figure lifecycle operations: ordering, deletion, clipboard and movement.

function reorderFigure(from, to) {
  if (!isValidLayerMove(from, to)) {
    return;
  }

  saveUndoStep();
  const [figure] = figures.splice(from, 1);
  figures.splice(to, 0, figure);
  refreshEditorAndSave();
}

function isValidLayerMove(from, to) {
  return from !== to
    && from >= 0
    && to >= 0
    && from < figures.length
    && to < figures.length;
}

function moveLayer(figure, direction) {
  const from = figures.indexOf(figure);
  if (from !== -1) {
    reorderFigure(from, from + direction);
  }
}

function deleteFigures(figuresToDelete) {
  const existingFigures = figuresToDelete.filter((figure) => figures.includes(figure));
  if (existingFigures.length === 0) {
    return;
  }

  saveUndoStep();
  figures = figures.filter((figure) => !existingFigures.includes(figure));
  selectedFigures = selectedFigures.filter((figure) => !existingFigures.includes(figure));

  if (existingFigures.includes(currentPointsFigure)) {
    currentPointsFigure = null;
  }
  if (existingFigures.includes(currentFreehandFigure)) {
    currentFreehandFigure = null;
    isDrawing = false;
  }

  refreshEditorAndSave();
}

function deleteFigure(figure) {
  deleteFigures([figure]);
}

function deleteSelectedFigures() {
  deleteFigures(selectedFigures);
}

function copySelection() {
  if (selectedFigures.length === 0) {
    return;
  }
  clipboardFigures = cloneData(selectedFigures);
  clipboardOffset = 0;
  saveClipboard();
}

function cutSelection() {
  if (selectedFigures.length === 0) {
    return;
  }
  copySelection();
  deleteSelectedFigures();
}

function applyDisplacement(figure, dx, dy) {
  if (isStrokeFigure(figure)) {
    figure.points = (figure.points || []).map((point) => ({
      x: point.x + dx,
      y: point.y + dy,
    }));
    return;
  }

  figure.x += dx;
  figure.y += dy;
}

function insertCopies(source, offset) {
  if (source.length === 0) {
    return;
  }

  saveUndoStep();
  const copies = cloneData(source);
  copies.forEach((figure) => {
    applyDisplacement(figure, offset, offset);
    figure.name = `${window.drawingsI18n?.t("copyOf") || "Copy of"} ${figure.name || "figure"}`;
  });

  figures = figures.concat(copies);
  selectedFigures = copies;
  refreshEditorAndSave();
}

function pasteFigures() {
  if (clipboardFigures.length === 0) {
    return;
  }
  clipboardOffset += PASTE_OFFSET;
  insertCopies(clipboardFigures, clipboardOffset);
}

function duplicateSelection() {
  insertCopies(selectedFigures, PASTE_OFFSET);
}

function moveSelection(dx, dy) {
  if (selectedFigures.length === 0) {
    return;
  }

  saveUndoStep();
  selectedFigures.forEach((figure) => applyDisplacement(figure, dx, dy));
  refreshEditorAndSave();
}

function loadClipboard() {
  const stored = readStoredJson(CLIPBOARD_STORAGE_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

function saveClipboard() {
  writeStoredJson(CLIPBOARD_STORAGE_KEY, clipboardFigures);
}

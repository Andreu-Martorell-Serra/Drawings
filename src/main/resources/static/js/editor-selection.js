// Selection state and the accessible announcement of the current selection.

function isFigureSelected(figure) {
  return selectedFigures.includes(figure);
}

function setSelectedFigures(figuresList) {
  selectedFigures = [...new Set(figuresList)];
  updateSelectionViews();
}

function toggleFigureSelection(figure) {
  selectedFigures = isFigureSelected(figure)
    ? selectedFigures.filter((selected) => selected !== figure)
    : [...selectedFigures, figure];
  updateSelectionViews();
}

function clearSelection() {
  if (selectedFigures.length === 0) {
    return;
  }
  selectedFigures = [];
  updateSelectionViews();
}

function updateSelectionViews() {
  redraw();
  updateFigureListSelection();
  announceSelection();
}

function announceSelection() {
  const status = byId("selectionStatus");
  if (!status) {
    return;
  }

  if (selectedFigures.length === 0) {
    status.textContent = window.drawingsI18n?.t("noFiguresSelected") || "No figures selected.";
    return;
  }

  const names = selectedFigures.map((figure) => figure.name).join(", ");
  const key = selectedFigures.length === 1 ? "oneFigureSelected" : "manyFiguresSelected";
  status.textContent = window.drawingsI18n?.t(key, {
    count: selectedFigures.length,
    names,
  }) || `${selectedFigures.length} figures selected: ${names}`;
}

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
    status.textContent = "No figures selected.";
    return;
  }

  const names = selectedFigures.map((figure) => figure.name).join(", ");
  const noun = selectedFigures.length === 1 ? "figure" : "figures";
  status.textContent = `${selectedFigures.length} ${noun} selected: ${names}`;
}

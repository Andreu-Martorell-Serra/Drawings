const DEFAULT_RECENT_COLORS = [
  "#0000ff",
  "#e11d48",
  "#16a34a",
  "#f59e0b",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4b5563",
  "#000000",
  "#ffffff",
];

function isFigureSelected(fig) {
  return selectedFigures.includes(fig);
}

function loadRecentColors() {
  try {
    const savedColors = JSON.parse(localStorage.getItem("drawings.recentColors") || "null");
    if (Array.isArray(savedColors) && savedColors.length > 0) return savedColors.slice(0, 10);
  } catch {}
  return DEFAULT_RECENT_COLORS.slice();
}

function saveRecentColors() {
  try {
    localStorage.setItem("drawings.recentColors", JSON.stringify(recentColors));
  } catch {}
}

function addRecentColor(color) {
  if (!color) return;
  const normalizedColor = String(color).toLowerCase();
  recentColors = [
    normalizedColor,
    ...recentColors.filter((c) => String(c).toLowerCase() !== normalizedColor),
  ].slice(0, 10);
  saveRecentColors();
  renderRecentColors();
}

function renderRecentColors() {
  const container = document.getElementById("recentColors");
  if (!container) return;

  container.innerHTML = "";
  recentColors.forEach((color, index) => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "recent-color";
    swatch.style.backgroundColor = color;
    swatch.title = `Recent color ${index + 1}: ${color}`;
    swatch.setAttribute("aria-label", `Use color ${color}`);
    swatch.addEventListener("click", () => applyColor(color));
    container.appendChild(swatch);
  });
}

function applyColor(color) {
  inputColor.value = color;
  if (selectedFigures.length > 0) {
    startEditing();
    selectedFigures.forEach((fig) => (fig.color = color));
    finishEditing();
    redraw();
    renderFigureList();
  }
  addRecentColor(color);
}

function rgbAHex(r, g, b) {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function pickCanvasColor(pos) {
  const figure = findClickedFigure(pos);
  if (figure?.color) return figure.color;

  try {
    const [r, g, b, a] = ctx.getImageData(pos.x, pos.y, 1, 1).data;
    if (a > 0) return rgbAHex(r, g, b);
  } catch {}
  return null;
}

function setSelectedFigures(list) {
  selectedFigures = [...new Set(list)];
  redraw();
  updateFigureListSelection();
  announceSelection();
}

function toggleFigureSelection(fig) {
  const index = selectedFigures.indexOf(fig);
  index === -1 ? selectedFigures.push(fig) : selectedFigures.splice(index, 1);
  redraw();
  updateFigureListSelection();
  announceSelection();
}

function clearSelection() {
  if (selectedFigures.length === 0) return;
  selectedFigures = [];
  redraw();
  updateFigureListSelection();
  announceSelection();
}

function announceSelection() {
  const status = document.getElementById("selectionStatus");
  if (!status) return;

  if (selectedFigures.length === 0) {
    status.textContent = "No figures selected.";
    return;
  }

  const names = selectedFigures.map((fig) => fig.name).join(", ");
  status.textContent = `${selectedFigures.length} ${selectedFigures.length === 1 ? "figure selected" : "figures selected"}: ${names}`;
}

function applySelectionInputStyle(input, selected) {
  if (!input) return;
  input.style.fontWeight = selected ? "bold" : "";
  input.style.border = selected ? "2px solid #007bff" : "";
}

function updateFigureListSelection() {
  figureList.querySelectorAll("li[data-index]").forEach((li) => {
    const fig = figures[Number(li.dataset.index)];
    const selected = Boolean(fig && isFigureSelected(fig));
    li.classList.toggle("selected", selected);
    applySelectionInputStyle(li.querySelector("input"), selected);
  });
}

function createLayerControl(fig, className, text, title, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.title = title;
  button.setAttribute("aria-label", `${title} ${fig.name}`);
  button.addEventListener("click", onClick);
  return button;
}

function createLayerButtons(fig) {
  const layerButtons = document.createElement("span");
  layerButtons.className = "layer-buttons";
  [
    ["▲", "Bring forward", 1],
    ["▼", "Send backward", -1],
  ].forEach(([text, title, dir]) => {
    layerButtons.appendChild(
      createLayerControl(fig, "layer-button", text, title, () => moveLayer(fig, dir)),
    );
  });

  return [
    layerButtons,
    createLayerControl(fig, "figure-delete-button", "🗑️", "Delete figure", () => deleteFigure(fig)),
  ];
}

function bindLayerDrop(li) {
  li.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    li.classList.add("drop-target");
  });
  li.addEventListener("dragleave", () => li.classList.remove("drop-target"));
  li.addEventListener("drop", (event) => {
    event.preventDefault();
    li.classList.remove("drop-target");
    const from = Number(event.dataTransfer.getData("text/plain"));
    const to = Number(li.dataset.index);
    if (Number.isInteger(from) && from >= 0 && from < figures.length && Number.isInteger(to)) {
      reorderFigure(from, to);
    }
  });
}

function createLayerElement(fig, index) {
  const li = document.createElement("li");
  const selected = isFigureSelected(fig);
  li.dataset.index = String(index);
  li.classList.toggle("selected", selected);

  if (form) {
    const dragHandle = document.createElement("span");
    dragHandle.className = "drag-handle";
    dragHandle.textContent = "⠿";
    dragHandle.draggable = true;
    dragHandle.title = "Drag to change layer";
    dragHandle.setAttribute("aria-label", `Reorder ${fig.name}`);
    dragHandle.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", String(index));
      event.dataTransfer.effectAllowed = "move";
      li.classList.add("dragging");
    });
    dragHandle.addEventListener("dragend", () => li.classList.remove("dragging"));
    li.appendChild(dragHandle);
  }

  const thumb = document.createElement("canvas");
  thumb.className = "figure-thumb";
  thumb.title = `Miniatura de ${fig.name}`;
  thumb.setAttribute("aria-hidden", "true");
  renderThumbnail(fig, thumb);
  li.appendChild(thumb);

  const input = document.createElement("input");
  input.type = "text";
  input.value = fig.name;
  input.setAttribute("aria-label", `Name of figure ${fig.name}`);
  input.readOnly = !form;
  applySelectionInputStyle(input, selected);

  input.addEventListener("focus", () => {
    startEditing();
    selectedFigures = [fig];
    redraw();
    updateFigureListSelection();
    inputColor.value = fig.color;
    if (fig.size) inputSize.value = fig.size;
  });
  input.addEventListener("input", () => (fig.name = input.value));
  input.addEventListener("change", finishEditing);
  li.appendChild(input);

  if (form) {
    li.append(...createLayerButtons(fig));
    bindLayerDrop(li);
  }

  return li;
}

function renderFigureList() {
  figureList.innerHTML = "";
  for (let i = figures.length - 1; i >= 0; i--) {
    const fig = figures[i];
    if (!fig.name) fig.name = `Figure ${i + 1}`;
    figureList.appendChild(createLayerElement(fig, i));
  }
}

function reorderFigure(from, to) {
  if (from === to || from < 0 || to < 0 || from >= figures.length || to >= figures.length) return;
  saveUndoStep();
  const [figure] = figures.splice(from, 1);
  figures.splice(to, 0, figure);
  redraw();
  renderFigureList();
  saveDrawing();
}

function moveLayer(fig, direction) {
  const from = figures.indexOf(fig);
  if (from !== -1) reorderFigure(from, from + direction);
}

function deleteFigures(list) {
  const aEliminar = list.filter((fig) => figures.includes(fig));
  if (aEliminar.length === 0) return;

  saveUndoStep();
  figures = figures.filter((fig) => !aEliminar.includes(fig));
  selectedFigures = selectedFigures.filter((fig) => !aEliminar.includes(fig));

  if (aEliminar.includes(currentPointsFigure)) currentPointsFigure = null;
  if (aEliminar.includes(currentFreehandFigure)) {
    currentFreehandFigure = null;
    isDrawing = false;
  }

  redraw();
  renderFigureList();
  saveDrawing();
}

function deleteFigure(fig) {
  deleteFigures([fig]);
}

function deleteSelectedFigures() {
  deleteFigures(selectedFigures);
}

function cloneFigures(list) {
  return JSON.parse(JSON.stringify(list));
}

function copySelection() {
  if (selectedFigures.length === 0) return;
  clipboardFigures = cloneFigures(selectedFigures);
  clipboardOffset = 0;
  try {
    localStorage.setItem("drawings.clipboard", JSON.stringify(clipboardFigures));
  } catch {}
}

function cutSelection() {
  if (selectedFigures.length === 0) return;
  copySelection();
  deleteSelectedFigures();
}

function applyDisplacement(fig, dx, dy) {
  if (isStrokeFigure(fig)) {
    fig.points = (fig.points || []).map((p) => ({ x: p.x + dx, y: p.y + dy }));
  } else {
    fig.x += dx;
    fig.y += dy;
  }
}

function insertCopies(source, offset) {
  if (source.length === 0) return;

  saveUndoStep();
  const copies = cloneFigures(source);
  copies.forEach((fig) => {
    applyDisplacement(fig, offset, offset);
    fig.name = `Copy of ${fig.name || "figure"}`;
  });

  figures = figures.concat(copies);
  selectedFigures = copies;
  redraw();
  renderFigureList();
  saveDrawing();
}

function pasteFigures() {
  if (clipboardFigures.length === 0) return;
  clipboardOffset += 20;
  insertCopies(clipboardFigures, clipboardOffset);
}

function duplicateSelection() {
  insertCopies(selectedFigures, 20);
}

function formatVersionDate(updatedAt) {
  if (!updatedAt) return "Now";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return updatedAt;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function addVersionToHistory(drawing) {
  if (!drawing?.id || !drawing?.versionNumber) return;

  const versionPanel = document.getElementById("versionPanel");
  const versionList = document.getElementById("versionList");
  if (!versionPanel || !versionList) return;

  versionList.querySelectorAll("a.current").forEach((link) => {
    link.classList.remove("current");
    link.removeAttribute("aria-current");
  });

  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = `/drawings/editor?id=${encodeURIComponent(drawing.id)}`;
  link.className = "current";
  link.setAttribute("aria-current", "page");

  const number = document.createElement("span");
  number.className = "version-number";
  number.textContent = `v${drawing.versionNumber}`;

  const date = document.createElement("time");
  date.dateTime = drawing.updatedAt || "";
  date.textContent = formatVersionDate(drawing.updatedAt);

  link.append(number, date);
  item.appendChild(link);
  versionList.prepend(item);
  versionPanel.open = true;
}

function configurePanelToggle(buttonId, panelId) {
  const button = document.getElementById(buttonId);
  const panel = document.getElementById(panelId);
  if (!button || !panel) return;

  const label = button.dataset.panelLabel || button.textContent.trim();

  function updatePanelToggle(isHidden) {
    button.textContent = `${label}: ${isHidden ? "hidden" : "visible"}`;
    button.setAttribute("aria-expanded", String(!isHidden));
    button.setAttribute("aria-pressed", String(!isHidden));
    button.classList.toggle("panel-toggle-hidden", isHidden);
  }

  updatePanelToggle(panel.classList.contains("panel-hidden"));

  button.addEventListener("click", () => {
    updatePanelToggle(panel.classList.toggle("panel-hidden"));
  });
}

function selectTool(type, buttonId) {
  const modes = { SELECT: "select", PAN: "pan", EYEDROPPER: "eyedropper" };
  if (modes[type]) {
    toolMode = modes[type];
  } else {
    toolMode = "draw";
    currentType = type;
  }

  currentPointsFigure = null;
  clearSelection();
  redraw();
  renderFigureList();

  if (canvas) {
    canvas.style.cursor = "";
    canvas.classList.toggle("tool-select", toolMode === "select");
    canvas.classList.toggle("tool-pan", toolMode === "pan");
    canvas.classList.toggle("tool-eyedropper", toolMode === "eyedropper");
  }

  document.querySelectorAll(".sidebar button").forEach((b) => b.classList.remove("active"));
  document.getElementById(buttonId)?.classList.add("active");
}
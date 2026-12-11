const COLORS_RECENTS_PER_DEFECTE = [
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

function carregarColorsRecents() {
  try {
    const desats = JSON.parse(localStorage.getItem("drawings.recentColors") || "null");
    if (Array.isArray(desats) && desats.length > 0) return desats.slice(0, 10);
  } catch {}
  return COLORS_RECENTS_PER_DEFECTE.slice();
}

function desarColorsRecents() {
  try {
    localStorage.setItem("drawings.recentColors", JSON.stringify(recentColors));
  } catch {}
}

function afegirColorRecent(color) {
  if (!color) return;
  const normalitzat = String(color).toLowerCase();
  recentColors = [
    normalitzat,
    ...recentColors.filter((c) => String(c).toLowerCase() !== normalitzat),
  ].slice(0, 10);
  desarColorsRecents();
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
    swatch.title = `Color recent ${index + 1}: ${color}`;
    swatch.setAttribute("aria-label", `Usar el color ${color}`);
    swatch.addEventListener("click", () => aplicarColor(color));
    container.appendChild(swatch);
  });
}

function aplicarColor(color) {
  inputColor.value = color;
  if (selectedFigures.length > 0) {
    iniciarEdicio();
    selectedFigures.forEach((fig) => (fig.color = color));
    acabarEdicio();
    redraw();
    renderFigureList();
  }
  afegirColorRecent(color);
}

function rgbAHex(r, g, b) {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function agafarColorDeCanvas(pos) {
  const figura = findClickedFigure(pos);
  if (figura?.color) return figura.color;

  try {
    const [r, g, b, a] = ctx.getImageData(pos.x, pos.y, 1, 1).data;
    if (a > 0) return rgbAHex(r, g, b);
  } catch {}
  return null;
}

function setSelectedFigures(list) {
  selectedFigures = [...new Set(list)];
  redraw();
  actualitzarSeleccioLlista();
  anunciarSeleccio();
}

function toggleFigureSelection(fig) {
  const index = selectedFigures.indexOf(fig);
  index === -1 ? selectedFigures.push(fig) : selectedFigures.splice(index, 1);
  redraw();
  actualitzarSeleccioLlista();
  anunciarSeleccio();
}

function clearSelection() {
  if (selectedFigures.length === 0) return;
  selectedFigures = [];
  redraw();
  actualitzarSeleccioLlista();
  anunciarSeleccio();
}

function anunciarSeleccio() {
  const status = document.getElementById("selectionStatus");
  if (!status) return;

  if (selectedFigures.length === 0) {
    status.textContent = "No hi ha cap figura seleccionada.";
    return;
  }

  const names = selectedFigures.map((fig) => fig.name).join(", ");
  status.textContent = `${selectedFigures.length} ${selectedFigures.length === 1 ? "figura seleccionada" : "figures seleccionades"}: ${names}`;
}

function aplicarEstilSeleccioInput(input, selected) {
  if (!input) return;
  input.style.fontWeight = selected ? "bold" : "";
  input.style.border = selected ? "2px solid #007bff" : "";
}

function actualitzarSeleccioLlista() {
  figureList.querySelectorAll("li[data-index]").forEach((li) => {
    const fig = figures[Number(li.dataset.index)];
    const selected = Boolean(fig && isFigureSelected(fig));
    li.classList.toggle("selected", selected);
    aplicarEstilSeleccioInput(li.querySelector("input"), selected);
  });
}

function crearControlCapa(fig, className, text, title, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.title = title;
  button.setAttribute("aria-label", `${title} ${fig.name}`);
  button.addEventListener("click", onClick);
  return button;
}

function crearBotonsCapa(fig) {
  const layerButtons = document.createElement("span");
  layerButtons.className = "layer-buttons";
  [
    ["▲", "Portar endavant", 1],
    ["▼", "Enviar enrere", -1],
  ].forEach(([text, title, dir]) => {
    layerButtons.appendChild(
      crearControlCapa(fig, "layer-button", text, title, () => moureCapa(fig, dir)),
    );
  });

  return [
    layerButtons,
    crearControlCapa(fig, "figure-delete-button", "🗑️", "Eliminar figura", () => eliminarFigura(fig)),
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
      reordenarFigura(from, to);
    }
  });
}

function crearElementCapa(fig, index) {
  const li = document.createElement("li");
  const selected = isFigureSelected(fig);
  li.dataset.index = String(index);
  li.classList.toggle("selected", selected);

  if (form) {
    const dragHandle = document.createElement("span");
    dragHandle.className = "drag-handle";
    dragHandle.textContent = "⠿";
    dragHandle.draggable = true;
    dragHandle.title = "Arrossega per canviar la capa";
    dragHandle.setAttribute("aria-label", `Reordenar ${fig.name}`);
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
  input.setAttribute("aria-label", `Nom de la figura ${fig.name}`);
  input.readOnly = !form;
  aplicarEstilSeleccioInput(input, selected);

  input.addEventListener("focus", () => {
    iniciarEdicio();
    selectedFigures = [fig];
    redraw();
    actualitzarSeleccioLlista();
    inputColor.value = fig.color;
    if (fig.size) inputSize.value = fig.size;
  });
  input.addEventListener("input", () => (fig.name = input.value));
  input.addEventListener("change", acabarEdicio);
  li.appendChild(input);

  if (form) {
    li.append(...crearBotonsCapa(fig));
    bindLayerDrop(li);
  }

  return li;
}

function renderFigureList() {
  figureList.innerHTML = "";
  for (let i = figures.length - 1; i >= 0; i--) {
    const fig = figures[i];
    if (!fig.name) fig.name = `Figura ${i + 1}`;
    figureList.appendChild(crearElementCapa(fig, i));
  }
}

function reordenarFigura(from, to) {
  if (from === to || from < 0 || to < 0 || from >= figures.length || to >= figures.length) return;
  guardarPasUndo();
  const [figura] = figures.splice(from, 1);
  figures.splice(to, 0, figura);
  redraw();
  renderFigureList();
  saveDrawing();
}

function moureCapa(fig, direccio) {
  const from = figures.indexOf(fig);
  if (from !== -1) reordenarFigura(from, from + direccio);
}

function eliminarFigures(llista) {
  const aEliminar = llista.filter((fig) => figures.includes(fig));
  if (aEliminar.length === 0) return;

  guardarPasUndo();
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

function eliminarFigura(fig) {
  eliminarFigures([fig]);
}

function eliminarSeleccionades() {
  eliminarFigures(selectedFigures);
}

function clonarFigures(list) {
  return JSON.parse(JSON.stringify(list));
}

function copiarSeleccio() {
  if (selectedFigures.length === 0) return;
  clipboardFigures = clonarFigures(selectedFigures);
  clipboardOffset = 0;
  try {
    localStorage.setItem("drawings.clipboard", JSON.stringify(clipboardFigures));
  } catch {}
}

function retallarSeleccio() {
  if (selectedFigures.length === 0) return;
  copiarSeleccio();
  eliminarSeleccionades();
}

function aplicarDesplacament(fig, dx, dy) {
  if (esFiguraDeTraç(fig)) {
    fig.points = (fig.points || []).map((p) => ({ x: p.x + dx, y: p.y + dy }));
  } else {
    fig.x += dx;
    fig.y += dy;
  }
}

function inserirCopies(origen, offset) {
  if (origen.length === 0) return;

  guardarPasUndo();
  const noves = clonarFigures(origen);
  noves.forEach((fig) => {
    aplicarDesplacament(fig, offset, offset);
    fig.name = `Còpia de ${fig.name || "figura"}`;
  });

  figures = figures.concat(noves);
  selectedFigures = noves;
  redraw();
  renderFigureList();
  saveDrawing();
}

function enganxarFigures() {
  if (clipboardFigures.length === 0) return;
  clipboardOffset += 20;
  inserirCopies(clipboardFigures, clipboardOffset);
}

function duplicarSeleccio() {
  inserirCopies(selectedFigures, 20);
}

function formatVersionDate(updatedAt) {
  if (!updatedAt) return "Ara";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return updatedAt;
  return new Intl.DateTimeFormat("ca-ES", { dateStyle: "short", timeStyle: "short" }).format(date);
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
    button.textContent = `${label}: ${isHidden ? "ocultes" : "visibles"}`;
    button.setAttribute("aria-expanded", String(!isHidden));
    button.setAttribute("aria-pressed", String(!isHidden));
    button.classList.toggle("panel-toggle-hidden", isHidden);
  }

  updatePanelToggle(panel.classList.contains("panel-hidden"));

  button.addEventListener("click", () => {
    updatePanelToggle(panel.classList.toggle("panel-hidden"));
  });
}

function seleccionarEina(tipus, idBoto) {
  const modes = { SELECT: "select", PAN: "pan", EYEDROPPER: "eyedropper" };
  if (modes[tipus]) {
    toolMode = modes[tipus];
  } else {
    toolMode = "draw";
    currentType = tipus;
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
  document.getElementById(idBoto)?.classList.add("active");
}
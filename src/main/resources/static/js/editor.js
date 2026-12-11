let figures = initialFigures || [];
let selectedFigures = [];
let currentType = "CIRCLE";
let toolMode = "select";
let isDragging = false;
let isDrawing = false;
let isSelecting = false;
let selectionStart = null;
let selectionRect = null;
let selectionBase = [];
let currentFreehandFigure = null;
let currentPointsFigure = null;
let lastDragPos = null;
let estatAbansEditar = null;
let isPanning = false;
let panStart = null;
let isSpaceDown = false;
let resizeState = null;
const view = { zoom: 1, panX: 0, panY: 0 };

let clipboardFigures = carregarPortapapers();
let clipboardOffset = 0;
let recentColors = carregarColorsRecents();
const undoStack = [];
const redoStack = [];
let saveInProgress = false;
let saveRequested = false;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const form = document.getElementById("drawingForm");
const inputColor = document.getElementById("inputColor");
const inputSize = document.getElementById("inputSize");
const inputCanvasWidth = document.getElementById("inputCanvasWidth");
const inputCanvasHeight = document.getElementById("inputCanvasHeight");
const figureList = document.getElementById("figureList");

function carregarPortapapers() {
  try {
    const dades = JSON.parse(localStorage.getItem("drawings.clipboard") || "[]");
    return Array.isArray(dades) ? dades : [];
  } catch {
    return [];
  }
}

function obtenirDadesDibuix() {
  const id = form.inputDrawingId.value;
  const isNew = id === "";
  return {
    isNew,
    dto: {
      id: isNew ? null : id,
      name: form.inputName.value,
      figures,
      width: canvas.width,
      height: canvas.height,
    },
  };
}

function finalitzarDesament(data, isNew, saveStatus) {
  addVersionToHistory(data);
  form.inputDrawingId.value = data.id;
  if (!form.inputName.value) form.inputName.value = data.name;
  saveStatus.textContent = "Desat!";

  if (isNew) window.history.pushState({}, "", "/drawings/editor?id=" + data.id);
}

async function saveDrawing() {
  if (!form) return;

  saveRequested = true;
  if (saveInProgress) return;

  saveInProgress = true;
  const saveStatus = document.getElementById("saveStatus");
  try {
    while (saveRequested) {
      saveRequested = false;
      const { dto, isNew } = obtenirDadesDibuix();
      saveStatus.textContent = "Desant...";

      let response;
      try {
        response = await fetch("/drawings/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dto),
        });
      } catch (error) {
        console.error("No s'ha pogut desar el dibuix.", error);
        saveStatus.textContent = "Error de connexió en desar.";
        saveRequested = false;
        break;
      }

      if (!response.ok) {
        saveStatus.textContent = "Error en desar.";
        saveRequested = false;
        break;
      }

      let data;
      try {
        data = await response.json();
      } catch (error) {
        console.error("La resposta de desament no és vàlida.", error);
        saveStatus.textContent = "Resposta del servidor no vàlida.";
        saveRequested = false;
        break;
      }

      if (!data?.id) {
        console.error("La resposta de desament no inclou l'identificador del dibuix.");
        saveStatus.textContent = "No s'ha pogut confirmar el desament.";
        saveRequested = false;
        break;
      }

      finalitzarDesament(data, isNew, saveStatus);
    }
  } finally {
    saveInProgress = false;
  }
}

configurePanelToggle("btnToggleTools", "toolsPanel");
configurePanelToggle("btnToggleFigures", "figuresPanel");
configurePanelToggle("btnToggleVersions", "versionPanel");

bindEditorEvents();
bindKeyboardShortcuts();

window.addEventListener("popstate", () => window.location.reload());

redraw();
renderFigureList();
renderRecentColors();
resizeCanvasDisplay();
applyViewTransform();
seleccionarEina("SELECT", "btnSelect");

if ("ResizeObserver" in window) {
  new ResizeObserver(resizeCanvasDisplay).observe(canvas.parentElement);
} else {
  window.addEventListener("resize", resizeCanvasDisplay);
}
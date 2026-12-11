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
let stateBeforeEdit = null;
let isPanning = false;
let panStart = null;
let isSpaceDown = false;
let resizeState = null;
const view = { zoom: 1, panX: 0, panY: 0 };

let clipboardFigures = loadClipboard();
let clipboardOffset = 0;
let recentColors = loadRecentColors();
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

function loadClipboard() {
  try {
    const data = JSON.parse(localStorage.getItem("drawings.clipboard") || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function getDrawingData() {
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

function finishSave(data, isNew, saveStatus) {
  addVersionToHistory(data);
  form.inputDrawingId.value = data.id;
  if (!form.inputName.value) form.inputName.value = data.name;
  saveStatus.textContent = "Saved!";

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
      const { dto, isNew } = getDrawingData();
      saveStatus.textContent = "Saving...";

      let response;
      try {
        response = await fetch("/drawings/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dto),
        });
      } catch (error) {
        console.error("Could not save the drawing.", error);
        saveStatus.textContent = "Connection error while saving.";
        saveRequested = false;
        break;
      }

      if (!response.ok) {
        saveStatus.textContent = "Error saving.";
        saveRequested = false;
        break;
      }

      let data;
      try {
        data = await response.json();
      } catch (error) {
        console.error("The save response is invalid.", error);
        saveStatus.textContent = "Invalid server response.";
        saveRequested = false;
        break;
      }

      if (!data?.id) {
        console.error("The save response does not include the drawing ID.");
        saveStatus.textContent = "Could not confirm save.";
        saveRequested = false;
        break;
      }

      finishSave(data, isNew, saveStatus);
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
selectTool("SELECT", "btnSelect");

if ("ResizeObserver" in window) {
  new ResizeObserver(resizeCanvasDisplay).observe(canvas.parentElement);
} else {
  window.addEventListener("resize", resizeCanvasDisplay);
}
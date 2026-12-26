// Shared configuration and mutable editor state.
// The editor scripts are classic scripts loaded in a fixed order, so every
// binding declared here is available to the scripts that load after it.

const DEFAULT_FIGURE_SIZE = 50;
const MAX_RECENT_COLORS = 10;
const PASTE_OFFSET = 20;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 8;
const ZOOM_STEP = 1.12;
const RESIZE_HIT_RADIUS = 12;
const POINT_HIT_RADIUS = 8;
const MAX_CANVAS_SIZE = 4000;
const MAX_IMPORTED_FIGURES = 5000;
const MAX_IMPORTED_POINTS = 20000;
const MAX_TOTAL_IMPORTED_POINTS = 200000;
const MAX_IMPORT_FILE_BYTES = 20 * 1024 * 1024;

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

const IMPORTABLE_FIGURE_TYPES = ["CIRCLE", "SQUARE", "TRIANGLE", "STAR", "FREEHAND", "POINTS"];
const CLIPBOARD_STORAGE_KEY = "drawings.clipboard";
const RECENT_COLORS_STORAGE_KEY = "drawings.recentColors";
const SAVE_API_URL = "/drawings/save";
const EVENTS_API_URL = "/drawings/events";
const DATA_API_URL = "/drawings/data";

let figures = typeof initialFigures !== "undefined" && Array.isArray(initialFigures)
  ? initialFigures
  : [];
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

let clipboardFigures = [];
let clipboardOffset = 0;
let recentColors = [];
const undoStack = [];
const redoStack = [];

let saveInProgress = false;
let saveRequested = false;
let lastSavedState = null;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const form = document.getElementById("drawingForm");
const inputName = document.getElementById("inputName");
const inputDrawingId = document.getElementById("inputDrawingId");
const inputColor = document.getElementById("inputColor");
const inputSize = document.getElementById("inputSize");
const inputCanvasWidth = document.getElementById("inputCanvasWidth");
const inputCanvasHeight = document.getElementById("inputCanvasHeight");
const figureList = document.getElementById("figureList");

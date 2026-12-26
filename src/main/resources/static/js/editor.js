// Entry point: restore persisted preferences, bind the interface and render the
// initial drawing.

function initialiseEditor() {
  clipboardFigures = loadClipboard();
  recentColors = loadRecentColors();

  configurePanelToggle("btnToggleTools", "toolsPanel");
  configurePanelToggle("btnToggleFigures", "figuresPanel");
  configurePanelToggle("btnToggleVersions", "versionPanel");

  bindEditorEvents();
  bindKeyboardShortcuts();

  lastSavedState = getCurrentState();
  window.addEventListener("popstate", () => window.location.reload());

  redraw();
  renderFigureList();
  renderRecentColors();
  resizeCanvasDisplay();
  applyViewTransform();
  selectTool("SELECT", "btnSelect");

  observeCanvasResize();
}

function observeCanvasResize() {
  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeCanvasDisplay).observe(canvas.parentElement);
    return;
  }
  window.addEventListener("resize", resizeCanvasDisplay);
}

initialiseEditor();

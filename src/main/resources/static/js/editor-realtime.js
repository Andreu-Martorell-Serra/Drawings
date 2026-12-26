let drawingEventSource = null;
let pendingRemoteDrawing = null;

function translate(key, values) {
  return window.drawingsI18n?.t(key, values) || key;
}

function setLiveStatus(state) {
  const status = byId("liveStatus");
  const label = byId("liveStatusText");
  if (!status || !label) {
    return;
  }

  status.dataset.state = state;
  status.setAttribute("aria-label", translate("liveSyncStatus"));
  const key = {
    live: "live",
    reconnecting: "reconnecting",
    offline: "offline",
    notSaved: "notSaved",
  }[state];
  label.textContent = translate(key);
}

function startDrawingRealtime() {
  const drawingId = inputDrawingId?.value;
  if (!drawingId) {
    setLiveStatus("notSaved");
    return;
  }
  if (drawingEventSource) {
    return;
  }

  setLiveStatus("reconnecting");
  const separator = EVENTS_API_URL.includes("?") ? "&" : "?";
  drawingEventSource = new EventSource(`${EVENTS_API_URL}${separator}id=${encodeURIComponent(drawingId)}`);
  drawingEventSource.onopen = () => {
    setLiveStatus("live");
    refreshDrawingFromServer();
  };
  drawingEventSource.onerror = () => {
    setLiveStatus(drawingEventSource.readyState === EventSource.CLOSED ? "offline" : "reconnecting");
  };
  drawingEventSource.addEventListener("drawing-updated", refreshDrawingFromServer);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      refreshDrawingFromServer();
    }
  });
}

async function refreshDrawingFromServer() {
  const drawingId = inputDrawingId?.value;
  if (!drawingId) {
    return;
  }

  try {
    const response = await fetch(`${DATA_API_URL}?id=${encodeURIComponent(drawingId)}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        setLiveStatus("offline");
      }
      return;
    }

    const drawing = await response.json();
    if (!drawing?.id || !Number.isInteger(drawing.versionNumber)) {
      throw new Error("The server returned an invalid drawing.");
    }
    if (drawing.versionNumber <= Number(inputExpectedVersion?.value || 0)) {
      return;
    }

    if (saveInProgress || hasUnsavedLocalChanges()) {
      pendingRemoteDrawing = drawing;
      setSaveStatus(byId("saveStatus"), translate("remoteUpdatePending"));
      const reloadButton = byId("btnReloadRemote");
      if (reloadButton) {
        reloadButton.hidden = false;
      }
      return;
    }

    applyRemoteDrawing(drawing);
  } catch (error) {
    console.error("Could not refresh the drawing after a live update.", error);
    setSaveStatus(byId("saveStatus"), translate("refreshFailed"));
  }
}

function applyRemoteDrawing(drawing) {
  figures = Array.isArray(drawing.figures) ? drawing.figures : [];
  inputDrawingId.value = drawing.id;
  inputExpectedVersion.value = String(drawing.versionNumber);
  if (inputName) {
    inputName.value = drawing.name || "";
  }
  canvas.width = drawing.width;
  canvas.height = drawing.height;
  if (inputCanvasWidth) {
    inputCanvasWidth.value = String(drawing.width);
  }
  if (inputCanvasHeight) {
    inputCanvasHeight.value = String(drawing.height);
  }
  clearEditingState();
  lastSavedState = getCurrentState();
  pendingRemoteDrawing = null;

  const reloadButton = byId("btnReloadRemote");
  if (reloadButton) {
    reloadButton.hidden = true;
  }
  window.history.replaceState({}, "", `/drawings/editor?id=${encodeURIComponent(drawing.id)}`);
  resizeCanvasDisplay();
  redraw();
  renderFigureList();
  addVersionToHistory(drawing);
  setSaveStatus(byId("saveStatus"), translate("updatedByAnotherSession"));
}

function reloadRemoteDrawing() {
  if (!pendingRemoteDrawing || !window.confirm(translate("reloadRemoteConfirm"))) {
    return;
  }
  applyRemoteDrawing(pendingRemoteDrawing);
}

document.addEventListener("drawings-language-changed", () => {
  const status = byId("liveStatus");
  if (status) {
    setLiveStatus(status.dataset.state);
  }
});

document.addEventListener("DOMContentLoaded", startDrawingRealtime);

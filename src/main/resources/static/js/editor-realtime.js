let drawingEventSource = null;

function startDrawingRealtime() {
  const drawingId = inputDrawingId?.value;
  if (!drawingId || drawingEventSource) {
    return;
  }
  const separator = EVENTS_API_URL.includes("?") ? "&" : "?";
  drawingEventSource = new EventSource(`${EVENTS_API_URL}${separator}id=${encodeURIComponent(drawingId)}`);
  drawingEventSource.addEventListener("drawing-updated", async () => {
    const saveStatus = byId("saveStatus");
    try {
      const response = await fetch(`${DATA_API_URL}?id=${encodeURIComponent(drawingId)}`, { headers: { Accept: "application/json" } });
      if (!response.ok) return;
      const drawing = await response.json();
      figures = Array.isArray(drawing.figures) ? drawing.figures : [];
      inputExpectedVersion.value = drawing.versionNumber || "";
      redraw();
      renderFigureList();
      setSaveStatus(saveStatus, "Updated by another session.");
    } catch {
      setSaveStatus(saveStatus, "Could not refresh another session update.");
    }
  });
  drawingEventSource.onerror = () => {
    // EventSource reconnects automatically.
  };
}

document.addEventListener("DOMContentLoaded", startDrawingRealtime);

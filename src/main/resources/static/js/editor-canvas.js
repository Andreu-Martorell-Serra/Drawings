function getMousePos(event, allowOutside = false) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;

  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  if (!allowOutside && (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height)) return null;

  return {
    x: allowOutside ? Math.round(x) : Math.min(canvas.width - 1, Math.round(x)),
    y: allowOutside ? Math.round(y) : Math.min(canvas.height - 1, Math.round(y)),
  };
}

function clampZoom(zoom) {
  return Math.max(0.25, Math.min(8, zoom));
}

function applyViewTransform() {
  canvas.style.transform = `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})`;
  const label = document.getElementById("zoomLevel");
  if (label) label.textContent = Math.round(view.zoom * 100) + "%";
}

function zoomAtCursor(clientX, clientY, factor) {
  const oldZoom = view.zoom;
  const newZoom = clampZoom(oldZoom * factor);
  if (newZoom === oldZoom) return;

  const rect = canvas.getBoundingClientRect();
  const cursorX = clientX - (rect.left - view.panX);
  const cursorY = clientY - (rect.top - view.panY);

  view.panX = cursorX - (cursorX - view.panX) * (newZoom / oldZoom);
  view.panY = cursorY - (cursorY - view.panY) * (newZoom / oldZoom);
  view.zoom = newZoom;
  applyViewTransform();
}

function zoomCentered(factor) {
  const rect = canvas.getBoundingClientRect();
  zoomAtCursor(rect.left + rect.width / 2, rect.top + rect.height / 2, factor);
}

function resetView() {
  view.zoom = 1;
  view.panX = 0;
  view.panY = 0;
  applyViewTransform();
}

function resizeCanvasDisplay() {
  const wrap = canvas.parentElement;
  const wrapStyle = getComputedStyle(wrap);
  const canvasStyle = getComputedStyle(canvas);

  const otherChildren = Array.from(wrap.children).filter(
      (child) => child !== canvas && getComputedStyle(child).display !== "none",
  );

  const borderW = getStyleNumber(canvasStyle, "borderLeftWidth") + getStyleNumber(canvasStyle, "borderRightWidth");
  const borderH = getStyleNumber(canvasStyle, "borderTopWidth") + getStyleNumber(canvasStyle, "borderBottomWidth");

  const availW = wrap.clientWidth - getStyleNumber(wrapStyle, "paddingLeft") - getStyleNumber(wrapStyle, "paddingRight");
  const availH =
      wrap.clientHeight -
      getStyleNumber(wrapStyle, "paddingTop") -
      getStyleNumber(wrapStyle, "paddingBottom") -
      otherChildren.reduce((h, child) => h + child.getBoundingClientRect().height, 0) -
      otherChildren.length * getStyleNumber(wrapStyle, "rowGap");

  if (availW <= borderW || availH <= borderH) return;

  const scale = Math.min((availW - borderW) / canvas.width, (availH - borderH) / canvas.height);
  canvas.style.width = `${canvas.width * scale + borderW}px`;
  canvas.style.height = `${canvas.height * scale + borderH}px`;
}

function getStyleNumber(style, property) {
  return parseFloat(style[property]);
}

function figuraTePunts(fig, pos) {
  const punts = fig.points;
  if (!punts || punts.length === 0) return false;

  for (let i = 0; i < punts.length; i++) {
    const p = punts[i];
    if (Math.hypot(pos.x - p.x, pos.y - p.y) <= 8) return true;
    if (i === 0) continue;

    const ant = punts[i - 1];
    const dx = p.x - ant.x;
    const dy = p.y - ant.y;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((pos.x - ant.x) * dx + (pos.y - ant.y) * dy) / lenSq));
    if (Math.hypot(pos.x - ant.x - t * dx, pos.y - ant.y - t * dy) <= 8) return true;
  }
  return false;
}

function esFiguraDeTraç(fig) {
  return fig.type === "FREEHAND" || fig.type === "POINTS";
}

function obtenirLimitsFigura(fig) {
  if (esFiguraDeTraç(fig)) {
    const punts = fig.points || [];
    if (punts.length === 0) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };

    const xs = punts.map((p) => p.x);
    const ys = punts.map((p) => p.y);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  }

  const half = (fig.size || 50) / 2;
  return {
    minX: fig.x - half,
    maxX: fig.x + half,
    minY: fig.y - half,
    maxY: fig.y + half,
  };
}

function obtenirLimitsSeleccio() {
  const limits = selectedFigures.map(obtenirLimitsFigura);
  if (limits.length === 0) return null;

  return limits.reduce(
    (resultat, actual) => ({
      minX: Math.min(resultat.minX, actual.minX),
      maxX: Math.max(resultat.maxX, actual.maxX),
      minY: Math.min(resultat.minY, actual.minY),
      maxY: Math.max(resultat.maxY, actual.maxY),
    }),
    { ...limits[0] },
  );
}

function figuraIntersecaRect(fig, rect) {
  const limits = obtenirLimitsFigura(fig);
  return (
      limits.maxX >= rect.minX &&
      limits.minX <= rect.maxX &&
      limits.maxY >= rect.minY &&
      limits.minY <= rect.maxY
  );
}

function normalitzarRect(a, b) {
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxY: Math.max(a.y, b.y),
  };
}

function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const fig of figures) drawFigureShape(ctx, fig, 3);
  if (selectedFigures.length > 0) drawSelectionBounds();
  if (selectionRect) drawSelectionRect(selectionRect);
}

function drawSelectionRect(rect) {
  const width = Math.max(rect.maxX - rect.minX, 1);
  const height = Math.max(rect.maxY - rect.minY, 1);

  ctx.save();
  ctx.fillStyle = "rgba(23, 105, 170, 0.12)";
  ctx.fillRect(rect.minX, rect.minY, width, height);
  ctx.strokeStyle = "#1769aa";
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(rect.minX, rect.minY, width, height);
  ctx.restore();
}

function drawFigureShape(targetCtx, fig, lineWidth = 3) {
  const half = (fig.size || 50) / 2;
  targetCtx.fillStyle = fig.color;
  targetCtx.strokeStyle = fig.color;
  targetCtx.lineWidth = lineWidth;

  switch (fig.type) {
    case "CIRCLE":
      targetCtx.beginPath();
      targetCtx.arc(fig.x, fig.y, half, 0, Math.PI * 2);
      targetCtx.fill();
      break;
    case "SQUARE":
      targetCtx.fillRect(fig.x - half, fig.y - half, half * 2, half * 2);
      break;
    case "TRIANGLE":
      targetCtx.beginPath();
      targetCtx.moveTo(fig.x, fig.y - half);
      targetCtx.lineTo(fig.x - half, fig.y + half);
      targetCtx.lineTo(fig.x + half, fig.y + half);
      targetCtx.closePath();
      targetCtx.fill();
      break;
    case "STAR":
      targetCtx.beginPath();
      for (let j = 0; j < 14; j++) {
        const radius = j % 2 === 0 ? half : half * 0.4;
        const angle = (j * Math.PI) / 7 - Math.PI / 2;
        const x = fig.x + Math.cos(angle) * radius;
        const y = fig.y + Math.sin(angle) * radius;
        j === 0 ? targetCtx.moveTo(x, y) : targetCtx.lineTo(x, y);
      }
      targetCtx.closePath();
      targetCtx.fill();
      break;
    default:
      if (esFiguraDeTraç(fig) && fig.points?.length > 0) drawStrokeFigure(targetCtx, fig);
  }
}

function drawStrokeFigure(targetCtx, fig) {
  if (fig.type === "POINTS") {
    for (const punt of fig.points) {
      targetCtx.beginPath();
      targetCtx.arc(punt.x, punt.y, 4, 0, Math.PI * 2);
      targetCtx.fill();
    }
  }

  targetCtx.beginPath();
  targetCtx.moveTo(fig.points[0].x, fig.points[0].y);
  for (let j = 1; j < fig.points.length; j++) {
    targetCtx.lineTo(fig.points[j].x, fig.points[j].y);
  }
  targetCtx.stroke();
}

function renderThumbnail(fig, thumbCanvas) {
  const size = 40;
  const dpr = window.devicePixelRatio || 1;
  thumbCanvas.width = Math.round(size * dpr);
  thumbCanvas.height = Math.round(size * dpr);
  thumbCanvas.style.width = size + "px";
  thumbCanvas.style.height = size + "px";

  const thumbCtx = thumbCanvas.getContext("2d");
  thumbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  thumbCtx.clearRect(0, 0, size, size);

  const limits = obtenirLimitsFigura(fig);
  const width = Math.max(limits.maxX - limits.minX, 20);
  const height = Math.max(limits.maxY - limits.minY, 20);
  const scale = Math.min((size - 10) / width, (size - 10) / height);
  const offsetX = (size - width * scale) / 2 - limits.minX * scale;
  const offsetY = (size - height * scale) / 2 - limits.minY * scale;

  thumbCtx.save();
  thumbCtx.translate(offsetX, offsetY);
  thumbCtx.scale(scale, scale);
  drawFigureShape(thumbCtx, fig, 2 / scale);
  thumbCtx.restore();
}

function drawSelectionBounds() {
  const limits = obtenirLimitsSeleccio();
  if (!limits) return;

  const scale = canvas.getBoundingClientRect().width / canvas.width || 1;
  const radius = 5 / scale;
  ctx.save();
  ctx.strokeStyle = "#1769aa";
  ctx.lineWidth = 1 / scale;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(
    limits.minX,
    limits.minY,
    Math.max(limits.maxX - limits.minX, 1),
    Math.max(limits.maxY - limits.minY, 1),
  );
  ctx.setLineDash([]);

  if (form && toolMode === "select") {
    [
      [limits.minX, limits.minY],
      [limits.maxX, limits.minY],
      [limits.maxX, limits.maxY],
      [limits.minX, limits.maxY],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#1769aa";
      ctx.stroke();
    });
  }

  ctx.restore();
}
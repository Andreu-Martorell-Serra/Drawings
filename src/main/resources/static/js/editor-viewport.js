// Canvas viewport: zoom, pan and fitting the canvas into its container.

function getCanvasScale() {
  const rect = canvas.getBoundingClientRect();
  return rect.width / canvas.width || 1;
}

function getMousePos(event, allowOutside = false) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return null;
  }

  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  if (!allowOutside && (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height)) {
    return null;
  }

  return {
    x: allowOutside ? Math.round(x) : Math.min(canvas.width - 1, Math.round(x)),
    y: allowOutside ? Math.round(y) : Math.min(canvas.height - 1, Math.round(y)),
  };
}

function clampZoom(zoom) {
  return clamp(zoom, ZOOM_MIN, ZOOM_MAX);
}

function applyViewTransform() {
  canvas.style.transform = `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})`;
  setText("zoomLevel", Math.round(view.zoom * 100) + "%");
}

function zoomAtCursor(clientX, clientY, factor) {
  const oldZoom = view.zoom;
  const newZoom = clampZoom(oldZoom * factor);
  if (newZoom === oldZoom) {
    return;
  }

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

  const borderWidth = getHorizontalBorder(canvasStyle);
  const borderHeight = getVerticalBorder(canvasStyle);
  const availableWidth = getInnerWidth(wrap, wrapStyle);
  const availableHeight = getInnerHeight(wrap, wrapStyle) - getSiblingHeight(wrap, wrapStyle);

  if (availableWidth <= borderWidth || availableHeight <= borderHeight) {
    return;
  }

  const scale = Math.min(
    (availableWidth - borderWidth) / canvas.width,
    (availableHeight - borderHeight) / canvas.height
  );
  canvas.style.width = `${canvas.width * scale + borderWidth}px`;
  canvas.style.height = `${canvas.height * scale + borderHeight}px`;
}

function getHorizontalBorder(style) {
  return getStyleNumber(style, "borderLeftWidth") + getStyleNumber(style, "borderRightWidth");
}

function getVerticalBorder(style) {
  return getStyleNumber(style, "borderTopWidth") + getStyleNumber(style, "borderBottomWidth");
}

function getInnerWidth(element, style) {
  return element.clientWidth
    - getStyleNumber(style, "paddingLeft")
    - getStyleNumber(style, "paddingRight");
}

function getInnerHeight(element, style) {
  return element.clientHeight
    - getStyleNumber(style, "paddingTop")
    - getStyleNumber(style, "paddingBottom");
}

function getSiblingHeight(wrap, wrapStyle) {
  const siblings = Array.from(wrap.children).filter(
    (child) => child !== canvas && getComputedStyle(child).display !== "none"
  );
  const totalHeight = siblings.reduce(
    (height, sibling) => height + sibling.getBoundingClientRect().height,
    0
  );
  const totalGap = siblings.length * getStyleNumber(wrapStyle, "rowGap");
  return totalHeight + totalGap;
}

function getStyleNumber(style, property) {
  return parseFloat(style[property]);
}

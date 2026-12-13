// Canvas rendering for figures, selection handles and layer thumbnails.

const SELECTION_COLOR = "#1769aa";
const SELECTION_FILL = "rgba(23, 105, 170, 0.12)";
const THUMBNAIL_SIZE = 40;

function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  figures.forEach((figure) => drawFigureShape(ctx, figure, 3));

  if (selectedFigures.length > 0) {
    drawSelectionBounds();
  }
  if (selectionRect) {
    drawSelectionRect(selectionRect);
  }
}

function drawSelectionRect(rect) {
  const width = Math.max(rect.maxX - rect.minX, 1);
  const height = Math.max(rect.maxY - rect.minY, 1);

  ctx.save();
  ctx.fillStyle = SELECTION_FILL;
  ctx.fillRect(rect.minX, rect.minY, width, height);
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(rect.minX, rect.minY, width, height);
  ctx.restore();
}

function drawFigureShape(targetContext, figure, lineWidth = 3) {
  targetContext.fillStyle = figure.color;
  targetContext.strokeStyle = figure.color;
  targetContext.lineWidth = lineWidth;

  switch (figure.type) {
    case "CIRCLE":
      drawCircle(targetContext, figure);
      break;
    case "SQUARE":
      drawSquare(targetContext, figure);
      break;
    case "TRIANGLE":
      drawTriangle(targetContext, figure);
      break;
    case "STAR":
      drawStar(targetContext, figure);
      break;
    default:
      if (isStrokeFigure(figure) && figure.points?.length > 0) {
        drawStrokeFigure(targetContext, figure);
      }
  }
}

function drawCircle(targetContext, figure) {
  targetContext.beginPath();
  targetContext.arc(figure.x, figure.y, figureHalfSize(figure), 0, Math.PI * 2);
  targetContext.fill();
}

function drawSquare(targetContext, figure) {
  const half = figureHalfSize(figure);
  targetContext.fillRect(figure.x - half, figure.y - half, half * 2, half * 2);
}

function drawTriangle(targetContext, figure) {
  const half = figureHalfSize(figure);
  tracePolygon(targetContext, [
    { x: figure.x, y: figure.y - half },
    { x: figure.x - half, y: figure.y + half },
    { x: figure.x + half, y: figure.y + half },
  ]);
  targetContext.fill();
}

function drawStar(targetContext, figure) {
  tracePolygon(targetContext, starVertices(figure.x, figure.y, figureHalfSize(figure)));
  targetContext.fill();
}

function tracePolygon(targetContext, vertices) {
  targetContext.beginPath();
  vertices.forEach((vertex, index) => {
    if (index === 0) {
      targetContext.moveTo(vertex.x, vertex.y);
    } else {
      targetContext.lineTo(vertex.x, vertex.y);
    }
  });
  targetContext.closePath();
}

function drawStrokeFigure(targetContext, figure) {
  if (figure.type === "POINTS") {
    figure.points.forEach((point) => {
      targetContext.beginPath();
      targetContext.arc(point.x, point.y, 4, 0, Math.PI * 2);
      targetContext.fill();
    });
  }

  targetContext.beginPath();
  targetContext.moveTo(figure.points[0].x, figure.points[0].y);
  for (let index = 1; index < figure.points.length; index++) {
    targetContext.lineTo(figure.points[index].x, figure.points[index].y);
  }
  targetContext.stroke();
}

function renderThumbnail(figure, thumbnailCanvas) {
  const devicePixelRatio = window.devicePixelRatio || 1;
  thumbnailCanvas.width = Math.round(THUMBNAIL_SIZE * devicePixelRatio);
  thumbnailCanvas.height = Math.round(THUMBNAIL_SIZE * devicePixelRatio);
  thumbnailCanvas.style.width = THUMBNAIL_SIZE + "px";
  thumbnailCanvas.style.height = THUMBNAIL_SIZE + "px";

  const thumbnailContext = thumbnailCanvas.getContext("2d");
  thumbnailContext.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  thumbnailContext.clearRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);

  const bounds = getFigureBounds(figure);
  const width = Math.max(bounds.maxX - bounds.minX, 20);
  const height = Math.max(bounds.maxY - bounds.minY, 20);
  const scale = Math.min((THUMBNAIL_SIZE - 10) / width, (THUMBNAIL_SIZE - 10) / height);
  const offsetX = (THUMBNAIL_SIZE - width * scale) / 2 - bounds.minX * scale;
  const offsetY = (THUMBNAIL_SIZE - height * scale) / 2 - bounds.minY * scale;

  thumbnailContext.save();
  thumbnailContext.translate(offsetX, offsetY);
  thumbnailContext.scale(scale, scale);
  drawFigureShape(thumbnailContext, figure, 2 / scale);
  thumbnailContext.restore();
}

function drawSelectionBounds() {
  const bounds = getFiguresBounds(selectedFigures);
  if (!bounds) {
    return;
  }

  const scale = getCanvasScale();
  const radius = 5 / scale;
  ctx.save();
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.lineWidth = 1 / scale;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(
    bounds.minX,
    bounds.minY,
    Math.max(bounds.maxX - bounds.minX, 1),
    Math.max(bounds.maxY - bounds.minY, 1)
  );
  ctx.setLineDash([]);

  if (form && toolMode === "select") {
    getSelectionCornerPoints(bounds).forEach(({ x, y }) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = SELECTION_COLOR;
      ctx.stroke();
    });
  }

  ctx.restore();
}

function getSelectionCornerPoints(bounds) {
  return [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.maxY },
    { x: bounds.minX, y: bounds.maxY },
  ];
}

// Pure geometry helpers. These functions only inspect their arguments and are
// reused by rendering, hit testing, selection and SVG export.

const STAR_VERTEX_COUNT = 14;
const STAR_INNER_RATIO = 0.4;

function figureHalfSize(figure) {
  return (figure.size || DEFAULT_FIGURE_SIZE) / 2;
}

function isStrokeFigure(figure) {
  return figure.type === "FREEHAND" || figure.type === "POINTS";
}

function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function getFigureBounds(figure) {
  if (!isStrokeFigure(figure)) {
    const half = figureHalfSize(figure);
    return {
      minX: figure.x - half,
      maxX: figure.x + half,
      minY: figure.y - half,
      maxY: figure.y + half,
    };
  }

  const points = figure.points || [];
  if (points.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

function getFiguresBounds(figuresList) {
  if (figuresList.length === 0) {
    return null;
  }

  return figuresList
    .map(getFigureBounds)
    .reduce((result, bounds) => ({
      minX: Math.min(result.minX, bounds.minX),
      maxX: Math.max(result.maxX, bounds.maxX),
      minY: Math.min(result.minY, bounds.minY),
      maxY: Math.max(result.maxY, bounds.maxY),
    }));
}

function figureIntersectsRect(figure, rect) {
  const bounds = getFigureBounds(figure);
  return (
    bounds.maxX >= rect.minX &&
    bounds.minX <= rect.maxX &&
    bounds.maxY >= rect.minY &&
    bounds.minY <= rect.maxY
  );
}

function normalizeRect(first, second) {
  return {
    minX: Math.min(first.x, second.x),
    maxX: Math.max(first.x, second.x),
    minY: Math.min(first.y, second.y),
    maxY: Math.max(first.y, second.y),
  };
}

function figureHasPoint(figure, position) {
  const points = figure.points || [];
  return points.some((point, index) => {
    if (distance(position, point) <= POINT_HIT_RADIUS) {
      return true;
    }
    return index > 0 && distanceToSegment(position, points[index - 1], point) <= POINT_HIT_RADIUS;
  });
}

function distanceToSegment(position, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const ratio = lengthSquared === 0
    ? 0
    : clamp(((position.x - start.x) * dx + (position.y - start.y) * dy) / lengthSquared, 0, 1);

  return Math.hypot(
    position.x - start.x - ratio * dx,
    position.y - start.y - ratio * dy
  );
}

function starVertices(centerX, centerY, outerRadius) {
  return Array.from({ length: STAR_VERTEX_COUNT }, (_, index) => {
    const radius = index % 2 === 0 ? outerRadius : outerRadius * STAR_INNER_RATIO;
    const angle = (index * Math.PI) / (STAR_VERTEX_COUNT / 2) - Math.PI / 2;
    return {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    };
  });
}

// Small reusable helpers shared by the editor scripts.

function byId(id) {
  return document.getElementById(id);
}

function bindClick(id, handler) {
  const element = byId(id);
  if (element) {
    element.addEventListener("click", handler);
  }
}

function bindEvent(element, type, handler, options) {
  if (element) {
    element.addEventListener(type, handler, options);
  }
}

function readStoredJson(key, fallback) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null");
    return stored ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function setText(id, text) {
  const element = byId(id);
  if (element) {
    element.textContent = text;
  }
}

function capitalise(value) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

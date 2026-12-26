// Editor panels, recent colours and shared refresh helpers.

function refreshEditor() {
  redraw();
  renderFigureList();
}

function refreshEditorAndSave() {
  refreshEditor();
  saveDrawing();
}

function loadRecentColors() {
  const stored = readStoredJson(RECENT_COLORS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored.slice(0, MAX_RECENT_COLORS);
  }
  return DEFAULT_RECENT_COLORS.slice();
}

function saveRecentColors() {
  writeStoredJson(RECENT_COLORS_STORAGE_KEY, recentColors);
}

function addRecentColor(color) {
  if (!color) {
    return;
  }

  const normalizedColor = String(color).toLowerCase();
  recentColors = [
    normalizedColor,
    ...recentColors.filter((recent) => String(recent).toLowerCase() !== normalizedColor),
  ].slice(0, MAX_RECENT_COLORS);

  saveRecentColors();
  renderRecentColors();
}

function renderRecentColors() {
  const container = byId("recentColors");
  if (!container) {
    return;
  }

  container.innerHTML = "";
  recentColors.forEach((color, index) => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "recent-color";
    swatch.style.backgroundColor = color;
    swatch.title = window.drawingsI18n?.t("recentColorTitle", { index: index + 1, color })
      || `Recent color ${index + 1}: ${color}`;
    swatch.setAttribute("aria-label", window.drawingsI18n?.t("useColor", { color }) || `Use color ${color}`);
    swatch.addEventListener("click", () => applyColor(color));
    container.appendChild(swatch);
  });
}

function applyColor(color) {
  if (inputColor) {
    inputColor.value = color;
  }

  if (selectedFigures.length > 0) {
    startEditing();
    selectedFigures.forEach((figure) => {
      figure.color = color;
    });
    finishEditing();
    refreshEditor();
  }

  addRecentColor(color);
}

function configurePanelToggle(buttonId, panelId) {
  const button = byId(buttonId);
  const panel = byId(panelId);
  if (!button || !panel) {
    return;
  }

  const labelKey = button.dataset.panelI18n;
  const translate = (key) => window.drawingsI18n?.t(key) || key;
  const updateToggle = (isHidden) => {
    const label = translate(labelKey || button.textContent.trim());
    button.textContent = `${label}: ${translate(isHidden ? "hidden" : "visible")}`;
    button.setAttribute("aria-expanded", String(!isHidden));
    button.setAttribute("aria-pressed", String(!isHidden));
    button.classList.toggle("panel-toggle-hidden", isHidden);
  };

  const refreshToggle = () => updateToggle(panel.classList.contains("panel-hidden"));
  refreshToggle();
  document.addEventListener("drawings-language-changed", refreshToggle);
  button.addEventListener("click", () => {
    panel.classList.toggle("panel-hidden");
    refreshToggle();
  });
}

document.addEventListener("drawings-language-changed", () => {
  renderRecentColors();
  renderFigureList();
  announceSelection();
});

// Rendering and interactions of the figure list (layers panel).

function applySelectionInputStyle(input, selected) {
  if (!input) {
    return;
  }
  input.style.fontWeight = selected ? "bold" : "";
  input.style.border = selected ? "2px solid #007bff" : "";
}

function updateFigureListSelection() {
  if (!figureList) {
    return;
  }

  figureList.querySelectorAll("li[data-index]").forEach((item) => {
    const figure = figures[Number(item.dataset.index)];
    const selected = Boolean(figure && isFigureSelected(figure));
    item.classList.toggle("selected", selected);
    applySelectionInputStyle(item.querySelector("input"), selected);
  });
}

function createLayerControl(className, text, title, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.title = title;
  button.addEventListener("click", onClick);
  return button;
}

function createLayerButtons(figure) {
  const layerButtons = document.createElement("span");
  layerButtons.className = "layer-buttons";

  [
    ["▲", "Bring forward", 1],
    ["▼", "Send backward", -1],
  ].forEach(([text, title, direction]) => {
    const button = createLayerControl("layer-button", text, title, () => moveLayer(figure, direction));
    button.setAttribute("aria-label", `${title} ${figure.name}`);
    layerButtons.appendChild(button);
  });

  const deleteLabel = window.drawingsI18n?.t("deleteFigure") || "Delete figure";
  const deleteButton = createLayerControl(
    "figure-delete-button",
    "🗑️",
    deleteLabel,
    () => deleteFigure(figure)
  );
  deleteButton.setAttribute("aria-label", `${deleteLabel} ${figure.name}`);

  return [layerButtons, deleteButton];
}

function bindLayerDrop(item) {
  item.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    item.classList.add("drop-target");
  });

  item.addEventListener("dragleave", () => item.classList.remove("drop-target"));

  item.addEventListener("drop", (event) => {
    event.preventDefault();
    item.classList.remove("drop-target");

    const from = Number(event.dataTransfer.getData("text/plain"));
    const to = Number(item.dataset.index);
    if (Number.isInteger(from) && Number.isInteger(to)) {
      reorderFigure(from, to);
    }
  });
}

function createDragHandle(figure, index, item) {
  const handle = document.createElement("span");
  handle.className = "drag-handle";
  handle.textContent = "⠿";
  handle.draggable = true;
  handle.title = window.drawingsI18n?.t("dragToChangeLayer") || "Drag to change layer";
  handle.setAttribute("aria-label", `Reorder ${figure.name}`);

  handle.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", String(index));
    event.dataTransfer.effectAllowed = "move";
    item.classList.add("dragging");
  });
  handle.addEventListener("dragend", () => item.classList.remove("dragging"));

  return handle;
}

function createThumbnail(figure) {
  const thumbnail = document.createElement("canvas");
  thumbnail.className = "figure-thumb";
  thumbnail.title = window.drawingsI18n?.t("thumbnailOf", { name: figure.name })
    || `Thumbnail of ${figure.name}`;
  thumbnail.setAttribute("aria-hidden", "true");
  renderThumbnail(figure, thumbnail);
  return thumbnail;
}

function createNameInput(figure, selected) {
  const input = document.createElement("input");
  input.type = "text";
  input.value = figure.name;
  input.setAttribute("aria-label", `${window.drawingsI18n?.t("figureName") || "Name of figure"} ${figure.name}`);
  input.readOnly = !form;
  applySelectionInputStyle(input, selected);

  if (form) {
    input.addEventListener("focus", () => focusFigureRow(figure));
    input.addEventListener("input", () => {
      figure.name = input.value;
    });
    input.addEventListener("change", finishEditing);
  }

  return input;
}

function focusFigureRow(figure) {
  startEditing();
  selectedFigures = [figure];
  redraw();
  updateFigureListSelection();
  if (inputColor) {
    inputColor.value = figure.color;
  }
  if (inputSize && figure.size) {
    inputSize.value = figure.size;
  }
}

function createLayerElement(figure, index) {
  const item = document.createElement("li");
  const selected = isFigureSelected(figure);
  item.dataset.index = String(index);
  item.classList.toggle("selected", selected);

  if (form) {
    item.appendChild(createDragHandle(figure, index, item));
  }
  item.appendChild(createThumbnail(figure));
  item.appendChild(createNameInput(figure, selected));

  if (form) {
    item.append(...createLayerButtons(figure));
    bindLayerDrop(item);
  }

  return item;
}

function renderFigureList() {
  if (!figureList) {
    return;
  }

  figureList.innerHTML = "";
  for (let index = figures.length - 1; index >= 0; index--) {
    const figure = figures[index];
    if (!figure.name) {
      figure.name = window.drawingsI18n?.t("figureNumber", { index: index + 1 }) || `Figure ${index + 1}`;
    }
    figureList.appendChild(createLayerElement(figure, index));
  }
}

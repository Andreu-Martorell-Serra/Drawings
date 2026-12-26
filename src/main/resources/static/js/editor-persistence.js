// Saving the drawing and keeping the versions panel in sync.

function getDrawingData() {
  const id = inputDrawingId.value;
  const isNew = id === "";
  return {
    isNew,
    dto: {
      id: isNew ? null : id,
      name: inputName.value,
      figures,
      width: canvas.width,
      height: canvas.height,
      expectedVersion: inputExpectedVersion?.value ? Number(inputExpectedVersion.value) : null,
    },
  };
}

async function saveDrawing() {
  if (!form) {
    return;
  }

  saveRequested = true;
  if (saveInProgress) {
    return;
  }

  saveInProgress = true;
  try {
    while (saveRequested) {
      saveRequested = false;
      const saved = await saveCurrentDrawing();
      if (!saved) {
        break;
      }
    }
  } finally {
    saveInProgress = false;
  }
}

async function saveCurrentDrawing() {
  const saveStatus = byId("saveStatus");
  const { dto, isNew } = getDrawingData();
  const submittedState = JSON.stringify({
    figures: dto.figures,
    width: dto.width,
    height: dto.height,
    name: dto.name,
  });
  setSaveStatus(saveStatus, window.drawingsI18n?.t("saving") || "Saving...");

  let response;
  try {
    response = await requestSave(dto);
  } catch (error) {
    console.error("Could not save the drawing.", error);
    setSaveStatus(saveStatus, window.drawingsI18n?.t("connectionError") || "Connection error while saving.");
    return false;
  }

  if (!response.ok) {
    let message = window.drawingsI18n?.t("saveError") || "Error saving.";
    if (response.status === 409) {
      message = window.drawingsI18n?.t("figureConflict") || message;
    }
    if (response.status !== 409) {
      try {
        const errorBody = await response.json();
        if (errorBody?.error) {
          message = errorBody.error;
        }
      } catch (error) {
        console.warn("The server did not return a JSON save error.", error);
      }
    }
    setSaveStatus(saveStatus, message);
    if (response.status === 409) {
      await refreshDrawingFromServer();
    }
    return false;
  }

  let savedDrawing;
  try {
    savedDrawing = await response.json();
  } catch (error) {
    console.error("The save response is invalid.", error);
    setSaveStatus(saveStatus, window.drawingsI18n?.t("invalidServerResponse") || "Invalid server response.");
    return false;
  }

  if (!savedDrawing?.id) {
    console.error("The save response does not include the drawing ID.");
    setSaveStatus(saveStatus, window.drawingsI18n?.t("saveUnconfirmed") || "Could not confirm save.");
    return false;
  }

  finishSave(savedDrawing, isNew, saveStatus, submittedState);
  return true;
}

function requestSave(dto) {
  const csrfToken = document.querySelector('meta[name="_csrf"]')?.content;
  const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.content;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (csrfToken && csrfHeader) {
    headers[csrfHeader] = csrfToken;
  }

  return fetch(SAVE_API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(dto),
  });
}

function finishSave(savedDrawing, isNew, saveStatus, submittedState) {
  addVersionToHistory(savedDrawing);
  inputDrawingId.value = savedDrawing.id;
  inputExpectedVersion.value = savedDrawing.versionNumber || "";
  lastSavedState = submittedState;
  if (!inputName.value) {
    inputName.value = savedDrawing.name;
  }
  setSaveStatus(saveStatus, window.drawingsI18n?.t("saved") || "Saved!");

  if (isNew) {
    window.history.pushState({}, "", "/drawings/editor?id=" + savedDrawing.id);
  }
  startDrawingRealtime();
  if (pendingRemoteDrawing && pendingRemoteDrawing.versionNumber > savedDrawing.versionNumber
      && !hasUnsavedLocalChanges()) {
    applyRemoteDrawing(pendingRemoteDrawing);
  } else if (pendingRemoteDrawing && pendingRemoteDrawing.versionNumber <= savedDrawing.versionNumber) {
    pendingRemoteDrawing = null;
    const reloadButton = byId("btnReloadRemote");
    if (reloadButton) {
      reloadButton.hidden = true;
    }
  }
}

function setSaveStatus(statusElement, message) {
  if (statusElement) {
    statusElement.textContent = message;
  }
}

function addVersionToHistory(drawing) {
  if (!drawing?.id || !drawing?.versionNumber) {
    return;
  }

  const versionPanel = byId("versionPanel");
  const versionList = byId("versionList");
  if (!versionPanel || !versionList) {
    return;
  }

  markCurrentVersionLink(versionList);
  versionList.prepend(createVersionItem(drawing));
  versionPanel.open = true;
}

function markCurrentVersionLink(versionList) {
  versionList.querySelectorAll("a.current").forEach((link) => {
    link.classList.remove("current");
    link.removeAttribute("aria-current");
  });
}

function createVersionItem(drawing) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = `/drawings/editor?id=${encodeURIComponent(drawing.id)}`;
  link.className = "current";
  link.setAttribute("aria-current", "page");

  const number = document.createElement("span");
  number.className = "version-number";
  number.textContent = `v${drawing.versionNumber}`;

  const date = document.createElement("time");
  date.dateTime = drawing.updatedAt || "";
  date.textContent = formatVersionDate(drawing.updatedAt);

  link.append(number, date);
  item.appendChild(link);
  return item;
}

function formatVersionDate(updatedAt) {
  if (!updatedAt) {
    return window.drawingsI18n?.t("now") || "Now";
  }

  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) {
    return updatedAt;
  }
  const locale = window.drawingsI18n?.getLanguage() === "ca" ? "ca-ES" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

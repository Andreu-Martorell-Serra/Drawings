const TIPUS_FIGURA_IMPORTABLES = ["CIRCLE", "SQUARE", "TRIANGLE", "STAR", "FREEHAND", "POINTS"];

function escaparXml(text) {
  const caracters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
  return String(text).replace(/[&<>"']/g, (lletra) => caracters[lletra]);
}

function nomFitxerDibuix() {
  const nom = form?.inputName.value || "dibuix";
  return nom.trim().replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "dibuix";
}

function descarregarFitxer(nomFitxer, contingut, tipusMime) {
  const blob = new Blob([contingut], { type: tipusMime });
  const url = URL.createObjectURL(blob);

  const enllac = document.createElement("a");
  enllac.href = url;
  enllac.download = nomFitxer;
  document.body.appendChild(enllac);
  enllac.click();
  enllac.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportarJSON() {
  const dades = {
    name: form ? form.inputName.value : "",
    width: canvas.width,
    height: canvas.height,
    figures,
  };

  const jsonText = JSON.stringify(dades, null, 2);
  descarregarFitxer(`${nomFitxerDibuix()}.json`, jsonText, "application/json");
}

function calcularVertexsEstrella(cx, cy, radiExterior) {
  const punts = [];
  for (let i = 0; i < 14; i++) {
    const radi = i % 2 === 0 ? radiExterior : radiExterior * 0.4;
    const angle = (i * Math.PI) / 7 - Math.PI / 2;
    const x = (cx + Math.cos(angle) * radi).toFixed(2);
    const y = (cy + Math.sin(angle) * radi).toFixed(2);
    punts.push(`${x},${y}`);
  }
  return punts.join(" ");
}

function traçASvg(fig, color) {
  const punts = fig.points || [];
  if (punts.length === 0) return "";

  const llistaPunts = punts.map((p) => `${p.x},${p.y}`).join(" ");
  let svg = `<polyline points="${llistaPunts}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

  if (fig.type === "POINTS") {
    for (const p of punts) {
      svg += `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${color}"/>`;
    }
  }
  return svg;
}

function figuraAElementSvg(fig) {
  const color = escaparXml(fig.color || "#000000");
  const radi = (fig.size || 50) / 2;

  switch (fig.type) {
    case "CIRCLE":
      return `<circle cx="${fig.x}" cy="${fig.y}" r="${radi}" fill="${color}"/>`;

    case "SQUARE":
      return `<rect x="${fig.x - radi}" y="${fig.y - radi}" width="${radi * 2}" height="${radi * 2}" fill="${color}"/>`;

    case "TRIANGLE":
      return `<polygon points="${fig.x},${fig.y - radi} ${fig.x - radi},${fig.y + radi} ${fig.x + radi},${fig.y + radi}" fill="${color}"/>`;

    case "STAR":
      return `<polygon points="${calcularVertexsEstrella(fig.x, fig.y, radi)}" fill="${color}"/>`;

    case "FREEHAND":
    case "POINTS":
      return traçASvg(fig, color);

    default:
      return "";
  }
}

function exportarSVG() {
  const figuresSvg = figures.map(figuraAElementSvg).join("\n  ");
  const documentSvg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">`,
    `  <rect width="100%" height="100%" fill="#ffffff"/>`,
    `  ${figuresSvg}`,
    `</svg>`,
  ].join("\n");

  descarregarFitxer(`${nomFitxerDibuix()}.svg`, documentSvg, "image/svg+xml");
}

function normalitzarPunts(punts) {
  if (!Array.isArray(punts)) return [];
  return punts.map((p) => ({
    x: Math.round(Number(p?.x) || 0),
    y: Math.round(Number(p?.y) || 0),
  }));
}

function normalitzarFiguraImportada(figura, index) {
  if (!figura || typeof figura !== "object") return null;

  const tipus = String(figura.type || "").toUpperCase();
  if (!TIPUS_FIGURA_IMPORTABLES.includes(tipus)) return null;

  const esColorValid = typeof figura.color === "string" && /^#[0-9a-f]{3,8}$/i.test(figura.color);

  const neta = {
    name: String(figura.name || `Figura ${index + 1}`),
    type: tipus,
    color: esColorValid ? figura.color : "#000000",
    x: Math.round(Number(figura.x) || 0),
    y: Math.round(Number(figura.y) || 0),
    size: Math.max(1, Math.round(Number(figura.size) || 50)),
  };

  if (esFiguraDeTraç(neta)) {
    neta.points = normalitzarPunts(figura.points);
  }

  return neta;
}

function aplicarPropietatsDibuixImportat(dades) {
  if (Array.isArray(dades) || !dades) return;

  aplicarDimensioImportada("width", dades.width, inputCanvasWidth);
  aplicarDimensioImportada("height", dades.height, inputCanvasHeight);

  if (typeof dades.name === "string" && form?.inputName) {
    form.inputName.value = dades.name;
  }
}

function aplicarDimensioImportada(propietat, valor, input) {
  valor = Number(valor);
  if (!Number.isInteger(valor) || valor <= 0) return;

  canvas[propietat] = valor;
  if (input) input.value = valor;
}

function aplicarDadesImportades(dades) {
  const llista = Array.isArray(dades) ? dades : dades?.figures;
  if (!Array.isArray(llista)) {
    throw new Error("El JSON no conté cap llista de figures.");
  }

  guardarPasUndo();

  figures = llista.map(normalitzarFiguraImportada).filter(Boolean);
  selectedFigures = [];
  currentPointsFigure = null;
  currentFreehandFigure = null;
  isDrawing = false;
  isDragging = false;

  aplicarPropietatsDibuixImportat(dades);

  resizeCanvasDisplay();
  applyViewTransform();
  redraw();
  renderFigureList();
  saveDrawing();

  const saveStatus = document.getElementById("saveStatus");
  if (saveStatus) saveStatus.textContent = "Importat!";
}

function importarJSON(file) {
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const dades = JSON.parse(String(reader.result));
      aplicarDadesImportades(dades);
    } catch (error) {
      alert("No s'ha pogut importar el JSON: " + error.message);
    }
  };

  reader.onerror = () => alert("No s'ha pogut llegir el fitxer.");
  reader.readAsText(file);
}
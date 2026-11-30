import { DEFAULT_LAYOUT, cloneLayout, mountAirportScene } from "./airport-scene.js";

const $ = selector => document.querySelector(selector);
const stage = $("#stage");
const stageWrap = $("#stage-wrap");
const state = {
  layout: cloneLayout(DEFAULT_LAYOUT),
  selectedId: null,
  preview: false,
  grid: true,
  snap: true,
  zoom: 100,
  undo: [],
  redo: [],
  drag: null
};

const icons = { tower: "▥", apron: "▰", aircraft: "✈", runway: "▬" };
const typeNames = { tower: "Irányítótorony", apron: "Apron", aircraft: "Airbus A320", runway: "Futópálya" };

function selectedObject() {
  return state.layout.objects.find(item => item.id === state.selectedId) || null;
}
function saveDraft() {
  try { localStorage.setItem("flightpane-airport-draft", JSON.stringify(state.layout)); } catch {}
}
function checkpoint() {
  state.undo.push(JSON.stringify(state.layout));
  if (state.undo.length > 60) state.undo.shift();
  state.redo.length = 0;
  updateHistoryButtons();
}
function updateHistoryButtons() {
  $("#undo").disabled = state.undo.length === 0;
  $("#redo").disabled = state.redo.length === 0;
}
function setStatus(message) { $("#status").textContent = message; }

function render() {
  mountAirportScene(stage, state.layout, {
    assetPath: "./Airbus A320 kék festéssel, átlátszó háttéren.png",
    editable: !state.preview,
    selectedId: state.selectedId
  });
  const svg = stage.querySelector("svg");
  if (svg) {
    svg.addEventListener("pointerdown", onPointerDown);
    svg.style.backgroundImage = state.grid && !state.preview
      ? "radial-gradient(#ffffff24 .7px, transparent .7px)"
      : "none";
    svg.style.backgroundSize = "10px 10px";
  }
  renderLayers();
  renderInspector();
  document.body.classList.toggle("preview-mode", state.preview);
  $("#preview").textContent = state.preview ? "Szerkesztés" : "Előnézet";
  $("#selection-label").textContent = selectedObject()?.name || "Nincs kijelölés";
  saveDraft();
}

function renderLayers() {
  const root = $("#layers");
  root.replaceChildren();
  [...state.layout.objects].reverse().forEach(object => {
    const button = document.createElement("button");
    button.className = "layer" + (object.id === state.selectedId ? " active" : "");
    button.innerHTML = `<span class="layer-type">${icons[object.type] || "◻"}</span><span></span><span class="layer-eye">${object.visible === false ? "◌" : "◉"}</span>`;
    button.children[1].textContent = object.name || typeNames[object.type] || object.type;
    button.addEventListener("click", () => { state.selectedId = object.id; render(); });
    root.append(button);
  });
}

function renderInspector() {
  const object = selectedObject();
  $("#empty-inspector").hidden = Boolean(object);
  $("#inspector").hidden = !object;
  if (!object) return;
  $("#prop-name").value = object.name || "";
  for (const prop of ["x", "y", "width", "height", "rotation"]) {
    $("#prop-" + prop).value = Math.round(Number(object[prop] || 0) * 10) / 10;
  }
  $("#rotation-value").textContent = `${object.rotation || 0}°`;
  $("#prop-visible").checked = object.visible !== false;
}

function pointFromEvent(event) {
  const rect = stageWrap.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * state.layout.width,
    y: (event.clientY - rect.top) / (rect.width / state.layout.width) / 10
  };
}

function onPointerDown(event) {
  if (state.preview || event.button !== 0) return;
  const group = event.target.closest("[data-object-id]");
  if (!group) { state.selectedId = null; render(); return; }
  const id = group.dataset.objectId;
  state.selectedId = id;
  const object = selectedObject();
  if (!object) return;
  checkpoint();
  const point = pointFromEvent(event);
  state.drag = {
    id,
    mode: event.target.closest("[data-resize-handle]") ? "resize" : "move",
    start: point,
    x: object.x, y: object.y, width: object.width, height: object.height
  };
  render();
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp, { once: true });
}

function snap(value) { return state.snap ? Math.round(value / 5) * 5 : Math.round(value); }
function onPointerMove(event) {
  if (!state.drag) return;
  const point = pointFromEvent(event);
  const object = state.layout.objects.find(item => item.id === state.drag.id);
  if (!object) return;
  const dx = point.x - state.drag.start.x;
  const dy = point.y - state.drag.start.y;
  if (state.drag.mode === "resize") {
    object.width = Math.max(8, snap(state.drag.width + dx));
    object.height = Math.max(6, snap(state.drag.height + dy));
  } else {
    object.x = snap(state.drag.x + dx);
    object.y = snap(state.drag.y + dy);
  }
  render();
}
function onPointerUp() {
  state.drag = null;
  window.removeEventListener("pointermove", onPointerMove);
  saveDraft();
  setStatus("Módosítás mentve a böngésző piszkozatába.");
}

function addObject(type) {
  checkpoint();
  const count = state.layout.objects.filter(item => item.type === type).length + 1;
  const defaults = {
    tower: { x: 25, y: 15, width: 58, height: 82 },
    apron: { x: 95, y: 91, width: 250, height: 13 },
    aircraft: { x: 145, y: 42, width: 160, height: 59 },
    runway: { x: 360, y: 91, width: 820, height: 13 }
  }[type];
  const object = {
    id: `${type}-${Date.now()}-${count}`, type,
    name: typeNames[type], ...defaults, rotation: 0, visible: true
  };
  state.layout.objects.push(object);
  state.selectedId = object.id;
  state.preview = false;
  render();
  setStatus(`${object.name} hozzáadva.`);
}

function applyProperty(prop, value) {
  const object = selectedObject();
  if (!object) return;
  checkpoint();
  if (prop === "name") object.name = value;
  else if (prop === "visible") object.visible = Boolean(value);
  else object[prop] = Number(value);
  render();
}
function moveLayer(direction) {
  const index = state.layout.objects.findIndex(item => item.id === state.selectedId);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= state.layout.objects.length) return;
  checkpoint();
  const [item] = state.layout.objects.splice(index, 1);
  state.layout.objects.splice(next, 0, item);
  render();
}
function deleteSelected() {
  if (!selectedObject()) return;
  checkpoint();
  state.layout.objects = state.layout.objects.filter(item => item.id !== state.selectedId);
  state.selectedId = null;
  render();
  setStatus("Objektum törölve.");
}
function undo() {
  if (!state.undo.length) return;
  state.redo.push(JSON.stringify(state.layout));
  state.layout = JSON.parse(state.undo.pop());
  state.selectedId = null;
  render(); updateHistoryButtons(); setStatus("Visszavonva.");
}
function redo() {
  if (!state.redo.length) return;
  state.undo.push(JSON.stringify(state.layout));
  state.layout = JSON.parse(state.redo.pop());
  state.selectedId = null;
  render(); updateHistoryButtons(); setStatus("Újra alkalmazva.");
}
function exportLayout() {
  const data = JSON.stringify(state.layout, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url; link.download = "airport-layout.json"; link.click();
  URL.revokeObjectURL(url);
  setStatus("airport-layout.json exportálva. Ezt a fájlt kell majd a Flightpane buildjébe tenni.");
}
function importLayout(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const incoming = JSON.parse(String(reader.result));
      if (!Array.isArray(incoming.objects) || !incoming.width || !incoming.height) throw new Error("Hibás elrendezés");
      checkpoint();
      state.layout = cloneLayout(incoming);
      state.selectedId = null;
      render();
      setStatus("Elrendezés betöltve.");
    } catch { setStatus("Nem sikerült betölteni: érvénytelen JSON fájl."); }
  };
  reader.readAsText(file);
}

document.querySelectorAll("[data-add]").forEach(button => button.addEventListener("click", () => addObject(button.dataset.add)));
$("#undo").addEventListener("click", undo);
$("#redo").addEventListener("click", redo);
$("#preview").addEventListener("click", () => { state.preview = !state.preview; render(); });
$("#export").addEventListener("click", exportLayout);
$("#import").addEventListener("click", () => $("#file-input").click());
$("#file-input").addEventListener("change", event => { if (event.target.files?.[0]) importLayout(event.target.files[0]); event.target.value = ""; });
$("#grid").addEventListener("change", event => { state.grid = event.target.checked; render(); });
$("#snap").addEventListener("change", event => { state.snap = event.target.checked; });
$("#send-back").addEventListener("click", () => moveLayer(-1));
$("#bring-front").addEventListener("click", () => moveLayer(1));
$("#delete-object").addEventListener("click", deleteSelected);
$("#prop-name").addEventListener("change", event => applyProperty("name", event.target.value));
for (const prop of ["x", "y", "width", "height", "rotation"]) {
  $("#prop-" + prop).addEventListener("change", event => applyProperty(prop, event.target.value));
}
$("#prop-visible").addEventListener("change", event => applyProperty("visible", event.target.checked));
$("#zoom-in").addEventListener("click", () => { state.zoom = Math.min(150, state.zoom + 10); updateZoom(); });
$("#zoom-out").addEventListener("click", () => { state.zoom = Math.max(60, state.zoom - 10); updateZoom(); });
function updateZoom() {
  $("#zoom-value").textContent = `${state.zoom}%`;
  stageWrap.style.width = `${state.zoom}%`;
}
window.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
  if (event.key === "Delete") deleteSelected();
  if (event.key === "Escape" && state.preview) { state.preview = false; render(); }
});

try {
  const draft = localStorage.getItem("flightpane-airport-draft");
  if (draft) state.layout = cloneLayout(JSON.parse(draft));
} catch {}
state.selectedId = state.layout.objects.at(-1)?.id || null;
updateZoom();
render();
updateHistoryButtons();

export const DEFAULT_LAYOUT = {
  version: 1,
  width: 1200,
  height: 120,
  objects: [
    { id: "tower-1", type: "tower", name: "Irányítótorony", x: 18, y: 17, width: 58, height: 82, rotation: 0, visible: true },
    { id: "apron-1", type: "apron", name: "Apron", x: 86, y: 91, width: 265, height: 13, rotation: 0, visible: true },
    { id: "aircraft-1", type: "aircraft", name: "Airbus A320", x: 145, y: 42, width: 160, height: 59, rotation: 0, visible: true },
    { id: "runway-1", type: "runway", name: "Futópálya", x: 360, y: 91, width: 820, height: 13, rotation: 0, visible: true }
  ]
};

export function cloneLayout(layout) {
  return JSON.parse(JSON.stringify(layout || DEFAULT_LAYOUT));
}

const NS = "http://www.w3.org/2000/svg";
const n = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}[ch]));

function objectMarkup(object, selected, assetPath) {
  const x = n(object.x), y = n(object.y), w = Math.max(1, n(object.width)), h = Math.max(1, n(object.height));
  const rotation = n(object.rotation);
  const transform = `translate(${x} ${y}) rotate(${rotation} ${w / 2} ${h / 2})`;
  let body = "";

  if (object.type === "tower") {
    body = `
      <g transform="scale(${w / 100} ${h / 120})">
        <path d="M25 118 L34 45 H66 L75 118 Z" fill="#778286" stroke="#c1c9c9" stroke-width="1.2"/>
        <path d="M31 118 H69" stroke="#d7dddd" stroke-width="2"/>
        <rect x="19" y="28" width="62" height="22" rx="3" fill="#647b83" stroke="#d1dada" stroke-width="2"/>
        <rect x="24" y="32" width="52" height="13" fill="#91b4bd"/>
        <path d="M41 32 V45 M59 32 V45" stroke="#465b62" stroke-width="2"/>
        <path d="M15 28 H85 L78 22 H22 Z" fill="#c0c8c8" stroke="#e1e6e5" stroke-width="1"/>
        <path d="M50 22 V7 M44 11 H56" stroke="#dbe0de" stroke-width="2"/>
        <rect x="44" y="62" width="12" height="56" fill="#606b6e" opacity=".45"/>
      </g>`;
  } else if (object.type === "apron") {
    body = `
      <rect x="0" y="2" width="${w}" height="${Math.max(4, h - 2)}" rx="1" fill="#535e61"/>
      <path d="M2 ${h - 3} H${w - 2}" stroke="#aab4b3" stroke-width="1"/>
      <path d="M8 ${h / 2} H${w - 8}" stroke="#e9c85d" stroke-width="1.3" stroke-dasharray="9 6" fill="none"/>
      <path d="M${Math.max(18, w * .42)} 2 V-5 H${Math.max(45, w * .72)} V2" stroke="#e9c85d" stroke-width="1.2" fill="none"/>
      <circle cx="7" cy="1" r="1.5" fill="#f3d982"/><circle cx="${w - 7}" cy="1" r="1.5" fill="#f3d982"/>`;
  } else if (object.type === "aircraft") {
    body = `
      <image href="${esc(assetPath)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>
      <path d="M${w * .2} ${h * .84} v${Math.max(3, h * .12)} M${w * .78} ${h * .84} v${Math.max(3, h * .12)}" stroke="#242b2f" stroke-width="1.6"/>
      <circle cx="${w * .2}" cy="${h * .98}" r="1.8" fill="#111820"/>
      <circle cx="${w * .78}" cy="${h * .98}" r="1.8" fill="#111820"/>`;
  } else if (object.type === "runway") {
    const mid = h / 2;
    const edge = Math.max(1, h * .08);
    const dash = Math.max(5, Math.min(15, w / 55));
    body = `
      <rect x="0" y="0" width="${w}" height="${h}" rx="1" fill="#414b4f"/>
      <path d="M0 0 H${w} M0 ${h} H${w}" stroke="#bdc5c3" stroke-width=".8" fill="none"/>
      <path d="M${w * .04} ${mid} H${w * .96}" stroke="#f4f2e9" stroke-width="1" stroke-dasharray="${dash} ${dash * .8}" fill="none"/>
      <g fill="#f4f2e9">
        <rect x="5" y="${edge}" width="${Math.max(9, w * .025)}" height="${edge}"/>
        <rect x="5" y="${h - edge * 2}" width="${Math.max(9, w * .025)}" height="${edge}"/>
        <rect x="${w - Math.max(9, w * .025) - 5}" y="${edge}" width="${Math.max(9, w * .025)}" height="${edge}"/>
        <rect x="${w - Math.max(9, w * .025) - 5}" y="${h - edge * 2}" width="${Math.max(9, w * .025)}" height="${edge}"/>
        <rect x="${w * .12}" y="${edge}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .12}" y="${h - edge * 2}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .16}" y="${edge}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .16}" y="${h - edge * 2}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .82}" y="${edge}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .82}" y="${h - edge * 2}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .86}" y="${edge}" width="${w * .018}" height="${edge}"/>
        <rect x="${w * .86}" y="${h - edge * 2}" width="${w * .018}" height="${edge}"/>
      </g>
      <g fill="#f0d477">
        <circle cx="2" cy="${mid}" r="1.2"/><circle cx="${w - 2}" cy="${mid}" r="1.2"/>
        <circle cx="${w * .25}" cy="1" r="1"/><circle cx="${w * .5}" cy="1" r="1"/><circle cx="${w * .75}" cy="1" r="1"/>
        <circle cx="${w * .25}" cy="${h - 1}" r="1"/><circle cx="${w * .5}" cy="${h - 1}" r="1"/><circle cx="${w * .75}" cy="${h - 1}" r="1"/>
      </g>`;
  } else {
    body = `<rect width="${w}" height="${h}" fill="#888"/>`;
  }

  const selection = selected ? `
    <rect class="selection-outline" x="-2" y="-2" width="${w + 4}" height="${h + 4}" fill="none" stroke="#55c8ff" stroke-width="1.5" stroke-dasharray="4 3"/>
    <rect class="resize-handle" data-resize-handle="true" x="${w - 5}" y="${h - 5}" width="10" height="10" rx="1" fill="#55c8ff" stroke="#ffffff" stroke-width="1"/>
  ` : "";

  return `
    <g class="airport-object" data-object-id="${esc(object.id)}" data-object-type="${esc(object.type)}" transform="${transform}" opacity="${object.visible === false ? 0.22 : 1}">
      ${body}
      ${selection}
    </g>`;
}

export function mountAirportScene(container, layout = DEFAULT_LAYOUT, options = {}) {
  if (!container) return null;
  const data = cloneLayout(layout);
  const assetPath = options.assetPath || "./Airbus A320 kék festéssel, átlátszó háttéren.png";
  const editable = Boolean(options.editable);
  const selectedId = options.selectedId || null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "airport-scene-svg");
  svg.setAttribute("viewBox", `0 0 ${n(data.width) || 1200} ${n(data.height) || 120}`);
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Flightpane mini repülőtér oldalnézeti előnézete");
  svg.innerHTML = `
    <defs>
      <linearGradient id="airport-ground" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#293743" stop-opacity=".04"/>
        <stop offset="1" stop-color="#17232d" stop-opacity=".18"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="${n(data.width) || 1200}" height="${n(data.height) || 120}" fill="url(#airport-ground)"/>
    ${(data.objects || []).filter(o => o.visible !== false || editable).map(o => objectMarkup(o, editable && o.id === selectedId, assetPath)).join("")}
  `;
  container.replaceChildren(svg);
  return svg;
}

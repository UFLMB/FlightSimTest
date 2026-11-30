const canvas = document.querySelector("#flight-scene");
const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });

let displayData = null;
let paused = false;
let lastFrame = performance.now();
let elapsed = 0;
let aircraft = [];
let spawnClock = 0.8;
let flightNumber = 0;
let dpr = 1;
let inputCaptured = false;
let selectedPlane = null;
let menu = null;
const pointer = { x: -1000, y: -1000 };
const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const liveries = [
  { body: "#f5f7fa", accent: "#2675bd", tail: "#174b7d", windows: "#23455f" },
  { body: "#f7f4ed", accent: "#d94c43", tail: "#b52f35", windows: "#253f56" },
  { body: "#edf2f4", accent: "#258c78", tail: "#176b5b", windows: "#213e50" },
  { body: "#f3f0e9", accent: "#e5a13a", tail: "#bd7021", windows: "#263f55" },
  { body: "#e9eef5", accent: "#5967a8", tail: "#39457f", windows: "#203b55" }
];

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

function taskbarTarget() {
  const t = displayData?.taskbar;
  const bounds = displayData?.bounds || { x: 0, y: 0 };
  if (!t) return { x: innerWidth * 0.5, y: innerHeight - 22, edge: "bottom", width: innerWidth };
  return {
    x: t.x - bounds.x + t.width * 0.5,
    y: t.y - bounds.y + t.height * 0.5,
    edge: t.edge || "bottom",
    width: t.width,
    height: t.height
  };
}

function setInputMode(capture) {
  const next = Boolean(capture);
  if (next === inputCaptured) return;
  inputCaptured = next;
  window.flightpane?.setInputMode(!next);
}

function planeType() {
  const roll = Math.random();
  if (roll < 0.46) return "airliner";
  if (roll < 0.70) return "prop";
  if (roll < 0.91) return "cargo";
  return "business";
}

function spawnAircraft() {
  const direction = Math.random() > 0.5 ? 1 : -1;
  const type = planeType();
  const target = taskbarTarget();
  const canLand = target.edge === "bottom" && direction === 1 && type !== "prop";
  const willLand = canLand && flightNumber % 4 === 2;
  const size = type === "prop" ? 0.78 : type === "business" ? 0.76 : 0.86;
  const y = innerHeight * (0.22 + Math.random() * 0.52);
  aircraft.push({
    id: ++flightNumber,
    type,
    livery: liveries[Math.floor(Math.random() * liveries.length)],
    x: direction > 0 ? -115 : innerWidth + 115,
    y,
    direction,
    size,
    speed: (type === "prop" ? 43 : type === "business" ? 76 : 58) + Math.random() * 19,
    phase: "cruise",
    age: 0,
    cruiseY: y,
    wave: 5 + Math.random() * 13,
    waveSpeed: 0.35 + Math.random() * 0.35,
    phaseOffset: Math.random() * Math.PI * 2,
    bank: 0,
    willLand,
    follow: false,
    hidden: false,
    taxiDirection: 1
  });
}

function removeAircraft(plane) {
  aircraft = aircraft.filter(item => item !== plane);
  if (selectedPlane === plane) selectedPlane = null;
  if (menu?.plane === plane) menu = null;
}

function drawPlane(plane) {
  const s = plane.size;
  const l = plane.livery;
  const landed = plane.phase === "landed";
  ctx.save();
  ctx.translate(plane.x, plane.y);
  ctx.rotate(plane.bank || 0);
  ctx.scale(plane.direction * s, s);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Soft shadow keeps the small side-view silhouette readable without a large glow.
  ctx.shadowColor = "rgba(10, 25, 38, .20)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;

  // Fuselage and nose.
  ctx.fillStyle = l.body;
  ctx.beginPath();
  ctx.moveTo(-48, -1);
  ctx.quadraticCurveTo(-40, -7, -23, -7);
  ctx.lineTo(31, -7);
  ctx.quadraticCurveTo(43, -7, 51, 0);
  ctx.quadraticCurveTo(43, 6, 30, 6);
  ctx.lineTo(-34, 5);
  ctx.quadraticCurveTo(-45, 5, -48, -1);
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Lower fuselage accent.
  ctx.fillStyle = l.accent;
  ctx.beginPath();
  ctx.moveTo(-39, 3.2);
  ctx.lineTo(39, 3.2);
  ctx.quadraticCurveTo(31, 5.2, 20, 5.2);
  ctx.lineTo(-34, 4.5);
  ctx.closePath();
  ctx.fill();

  // Main wing, seen edge-on in the side view.
  ctx.fillStyle = "#b9c7d1";
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(10, -2);
  ctx.lineTo(1, 12);
  ctx.lineTo(-7, 11);
  ctx.closePath();
  ctx.fill();

  // Tailplane and vertical fin.
  ctx.fillStyle = l.body;
  ctx.beginPath();
  ctx.moveTo(-38, -3);
  ctx.lineTo(-53, -15);
  ctx.lineTo(-45, -15);
  ctx.lineTo(-27, -5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-42, -4);
  ctx.lineTo(-48, -17);
  ctx.lineTo(-39, -15);
  ctx.lineTo(-32, -4);
  ctx.closePath();
  ctx.fill();

  // Tail color.
  ctx.fillStyle = l.tail;
  ctx.beginPath();
  ctx.moveTo(-49, -15);
  ctx.lineTo(-42, -15);
  ctx.lineTo(-36, -7);
  ctx.lineTo(-43, -7);
  ctx.closePath();
  ctx.fill();

  if (plane.type === "prop") {
    ctx.fillStyle = "#71818d";
    ctx.beginPath();
    ctx.ellipse(49, 0, 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,85,98,.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(49, -11);
    ctx.lineTo(49, 11);
    ctx.stroke();
  } else {
    // Engines under the wing.
    ctx.fillStyle = "#596b78";
    ctx.beginPath();
    ctx.ellipse(-3, 8, plane.type === "business" ? 4 : 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (plane.type === "airliner" || plane.type === "cargo") {
      ctx.beginPath();
      ctx.ellipse(15, 8, 5, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cockpit and cabin windows.
  ctx.fillStyle = l.windows;
  ctx.beginPath();
  ctx.moveTo(36, -4.7);
  ctx.lineTo(44, -3.2);
  ctx.lineTo(47, -0.5);
  ctx.lineTo(36, -0.5);
  ctx.closePath();
  ctx.fill();
  if (plane.type !== "prop" && plane.type !== "business") {
    for (let i = 0; i < (plane.type === "cargo" ? 4 : 7); i++) {
      ctx.beginPath();
      ctx.arc(25 - i * 7.1, -3.1, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Landing gear is visible only during approach and taxi.
  if (landed || plane.phase === "approach") {
    ctx.strokeStyle = "#3d4c57";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(17, 5);
    ctx.lineTo(17, 10);
    ctx.moveTo(-19, 5);
    ctx.lineTo(-19, 10);
    ctx.stroke();
    ctx.fillStyle = "#26333c";
    ctx.beginPath();
    ctx.arc(17, 10, 2, 0, Math.PI * 2);
    ctx.arc(-19, 10, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny navigation light.
  ctx.fillStyle = "#e34f4f";
  ctx.beginPath();
  ctx.arc(-2, -6.5, 1.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (plane === selectedPlane && !menu) {
    ctx.save();
    ctx.strokeStyle = "rgba(105, 198, 255, .72)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.ellipse(plane.x, plane.y, 56 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function updatePlane(plane, dt) {
  plane.age += dt;
  if (plane.follow && plane.phase === "cruise") {
    const dx = pointer.x - plane.x;
    const dy = pointer.y - plane.y;
    plane.x += dx * Math.min(1, dt * 2.2);
    plane.y += dy * Math.min(1, dt * 2.2);
    plane.bank = Math.max(-0.13, Math.min(0.13, -dy * 0.0007));
    return;
  }

  if (plane.phase === "cruise") {
    plane.x += plane.direction * plane.speed * dt;
    const naturalY = plane.cruiseY + Math.sin(plane.age * plane.waveSpeed + plane.phaseOffset) * plane.wave;
    plane.y += (naturalY - plane.y) * Math.min(1, dt * 1.4);
    plane.bank = Math.sin(plane.age * 0.52 + plane.phaseOffset) * 0.025;

    const progress = plane.direction > 0
      ? plane.x / (innerWidth + 120)
      : (innerWidth - plane.x) / (innerWidth + 120);
    if (plane.willLand && progress > 0.61) {
      plane.phase = "approach";
      plane.approachX = plane.x;
      plane.approachY = plane.y;
      plane.phaseTime = 0;
    } else if (plane.x > innerWidth + 140 || plane.x < -140) {
      removeAircraft(plane);
    }
  } else if (plane.phase === "approach") {
    plane.phaseTime += dt;
    const q = Math.min(1, plane.phaseTime / 4.8);
    const eased = q * q * (3 - 2 * q);
    const target = taskbarTarget();
    const landingX = Math.max(90, Math.min(innerWidth - 90, target.x));
    plane.x = plane.approachX + (landingX - plane.approachX) * eased;
    plane.y = plane.approachY + (target.y - 16 - plane.approachY) * eased;
    plane.bank = -0.07 * (1 - eased);
    if (q >= 1) {
      plane.phase = "landed";
      plane.phaseTime = 0;
      plane.taxiStartX = plane.x;
      plane.taxiDirection = plane.x < innerWidth * 0.5 ? 1 : -1;
      plane.bank = 0;
    }
  } else if (plane.phase === "landed") {
    plane.phaseTime += dt;
    const target = taskbarTarget();
    const q = Math.min(1, plane.phaseTime / 4.5);
    plane.x = plane.taxiStartX + plane.taxiDirection * Math.min(110, innerWidth * 0.12) * q;
    plane.y = target.y - 16;
    if (q >= 1) {
      plane.phase = "takeoff";
      plane.phaseTime = 0;
      plane.takeoffX = plane.x;
      plane.takeoffY = plane.y;
      plane.direction = plane.taxiDirection;
    }
  } else if (plane.phase === "takeoff") {
    plane.phaseTime += dt;
    const q = Math.min(1, plane.phaseTime / 2.7);
    const eased = q * q * (3 - 2 * q);
    plane.x = plane.takeoffX + plane.direction * 190 * eased;
    plane.y = plane.takeoffY - 112 * eased;
    plane.bank = -plane.direction * 0.1 * eased;
    if (q >= 1) plane.phase = "cruise";
  }
}

function maxAircraft() {
  return Math.min(6, Math.max(2, Math.floor(innerWidth / 520)));
}

function hitTest(x, y) {
  for (let i = aircraft.length - 1; i >= 0; i--) {
    const p = aircraft[i];
    if (p.hidden) continue;
    const dx = (x - p.x) / (58 * p.size);
    const dy = (y - p.y) / (20 * p.size);
    if (dx * dx + dy * dy <= 1) return p;
  }
  return null;
}

function openMenu(plane, x, y) {
  selectedPlane = plane;
  const width = 174;
  const height = 104;
  menu = {
    plane,
    x: Math.max(8, Math.min(innerWidth - width - 8, x + 12)),
    y: Math.max(8, Math.min(innerHeight - height - 8, y + 12)),
    width,
    height,
    rows: [
      { id: "follow", label: plane.follow ? "Követés leállítása" : "Követés" },
      { id: "land", label: "Leszállás a tálcára" },
      { id: "continue", label: "Repülés folytatása" }
    ]
  };
  setInputMode(true);
}

function drawMenu() {
  if (!menu) return;
  const { x, y, width, rows } = menu;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.25)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "rgba(20, 34, 47, .96)";
  ctx.beginPath();
  ctx.roundRect(x, y, width, 104, 9);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(220,240,255,.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = "600 11px Segoe UI, sans-serif";
  ctx.fillStyle = "rgba(225,240,250,.62)";
  ctx.fillText("FLIGHTPANE", x + 12, y + 15);
  menu.hitboxes = [];
  rows.forEach((row, index) => {
    const rowY = y + 22 + index * 26;
    const hot = pointer.x >= x + 5 && pointer.x <= x + width - 5 && pointer.y >= rowY && pointer.y <= rowY + 25;
    if (hot) {
      ctx.fillStyle = "rgba(92,174,225,.22)";
      ctx.beginPath();
      ctx.roundRect(x + 5, rowY, width - 10, 24, 5);
      ctx.fill();
    }
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.fillStyle = "#f1f7fb";
    ctx.fillText(row.label, x + 12, rowY + 16);
    menu.hitboxes.push({ ...row, x: x + 5, y: rowY, width: width - 10, height: 24 });
  });
  ctx.restore();
}

function handleMenuClick(x, y) {
  if (!menu) return false;
  const hit = menu.hitboxes?.find(item =>
    x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height
  );
  if (hit && menu.plane) {
    const plane = menu.plane;
    if (hit.id === "follow") {
      plane.follow = !plane.follow;
      selectedPlane = plane.follow ? plane : null;
    } else if (hit.id === "land") {
      plane.follow = false;
      plane.willLand = true;
      if (plane.phase === "landed" || plane.phase === "takeoff") {
        plane.phase = "cruise";
      }
    } else if (hit.id === "continue") {
      plane.follow = false;
      plane.willLand = false;
      selectedPlane = null;
    }
  }
  menu = null;
  setInputMode(false);
  return true;
}

canvas.addEventListener("mousemove", event => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = event.clientX - rect.left;
  pointer.y = event.clientY - rect.top;
  if (menu) {
    setInputMode(true);
    return;
  }
  const hovered = hitTest(pointer.x, pointer.y);
  if (hovered) {
    setInputMode(true);
  } else {
    setInputMode(false);
  }
});

canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (menu) {
    if (!handleMenuClick(x, y)) {
      menu = null;
      setInputMode(false);
    }
    return;
  }
  const plane = hitTest(x, y);
  if (plane) openMenu(plane, x, y);
  else {
    selectedPlane = null;
    setInputMode(false);
  }
});

canvas.addEventListener("contextmenu", event => {
  event.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const plane = hitTest(x, y);
  if (plane) openMenu(plane, x, y);
});

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  if (paused) return;
  elapsed += dt;
  ctx.clearRect(0, 0, innerWidth, innerHeight);

  const target = maxAircraft();
  if (aircraft.length < target) {
    spawnClock -= dt;
    if (spawnClock <= 0) {
      spawnAircraft();
      spawnClock = 5.5 + Math.random() * 6.5;
    }
  }

  for (const plane of [...aircraft]) {
    updatePlane(plane, dt);
    if (aircraft.includes(plane)) drawPlane(plane);
  }
  if (selectedPlane?.follow) {
    const dx = (pointer.x - selectedPlane.x) / (58 * selectedPlane.size);
    const dy = (pointer.y - selectedPlane.y) / (20 * selectedPlane.size);
    setInputMode(dx * dx + dy * dy <= 1.7);
  }
  drawMenu();
}

window.flightpane?.onDisplay(data => {
  displayData = data;
  paused = Boolean(data.paused);
  if (data.bounds) resize();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu) {
    menu = null;
    setInputMode(false);
  }
  if (event.key === "F2") document.body.classList.toggle("show-status");
});
requestAnimationFrame(animate);

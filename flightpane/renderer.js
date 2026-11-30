const plane = document.querySelector("#aircraft");

const FLIGHT_SPEED = 82;
const PLANE_WIDTH = 112;
const PLANE_HEIGHT = 38;
const LANDING_DURATION = 6;

let displayData = null;
let paused = false;
let lastFrame = performance.now();
let phase = "cruise";
let phaseTime = 0;
let direction = 1;
let x = Math.max(100, window.innerWidth * 0.18);
let y = Math.max(90, window.innerHeight * 0.34);
let cruiseBaseY = y;
let flightTime = 0;
let start = { x, y };
let landing = { x, y };
let currentTilt = 0;
let landingRotation = 0;

function taskbarRect() {
  const b = displayData?.bounds || { x: 0, y: 0 };
  const t = displayData?.taskbar;
  if (!t || !t.width || !t.height) {
    return { x: 0, y: window.innerHeight - 48, width: window.innerWidth, height: 48, edge: "bottom" };
  }
  return {
    x: t.x - b.x,
    y: t.y - b.y,
    width: t.width,
    height: t.height,
    edge: t.edge || "bottom"
  };
}

function landingPoint() {
  const t = taskbarRect();
  return {
    x: t.x + t.width * 0.5,
    y: t.y + t.height * 0.5,
    rotation: t.edge === "left" || t.edge === "right" ? 90 : 0,
    edge: t.edge
  };
}

function render() {
  const facing = direction < 0 ? -1 : 1;
  plane.style.transform =
    "translate3d(" + x + "px, " + y + "px, 0) translate(-50%, -50%) scaleX(" + facing + ") rotate(" + currentTilt + "deg)";
  plane.dataset.phase = phase;
}

function beginLanding() {
  if (phase !== "cruise") return;
  phase = "approach";
  phaseTime = 0;
  start = { x, y };
  landing = landingPoint();
  landingRotation = landing.rotation;
  direction = landing.x >= x ? 1 : -1;
}

function handleCommand(command) {
  if (command === "land") beginLanding();
}
window.flightpane?.onCommand(handleCommand);

function smoothstep(t) { return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }

function approachControls() {
  if (landing.edge === "top") {
    return [
      { x: start.x + direction * 150, y: start.y + 85 },
      { x: landing.x - direction * 100, y: landing.y + 45 }
    ];
  }
  if (landing.edge === "left") {
    return [
      { x: start.x - 85, y: start.y + direction * 120 },
      { x: landing.x + 55, y: landing.y - direction * 70 }
    ];
  }
  if (landing.edge === "right") {
    return [
      { x: start.x + 85, y: start.y + direction * 120 },
      { x: landing.x - 55, y: landing.y - direction * 70 }
    ];
  }
  return [
    { x: start.x + direction * 150, y: start.y - 85 },
    { x: landing.x - direction * 100, y: landing.y - 45 }
  ];
}

function update(dt) {
  if (phase === "cruise") {
    flightTime += dt;
    x += direction * FLIGHT_SPEED * dt;
    const targetY = cruiseBaseY + Math.sin(flightTime * 0.72) * 12 + Math.sin(flightTime * 0.23) * 6;
    y += (targetY - y) * Math.min(1, dt * 1.8);
    currentTilt = Math.sin(flightTime * 0.72) * 1.5;
    if (x > window.innerWidth + PLANE_WIDTH) {
      direction = -1;
      x = window.innerWidth + PLANE_WIDTH;
      cruiseBaseY = Math.max(65, Math.min(window.innerHeight - 70, window.innerHeight * (0.25 + Math.random() * 0.35)));
    } else if (x < -PLANE_WIDTH) {
      direction = 1;
      x = -PLANE_WIDTH;
      cruiseBaseY = Math.max(65, Math.min(window.innerHeight - 70, window.innerHeight * (0.25 + Math.random() * 0.35)));
    }
    return;
  }

  if (phase === "approach") {
    phaseTime += dt;
    const t = Math.min(1, phaseTime / LANDING_DURATION);
    const e = smoothstep(t);
    const [control1, control2] = approachControls();
    const mt = 1 - e;
    x = mt * mt * mt * start.x + 3 * mt * mt * e * control1.x + 3 * mt * e * e * control2.x + e * e * e * landing.x;
    y = mt * mt * mt * start.y + 3 * mt * mt * e * control1.y + 3 * mt * e * e * control2.y + e * e * e * landing.y;
    currentTilt = lerp(-direction * 3, landingRotation, e);
    if (t >= 1) {
      phase = "parked";
      x = landing.x;
      y = landing.y;
      currentTilt = landingRotation;
    }
    return;
  }

  if (phase === "parked") {
    const point = landingPoint();
    x = point.x;
    y = point.y;
    currentTilt = point.rotation;
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  if (paused) return;
  update(dt);
  render();
}

window.flightpane?.onDisplay(data => {
  displayData = data;
  paused = Boolean(data.paused);
  if (phase === "parked") {
    const point = landingPoint();
    x = point.x;
    y = point.y;
    currentTilt = point.rotation;
  }
});

window.addEventListener("resize", () => {
  if (phase === "cruise") {
    cruiseBaseY = Math.min(window.innerHeight - 70, Math.max(65, cruiseBaseY));
    y = Math.min(window.innerHeight - 55, Math.max(45, y));
  }
});

document.addEventListener("keydown", event => {
  if (event.ctrlKey && event.shiftKey && event.code === "KeyL") {
    event.preventDefault();
    beginLanding();
  }
});

render();
requestAnimationFrame(animate);

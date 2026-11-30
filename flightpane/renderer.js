const plane = document.querySelector("#aircraft");
const status = document.querySelector("#status");

const FLIGHT_SPEED = 82;
const PLANE_WIDTH = 220;
const PLANE_HEIGHT = 66;
const LANDING_DURATION = 7.5;
const PARK_DURATION = 30;
const TAKEOFF_DURATION = 3.8;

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
let takeoff = { x, y };
let currentTilt = 0;

function resize() {
  if (phase === "cruise") {
    cruiseBaseY = Math.min(window.innerHeight - 90, Math.max(70, cruiseBaseY));
    y = Math.min(window.innerHeight - 60, Math.max(50, y));
  }
}
window.addEventListener("resize", resize);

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
  const edge = t.edge;
  if (edge === "bottom") {
    return { x: t.x + t.width * 0.5, y: t.y - PLANE_HEIGHT * 0.5 };
  }
  if (edge === "top") {
    return { x: t.x + t.width * 0.5, y: t.y + t.height + PLANE_HEIGHT * 0.5 };
  }
  if (edge === "left") {
    return { x: t.x + t.width + PLANE_WIDTH * 0.5, y: t.y + t.height * 0.5 };
  }
  return { x: t.x - PLANE_WIDTH * 0.5, y: t.y + t.height * 0.5 };
}

function render() {
  const facing = direction < 0 ? -1 : 1;
  plane.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scaleX(${facing}) rotate(${currentTilt}deg)`;
  plane.dataset.phase = phase;
  status.textContent = phase === "cruise" ? "FLIGHTPANE · REPÜLÉS" :
    phase === "approach" ? "FLIGHTPANE · LESZÁLLÁS" :
    phase === "parked" ? "FLIGHTPANE · 30 MP-ES PIHENŐ" : "FLIGHTPANE · FELSZÁLLÁS";
}

function beginLanding() {
  if (phase !== "cruise") return;
  phase = "approach";
  document.body.classList.add("gear-down", "wheels-spinning");
  phaseTime = 0;
  start = { x, y };
  landing = landingPoint();
  // Turn toward the taskbar before beginning the descent.
  direction = landing.x >= x ? 1 : -1;
  // Approach from above the taskbar, then level out with the landing gear on its edge.
  if (taskbarRect().edge === "bottom") {
    landing.y = Math.min(window.innerHeight - PLANE_HEIGHT * 0.4, landing.y);
  }
}

function handleCommand(command) {
  if (command === "land") beginLanding();
  if (command === "takeoff" && phase === "parked") {
    phase = "takeoff";
    document.body.classList.add("wheels-spinning", "gear-down");
    phaseTime = 0;
    takeoff = { x, y };
  }
}
window.flightpane?.onCommand(handleCommand);

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}

function update(dt) {
  if (phase === "cruise") {
    flightTime += dt;
    x += direction * FLIGHT_SPEED * dt;
    const targetY = cruiseBaseY + Math.sin(flightTime * 0.72) * 15 + Math.sin(flightTime * 0.23) * 8;
    y += (targetY - y) * Math.min(1, dt * 1.8);
    currentTilt = Math.sin(flightTime * 0.72) * 1.8;
    if (x > window.innerWidth + PLANE_WIDTH) {
      direction = -1;
      x = window.innerWidth + PLANE_WIDTH;
      cruiseBaseY = Math.max(75, Math.min(window.innerHeight - 85, window.innerHeight * (0.25 + Math.random() * 0.35)));
    } else if (x < -PLANE_WIDTH) {
      direction = 1;
      x = -PLANE_WIDTH;
      cruiseBaseY = Math.max(75, Math.min(window.innerHeight - 85, window.innerHeight * (0.25 + Math.random() * 0.35)));
    }
    return;
  }

  phaseTime += dt;
  if (phase === "approach") {
    const t = Math.min(1, phaseTime / LANDING_DURATION);
    const e = smoothstep(t);
    const control1 = { x: start.x + direction * 150, y: start.y - 85 };
    const control2 = { x: landing.x - direction * 120, y: landing.y - 42 };
    const mt = 1 - e;
    x = mt * mt * mt * start.x + 3 * mt * mt * e * control1.x + 3 * mt * e * e * control2.x + e * e * e * landing.x;
    y = mt * mt * mt * start.y + 3 * mt * mt * e * control1.y + 3 * mt * e * e * control2.y + e * e * e * landing.y;
    currentTilt = lerp(-direction * 4, 0, e);
    if (t >= 1) {
      phase = "parked";
      document.body.classList.remove("wheels-spinning");
      phaseTime = 0;
      x = landing.x;
      y = landing.y;
      currentTilt = 0;
    }
  } else if (phase === "parked") {
    // Stay exactly in place on the detected taskbar for a full 30 seconds.
    const point = landingPoint();
    x = point.x;
    y = point.y;
    currentTilt = 0;
    if (phaseTime >= PARK_DURATION) {
      phase = "takeoff";
      document.body.classList.add("wheels-spinning", "gear-down");
      phaseTime = 0;
      takeoff = { x, y };
      direction = x < window.innerWidth * 0.5 ? 1 : -1;
    }
  } else if (phase === "takeoff") {
    if (phaseTime > 1.15) document.body.classList.remove("gear-down", "wheels-spinning");
    const t = Math.min(1, phaseTime / TAKEOFF_DURATION);
    const e = smoothstep(t);
    x = takeoff.x + direction * 190 * e;
    y = takeoff.y - 145 * e;
    currentTilt = -direction * 5 * (1 - e);
    if (t >= 1) {
      phase = "cruise";
      document.body.classList.remove("gear-down", "wheels-spinning");
      phaseTime = 0;
      cruiseBaseY = Math.max(75, Math.min(window.innerHeight - 85, y));
      flightTime = 0;
    }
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
    render();
  }
});

document.addEventListener("keydown", event => {
  if (event.ctrlKey && event.shiftKey && event.code === "KeyL") {
    event.preventDefault();
    beginLanding();
  }
  if (event.key === "F2") document.body.classList.toggle("show-status");
});

render();
requestAnimationFrame(animate);

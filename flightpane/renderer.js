import * as THREE from "three";

const canvas = document.querySelector("#flight-scene");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, innerWidth, innerHeight, 0, -1000, 1000);
camera.position.z = 400;
scene.add(new THREE.HemisphereLight(0xd9efff, 0x26374a, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(-120, 180, 260);
scene.add(sun);

let displayData = null;
let paused = false;
let lastFrame = performance.now();
let elapsed = 0;
let aircraft = [];
let spawnClock = 1.5;
let flightNumber = 0;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.left = 0; camera.right = w; camera.top = h; camera.bottom = 0;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

const mat = (color, metalness = 0.25, roughness = 0.48) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: false });
const fuselageMat = mat(0xe9f0f5, 0.55, 0.3);
const bellyMat = mat(0x9aaab8, 0.35, 0.45);
const wingMat = mat(0xd8e2e9, 0.5, 0.34);
const darkMat = mat(0x25394b, 0.35, 0.3);
const glassMat = new THREE.MeshStandardMaterial({ color: 0x173b58, metalness: 0.55, roughness: 0.18 });
const lightMat = new THREE.MeshBasicMaterial({ color: 0xefffff });
const redMat = new THREE.MeshBasicMaterial({ color: 0xff3434 });
const greenMat = new THREE.MeshBasicMaterial({ color: 0x45ff91 });

function makeWing(width, depth, y, z, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-depth * .5, 0);
  shape.lineTo(depth * .5, 0);
  shape.lineTo(depth * .5 + 12, width);
  shape.lineTo(depth * .5 - 1, width);
  shape.lineTo(-depth * .5 + 7, 7);
  shape.lineTo(-depth * .5 + 7, -7);
  shape.lineTo(depth * .5 - 1, -width);
  shape.lineTo(depth * .5 + 12, -width);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: true, bevelSegments: 2, bevelSize: .7, bevelThickness: .6 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, y, z - 1.1);
  return mesh;
}

function makeAircraft() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 112, 20, 1, false), fuselageMat);
  fuselage.rotation.z = Math.PI / 2;
  body.add(fuselage);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(5.15, 20, 12), fuselageMat);
  nose.scale.set(1.45, .92, .92); nose.position.x = 57; body.add(nose);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(5.1, 17, 18), fuselageMat);
  tailCone.rotation.z = -Math.PI / 2; tailCone.position.x = -63; body.add(tailCone);

  const wing = makeWing(67, 25, -5, 0, wingMat);
  wing.position.x = -2; body.add(wing);
  const tailWing = makeWing(25, 13, -3, 0, wingMat);
  tailWing.position.x = -48; tailWing.scale.set(.72, .72, .72); body.add(tailWing);

  const finShape = new THREE.Shape();
  finShape.moveTo(-11, 0); finShape.lineTo(9, 0); finShape.lineTo(3, 31); finShape.lineTo(-7, 26); finShape.closePath();
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 3, bevelEnabled: true, bevelSize: .6, bevelThickness: .5, bevelSegments: 2 }), wingMat);
  fin.position.set(-53, 3, -1.5); body.add(fin);

  for (const y of [-18, 18]) {
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.8, 23, 18), darkMat);
    engine.rotation.z = Math.PI / 2; engine.position.set(2, y, 0); body.add(engine);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(4.5, 18), glassMat);
    intake.position.set(13.7, y, 0); intake.rotation.y = Math.PI / 2; body.add(intake);
  }

  for (const [x, z] of [[-45, 0], [25, 0], [15, 16], [15, -16]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.1, 12), darkMat);
    wheel.rotation.x = Math.PI / 2; wheel.position.set(x, -17, z); body.add(wheel);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(.65, .65, 9, 8), bellyMat);
    strut.position.set(x, -12, z); body.add(strut);
  }

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(4.9, 16, 10), glassMat);
  cockpit.scale.set(.9, .52, .9); cockpit.position.set(48, 4.1, 0); body.add(cockpit);
  for (let i = 0; i < 7; i++) {
    const window = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 6), glassMat);
    window.scale.set(1.3, .7, .7); window.position.set(26 - i * 6.1, 4.2, 4.9); body.add(window);
  }

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), redMat);
  beacon.position.set(0, 1, 0); body.add(beacon);
  const navL = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), greenMat);
  navL.position.set(0, -2, 17); body.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), redMat);
  navR.position.set(0, -2, -17); body.add(navR);

  const contrailMat = new THREE.MeshBasicMaterial({ color: 0xe9f7ff, transparent: true, opacity: .22 });
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(.8, 2.1, 55, 8), contrailMat);
  trail.rotation.z = Math.PI / 2; trail.position.x = -88; body.add(trail);

  root.scale.setScalar(.78);
  root.userData.body = body;
  root.userData.trail = trail;
  scene.add(root);
  return root;
}

function taskbarTarget() {
  if (!displayData?.taskbar) return { x: innerWidth * .5, y: 34, edge: "bottom" };
  const t = displayData.taskbar;
  const bounds = displayData.bounds || { x: 0, y: 0 };
  const edge = t.edge || "bottom";
  const localX = t.x - bounds.x;
  const localY = t.y - bounds.y;
  if (edge === "bottom" || edge === "top") {
    const screenY = localY + t.height * .5;
    return {
      x: localX + t.width * .5,
      y: innerHeight - screenY + 16,
      edge,
      width: t.width,
      height: t.height
    };
  }
  const screenX = localX + t.width * .5;
  return {
    x: screenX,
    y: innerHeight * .5,
    edge,
    width: t.width,
    height: t.height
  };
}

function spawnAircraft() {
  const plane = makeAircraft();
  const target = taskbarTarget();
  const willLand = flightNumber % 3 === 1 && target.edge === "bottom";
  const startY = innerHeight * (.28 + Math.random() * .42);
  plane.position.set(-150, startY, 0);
  plane.rotation.z = (Math.random() - .5) * .035;
  aircraft.push({
    plane, phase: "cruise", age: 0, duration: 13 + Math.random() * 7,
    startY, target, willLand,
    cruiseY: innerHeight * (.25 + Math.random() * .48),
    landingX: target.x + (Math.random() - .5) * Math.min(300, innerWidth * .25),
    taxiDirection: Math.random() > .5 ? 1 : -1,
    taxiStart: 0
  });
  flightNumber++;
}

function removeAircraft(item) {
  scene.remove(item.plane);
  item.plane.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      if (Array.isArray(object.material)) object.material.forEach(m => m.dispose());
      else object.material.dispose();
    }
  });
  aircraft = aircraft.filter(a => a !== item);
}

function updateAircraft(item, dt) {
  item.age += dt;
  const p = item.plane;
  const t = Math.min(1, item.age / item.duration);
  if (item.phase === "cruise") {
    p.position.x = -150 + (innerWidth + 320) * t;
    p.position.y = item.cruiseY + Math.sin(item.age * .75) * 7;
    p.rotation.z = Math.sin(item.age * .8) * .025;
    if (item.willLand && t > .57) {
      item.phase = "approach";
      item.approachStartX = p.position.x;
      item.approachStartY = p.position.y;
      item.age = 0;
    } else if (t >= 1) {
      removeAircraft(item);
    }
  } else if (item.phase === "approach") {
    const q = Math.min(1, item.age / 5.2);
    const smooth = q * q * (3 - 2 * q);
    const target = taskbarTarget();
    p.position.x = item.approachStartX + (item.landingX - item.approachStartX) * smooth;
    p.position.y = item.approachStartY + (target.y + 24 - item.approachStartY) * smooth;
    p.rotation.z = -.11 * (1 - smooth);
    if (q >= 1) {
      item.phase = "landed";
      item.age = 0;
      item.taxiStart = p.position.x;
      p.rotation.z = 0;
    }
  } else if (item.phase === "landed") {
    const target = taskbarTarget();
    const taxi = Math.min(1, item.age / 5.5);
    p.position.x = item.taxiStart + item.taxiDirection * Math.min(210, innerWidth * .18) * taxi;
    p.position.y = target.y + 24;
    p.rotation.z = 0;
    if (taxi >= 1) {
      item.phase = "takeoff";
      item.age = 0;
      item.takeoffStartX = p.position.x;
      item.takeoffStartY = p.position.y;
    }
  } else if (item.phase === "takeoff") {
    const q = Math.min(1, item.age / 3.2);
    const eased = q * q * (3 - 2 * q);
    p.position.x = item.takeoffStartX + item.taxiDirection * 260 * eased;
    p.position.y = item.takeoffStartY + 145 * eased;
    p.rotation.z = .16 * eased;
    if (q >= 1) removeAircraft(item);
  }
  const body = p.userData.body;
  if (body) {
    const blink = Math.sin(elapsed * 4) > .3;
    body.children.forEach((child) => {
      if (child.material === redMat || child.material === greenMat) child.visible = blink;
    });
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, .05);
  lastFrame = now;
  if (paused) return;
  elapsed += dt;
  spawnClock -= dt;
  if (spawnClock <= 0 && aircraft.length < 2) {
    spawnAircraft();
    spawnClock = 8 + Math.random() * 8;
  }
  for (const item of [...aircraft]) updateAircraft(item, dt);
  renderer.render(scene, camera);
}
window.flightpane.onDisplay((data) => {
  displayData = data;
  paused = Boolean(data.paused);
  if (data.bounds) {
    const b = data.bounds;
    if (Math.abs(b.width - innerWidth) > 2 || Math.abs(b.height - innerHeight) > 2) resize();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "F2") document.body.classList.toggle("show-status");
});
requestAnimationFrame(animate);
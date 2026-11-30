const plane = document.querySelector("#aircraft");

const PLANE_HEIGHT = 46;
const GEAR_CONTACT_OFFSET = 21.95;
let displayData = null;
let hasLanded = false;

function taskbarRect() {
  const bounds = displayData?.bounds || { x: 0, y: 0 };
  const taskbar = displayData?.taskbar;

  if (!taskbar || !taskbar.width || !taskbar.height) {
    return {
      x: 0,
      y: window.innerHeight - 48,
      width: window.innerWidth,
      height: 48,
      edge: "bottom"
    };
  }

  return {
    x: taskbar.x - bounds.x,
    y: taskbar.y - bounds.y,
    width: taskbar.width,
    height: taskbar.height,
    edge: taskbar.edge || "bottom"
  };
}

function positionOnTaskbar(animate = false) {
  const taskbar = taskbarRect();
  let x;
  let y;
  let rotation = 0;
  let approachX = 230;
  let approachY = -82;

  if (taskbar.edge === "top") {
    x = taskbar.x + taskbar.width / 2;
    y = taskbar.y + taskbar.height + GEAR_CONTACT_OFFSET;
    rotation = 180;
    approachX = -230;
    approachY = 82;
  } else if (taskbar.edge === "left") {
    x = taskbar.x + taskbar.width + GEAR_CONTACT_OFFSET;
    y = taskbar.y + taskbar.height / 2;
    rotation = -90;
    approachX = 0;
    approachY = -230;
  } else if (taskbar.edge === "right") {
    x = taskbar.x - GEAR_CONTACT_OFFSET;
    y = taskbar.y + taskbar.height / 2;
    rotation = 90;
    approachX = 0;
    approachY = 230;
  } else {
    x = taskbar.x + taskbar.width / 2;
    y = taskbar.y - GEAR_CONTACT_OFFSET;
  }

  plane.style.setProperty("--target-x", x + "px");
  plane.style.setProperty("--target-y", y + "px");
  plane.style.setProperty("--target-rotation", rotation + "deg");
  plane.style.setProperty("--approach-x", approachX + "px");
  plane.style.setProperty("--approach-y", approachY + "px");

  if (animate && !hasLanded) {
    plane.classList.remove("parked");
    plane.classList.remove("landing");
    plane.querySelectorAll(".wheel").forEach(wheel => {
      wheel.classList.remove("spinning");
      void wheel.getBoundingClientRect();
      wheel.classList.add("spinning");
    });
    void plane.getBoundingClientRect();
    plane.classList.add("landing");
  } else {
    plane.classList.remove("landing");
    plane.classList.add("parked");
    plane.style.transform =
      "translate3d(" + x + "px, " + y + "px, 0) translate(-50%, -50%) rotate(" + rotation + "deg)";
  }
}

plane.addEventListener("animationend", event => {
  if (event.animationName !== "approach-and-land") return;
  hasLanded = true;
  const x = plane.style.getPropertyValue("--target-x");
  const y = plane.style.getPropertyValue("--target-y");
  const rotation = plane.style.getPropertyValue("--target-rotation");
  plane.classList.remove("landing");
  plane.classList.add("parked");
  plane.style.transform =
    "translate3d(" + x + ", " + y + ", 0) translate(-50%, -50%) rotate(" + rotation + ")";
});

window.flightpane?.onDisplay(data => {
  displayData = data;
  positionOnTaskbar(!hasLanded);
});

window.addEventListener("resize", () => positionOnTaskbar(false));

positionOnTaskbar(false);

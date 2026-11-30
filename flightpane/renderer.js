const plane = document.querySelector("#aircraft");

const PLANE_WIDTH = 112;
const PLANE_HEIGHT = 38;
let displayData = null;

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

// Static calibration position: the aircraft's lower edge touches
// the taskbar's actual outer edge. No flight or animation is run.
function positionOnTaskbar() {
  const taskbar = taskbarRect();
  let x;
  let y;
  let rotation = 0;

  if (taskbar.edge === "top") {
    x = taskbar.x + taskbar.width / 2;
    y = taskbar.y + taskbar.height + PLANE_HEIGHT / 2;
  } else if (taskbar.edge === "left") {
    x = taskbar.x + taskbar.width + PLANE_WIDTH / 2;
    y = taskbar.y + taskbar.height / 2;
    rotation = 90;
  } else if (taskbar.edge === "right") {
    x = taskbar.x - PLANE_WIDTH / 2;
    y = taskbar.y + taskbar.height / 2;
    rotation = 90;
  } else {
    x = taskbar.x + taskbar.width / 2;
    y = taskbar.y - PLANE_HEIGHT / 2;
  }

  plane.style.transform =
    "translate3d(" + x + "px, " + y + "px, 0) translate(-50%, -50%) rotate(" + rotation + "deg)";
  plane.dataset.position = "taskbar-edge-test";
}

window.flightpane?.onDisplay(data => {
  displayData = data;
  positionOnTaskbar();
});

window.addEventListener("resize", positionOnTaskbar);

positionOnTaskbar();

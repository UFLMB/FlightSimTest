export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable");
  let width = 0;
  let height = 0;
  let cameraAltitude = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawAircraft(x, y, pitch, gearDown = true, gearCompression = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-pitch);
    ctx.fillStyle = "#e9f2f8";
    ctx.strokeStyle = "#102235";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 0); ctx.lineTo(13, -5); ctx.lineTo(-8, -5);
    ctx.lineTo(-29, -20); ctx.lineTo(-37, -20); ctx.lineTo(-29, -4);
    ctx.lineTo(-52, -3); ctx.lineTo(-58, -10); ctx.lineTo(-64, -10);
    ctx.lineTo(-60, 0); ctx.lineTo(-64, 10); ctx.lineTo(-58, 10);
    ctx.lineTo(-52, 3); ctx.lineTo(-29, 4); ctx.lineTo(-37, 20);
    ctx.lineTo(-29, 20); ctx.lineTo(-8, 5); ctx.lineTo(13, 5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#55c8e8";
    ctx.beginPath(); ctx.moveTo(3, -4); ctx.lineTo(18, -4); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function render(state) {
    if (!width || !height) resize();
    cameraAltitude += (state.altitude - cameraAltitude) * 0.035;
    const horizonY = height * 0.62 - cameraAltitude * 2.1;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#102b45");
    gradient.addColorStop(1, "#4a7890");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(179,213,218,.22)";
    ctx.fillRect(0, horizonY - 2, width, 3);
    ctx.fillStyle = "#1b3940";
    ctx.beginPath(); ctx.moveTo(0, horizonY + 10);
    for (let x = 0; x <= width + 40; x += 40) {
      const ridge = Math.sin(x * 0.008) * 13 + Math.cos(x * 0.017) * 7;
      ctx.lineTo(x, horizonY + 14 + ridge);
    }
    ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath(); ctx.fill();

    const runwayY = horizonY + 46;
    ctx.fillStyle = "#3e4c55"; ctx.fillRect(0, runwayY, width, Math.max(0, height - runwayY));
    ctx.fillStyle = "rgba(245,248,250,.72)";
    const offset = -((state.x * 2.2) % 110);
    for (let x = offset; x < width; x += 110) ctx.fillRect(x, runwayY + 23, 54, 3);

    const aircraftX = width * 0.36;
    const aircraftY = horizonY + 36 - (state.altitude - cameraAltitude) * 2.1;
    drawAircraft(aircraftX, aircraftY, state.pitch, state.gearDown, state.gearCompression);
    ctx.fillStyle = "rgba(7,17,29,.68)";
    ctx.fillRect(18, 18, 150, 42);
    ctx.fillStyle = "#dcebf4"; ctx.font = "11px ui-monospace, monospace";
    ctx.fillText(`GROUND ${Math.round(state.x)} m`, 30, 35);
    ctx.fillText(state.onGround ? "ON RUNWAY" : "AIRBORNE", 30, 50);
  }

  resize();
  window.addEventListener("resize", resize);
  return { render, resize };
}

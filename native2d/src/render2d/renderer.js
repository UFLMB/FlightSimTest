export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable");
  let width = 0, height = 0, cameraAltitude = 0, frameTime = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function cloud(x,y,scale=1) {
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle="rgba(239,248,250,.42)";ctx.beginPath();
    ctx.arc(-22,2,12,Math.PI*.5,Math.PI*1.5);ctx.arc(-7,-5,17,Math.PI,Math.PI*1.9);
    ctx.arc(12,-2,14,Math.PI*1.1,Math.PI*2);ctx.arc(25,4,10,-Math.PI*.5,Math.PI*.5);
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function drawAircraft(x,y,pitch,gearDown,gearCompression,flaps=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(-pitch);
    // Tailplane and vertical stabilizer
    ctx.fillStyle="#dbe7eb";ctx.strokeStyle="#263e4d";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(-44,-2);ctx.lineTo(-60,-19);ctx.lineTo(-53,-20);ctx.lineTo(-29,-6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-57,-17);ctx.lineTo(-52,-35);ctx.lineTo(-42,-34);ctx.lineTo(-42,-7);ctx.closePath();ctx.fill();ctx.stroke();
    // Main fuselage
    const body=ctx.createLinearGradient(0,-8,0,9);body.addColorStop(0,"#ffffff");body.addColorStop(.55,"#dbe6e9");body.addColorStop(1,"#849ba7");
    ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(58,0);ctx.quadraticCurveTo(45,-8,17,-8);ctx.lineTo(-42,-5);ctx.quadraticCurveTo(-55,-4,-59,0);ctx.quadraticCurveTo(-50,6,-34,6);ctx.lineTo(26,7);ctx.quadraticCurveTo(49,6,58,0);ctx.closePath();ctx.fill();ctx.stroke();
    // High wing and strut
    ctx.fillStyle="#f1f5f4";ctx.beginPath();ctx.moveTo(2,-4);ctx.lineTo(-4,-31);ctx.lineTo(7,-34);ctx.lineTo(22,-5);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="#637d8b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(19,22);ctx.stroke();
    // Cabin windows
    ctx.fillStyle="#4a829a";ctx.strokeStyle="#d5e5e9";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(17,-7);ctx.lineTo(12,-23);ctx.lineTo(29,-21);ctx.lineTo(39,-6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(8,-7);ctx.lineTo(4,-22);ctx.lineTo(10,-23);ctx.lineTo(15,-7);ctx.closePath();ctx.fill();ctx.stroke();
    // Blue fuselage stripe
    ctx.strokeStyle="#39a8cc";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-43,2);ctx.lineTo(35,2);ctx.stroke();
    // Propeller disc and spinner
    ctx.fillStyle="#d5e0e5";ctx.beginPath();ctx.moveTo(57,-3);ctx.lineTo(63,0);ctx.lineTo(57,3);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(230,245,250,.65)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(65,0,2,25,0,0,Math.PI*2);ctx.stroke();
    // Flap indication
    if(flaps>0.02){ctx.strokeStyle="#e9b86a";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-1,5);ctx.lineTo(-13,10+flaps*8);ctx.stroke();}
    // Fixed landing gear
    if(gearDown){
      ctx.strokeStyle="#263e4d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(19,5);ctx.lineTo(18,19-gearCompression*12);ctx.moveTo(-31,5);ctx.lineTo(-32,17-gearCompression*8);ctx.stroke();
      ctx.fillStyle="#101d26";ctx.beginPath();ctx.arc(18,20-gearCompression*12,4,0,Math.PI*2);ctx.arc(-32,18-gearCompression*8,4,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function render(state) {
    if(!width||!height)resize();frameTime+=1/60;
    cameraAltitude+=(state.altitude-cameraAltitude)*.035;
    const horizonY=height*.62-cameraAltitude*1.35;
    const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,"#173b58");sky.addColorStop(.55,"#6b9db5");sky.addColorStop(1,"#c0d0cc");
    ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    const sunX=width*.78,sunY=Math.max(42,horizonY*.28);
    const glow=ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,58);glow.addColorStop(0,"rgba(255,244,205,.7)");glow.addColorStop(1,"rgba(255,244,205,0)");
    ctx.fillStyle=glow;ctx.fillRect(sunX-60,sunY-60,120,120);
    const drift=(state.x*.025)% (width+180);
    cloud((width*.16-drift+width+180)%(width+180),height*.2,.9);
    cloud((width*.57-drift*.6+width+180)%(width+180),height*.34,.68);
    cloud((width*.88-drift*.4+width+180)%(width+180),height*.16,.78);
    // Distant hills
    ctx.fillStyle="#557c79";ctx.beginPath();ctx.moveTo(0,horizonY+15);
    for(let x=0;x<=width+30;x+=30)ctx.lineTo(x,horizonY+12+Math.sin((x+state.x*.12)*.008)*17+Math.cos(x*.019)*8);
    ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
    // Runway and shoulders
    const runwayY=horizonY+48;
    ctx.fillStyle="#718176";ctx.fillRect(0,runwayY,width,height-runwayY);
    ctx.fillStyle="#424f58";ctx.fillRect(0,runwayY,width,Math.max(0,height-runwayY));
    ctx.fillStyle="#dce4dc";const dashOffset=-((state.x*2.4)%116);
    for(let x=dashOffset;x<width;x+=116){ctx.fillRect(x,runwayY+24,56,3);ctx.fillRect(x+4,runwayY+8,3,7);}
    ctx.fillStyle="rgba(235,242,235,.7)";ctx.fillRect(0,runwayY,width,2);
    // Aircraft remains near the visual focus; world scrolls beneath it.
    const aircraftX=width*.37, aircraftY=Math.min(height-55,Math.max(75,runwayY+28-(state.altitude-cameraAltitude)*1.35));
    drawAircraft(aircraftX,aircraftY,state.pitch,state.gearDown,state.gearCompression,state.flaps);
    // Tiny horizon reference ticks
    ctx.strokeStyle="rgba(239,249,250,.38)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(width*.5,horizonY-5);ctx.lineTo(width*.5,horizonY+5);ctx.stroke();
  }
  resize();window.addEventListener("resize",resize);return{render,resize};
}
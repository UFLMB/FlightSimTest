import * as THREE from 'three';
import { createAircraft } from './aircraft.js';
import { createFlightState, stepFlight } from './flight-model.js';
import { createEngineState, stepEngine } from './engine.js';
import './style.css';

const viewport=document.querySelector('#viewport'),error=document.querySelector('#error'),loading=document.querySelector('#loading');
let renderer,scene,camera,aircraft,state,engine,externalView=false,paused=false,last=0,accumulator=0;
const FIXED_DT=1/120,keys=new Set(),wind=new THREE.Vector3(1.2,0,0);
const el=id=>document.getElementById(id);
function fail(err){console.error(err);error.hidden=false;error.textContent='SIMULATOR INITIALISATION FAILED\n'+(err?.stack||err);loading.classList.add('hidden')}
function material(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness})}
function makeRunway(){
 const group=new THREE.Group(),asphalt=material('#333a3e'),mark=material('#e5e7df'),edge=material('#b5bdba');
 const slab=new THREE.Mesh(new THREE.BoxGeometry(46,.12,1800),asphalt);slab.position.set(0,-.08,-720);slab.receiveShadow=true;group.add(slab);
 for(const x of [-21.8,21.8]){const line=new THREE.Mesh(new THREE.BoxGeometry(.22,.015,1800),edge);line.position.set(x,-.01,-720);group.add(line)}
 for(let z=90;z>-1500;z-=110){const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.1,.018,26),mark);stripe.position.set(0,-.005,z);group.add(stripe)}
 for(const side of [-1,1])for(let i=0;i<18;i++){const x=side*(34+i*18),light=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.45,8),material('#d9e8e9',.4));light.position.set(x,.12,-720);group.add(light)}
 // Threshold piano-key markings and runway aiming blocks.
 for(const side of [-1,1]){
  const z=side>0?145:-1585;
  for(let i=0;i<8;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(1.35,.025,18),mark);bar.position.set((i-3.5)*2.5,.005,z);group.add(bar)}
  for(const x of [-7,7]){const aim=new THREE.Mesh(new THREE.BoxGeometry(1.8,.025,48),mark);aim.position.set(x,.006,z-side*48);group.add(aim)}
 }
 // Runway designation numbers are generated locally; no external textures.
 if(typeof document!=='undefined')for(const [z,label,rot] of [[116,'09',0],[-1556,'27',Math.PI]]){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#f0f0e9';ctx.font='bold 92px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,128,64);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const number=new THREE.Mesh(new THREE.PlaneGeometry(13,6.5),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));number.rotation.x=-Math.PI/2;number.rotation.z=rot;number.position.set(0,.012,z);group.add(number);
 }
 return group;
}
function makeWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#9ab8ca');scene.fog=new THREE.Fog('#a9c2cf',500,4200);
 const hemi=new THREE.HemisphereLight('#d9eaff','#59624c',2.05);scene.add(hemi);
 const sun=new THREE.DirectionalLight('#fff1d7',3.2);sun.position.set(-450,700,-350);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(12000,12000),material('#52634b'));ground.rotation.x=-Math.PI/2;ground.position.y=-.2;ground.receiveShadow=true;scene.add(ground);
 scene.add(makeRunway());
 // Taxiway system, marked apron and service stands.
 const apron=new THREE.Mesh(new THREE.BoxGeometry(240,.08,150),material('#646b6b'));apron.position.set(160,-.1,-85);scene.add(apron);
 const taxi=new THREE.Mesh(new THREE.BoxGeometry(72,.07,170),material('#555e60'));taxi.position.set(47,-.12,-85);scene.add(taxi);
 const taxiLine=new THREE.Mesh(new THREE.BoxGeometry(.7,.018,165),material('#e6c45b'));taxiLine.position.set(47,-.075,-85);scene.add(taxiLine);
 for(const x of [12,82]){const edgeLine=new THREE.Mesh(new THREE.BoxGeometry(.22,.018,164),material('#d8ded8'));edgeLine.position.set(x,-.074,-85);scene.add(edgeLine)}
 for(let i=0;i<7;i++){const stand=new THREE.Mesh(new THREE.BoxGeometry(25,.018,1.2),material('#e3e5dc'));stand.position.set(104+i*34,-.055,-135);scene.add(stand)}
 // Detailed maintenance hangars: segmented doors, roof ribs, glazing and apron lights.
 for(let i=0;i<4;i++){
  const h=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(46,15,32),material('#aeb7b8'));body.position.y=7.5;h.add(body);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(50,2,36),material('#53616a'));roof.position.y=16;h.add(roof);
  const door=new THREE.Mesh(new THREE.BoxGeometry(31,11,.3),material('#35434b'));door.position.set(0,5.6,-16.2);h.add(door);
  for(let k=0;k<6;k++){const seam=new THREE.Mesh(new THREE.BoxGeometry(.16,10.5,.12),material('#83949b'));seam.position.set(-14+k*5.6,5.6,-16.4);h.add(seam)}
  const window=new THREE.Mesh(new THREE.BoxGeometry(27,1.6,.18),material('#9bc4d1',.3));window.position.set(0,13,-16.3);h.add(window);
  for(let k=0;k<5;k++){const rib=new THREE.Mesh(new THREE.BoxGeometry(.18,1.9,35),material('#7e8d92'));rib.position.set(-22+k*11,16.9,0);h.add(rib)}
  h.position.set(115+i*54,0,-180);scene.add(h);
 }
 // Low terminal/control building, glass frontage, tower and antenna mast.
 const terminal=new THREE.Group();
 const terminalBody=new THREE.Mesh(new THREE.BoxGeometry(100,9,24),material('#b8c2c3'));terminalBody.position.y=4.5;terminal.add(terminalBody);
 const glazing=new THREE.Mesh(new THREE.BoxGeometry(94,4.5,.35),new THREE.MeshStandardMaterial({color:'#6e9eae',metalness:.2,roughness:.22}));glazing.position.set(0,4.9,-12.2);terminal.add(glazing);
 const terminalRoof=new THREE.Mesh(new THREE.BoxGeometry(104,1.5,27),material('#34434b'));terminalRoof.position.y=9.7;terminal.add(terminalRoof);
 const tower=new THREE.Mesh(new THREE.BoxGeometry(11,28,11),material('#aeb8bb'));tower.position.set(-55,14,0);terminal.add(tower);
 const cab=new THREE.Mesh(new THREE.BoxGeometry(16,5,16),material('#405b66'));cab.position.set(-55,30,0);terminal.add(cab);
 const cabGlass=new THREE.Mesh(new THREE.BoxGeometry(16.2,3.8,16.2),new THREE.MeshStandardMaterial({color:'#8db7c7',metalness:.2,roughness:.2}));cabGlass.position.set(-55,30,0);terminal.add(cabGlass);
 terminal.position.set(205,0,-30);scene.add(terminal);
 // Layered distant hills create horizon depth without external, unlicensed assets.
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=2700+Math.sin(i*8)*280,h=130+(i%5)*34;const hill=new THREE.Mesh(new THREE.ConeGeometry(380,h,7),material(i%2?'#657d72':'#718878'));hill.position.set(Math.cos(a)*r,h/2-20,Math.sin(a)*r-600);scene.add(hill)}
 const cloudMat=new THREE.MeshStandardMaterial({color:'#f4f7f7',roughness:1});
 for(let i=0;i<38;i++){const cloud=new THREE.Group();for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(18+(j%3)*7,12,9),cloudMat);puff.position.set((j-2)*19,Math.sin(j*2)*5,Math.cos(j*3)*8);cloud.add(puff)}cloud.position.set((Math.sin(i*12.3))*1500,230+(i%6)*48,-2500+(i*137)%4000);cloud.scale.setScalar(.8+(i%4)*.3);scene.add(cloud)}
}
function setup(){
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;viewport.appendChild(renderer.domElement);
 camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,12000);
 makeWorld();aircraft=createAircraft();scene.add(aircraft);state=createFlightState();engine=createEngineState();
 window.addEventListener('resize',resize);window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',e=>keys.delete(e.code));document.addEventListener('visibilitychange',()=>{if(document.hidden)paused=true});
 el('camera-toggle').addEventListener('click',toggleCamera);el('pause-toggle').addEventListener('click',()=>setPaused(!paused));el('reset-toggle').addEventListener('click',reset);
 updateCamera();requestAnimationFrame(frame);loading.classList.add('hidden');
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)}
function onKeyDown(e){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!keys.has(e.code)){if(e.code==='KeyV')toggleCamera();if(e.code==='KeyP')setPaused(!paused);if(e.code==='KeyR')reset();if(e.code==='KeyM')engine.masterOn=!engine.masterOn;if(e.code==='KeyN')engine.alternatorOn=!engine.alternatorOn;if(e.code==='KeyI')engine.magnetosOn=!engine.magnetosOn;if(e.code==='KeyF')state.flaps=state.flaps===0?10:state.flaps===10?20:30===state.flaps?0:30}keys.add(e.code)}
function pilotInputs(){
 const c=state.controls;c.pitch=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);c.roll=(keys.has('KeyA')?1:0)-(keys.has('KeyD')?1:0);c.yaw=(keys.has('KeyQ')?1:0)-(keys.has('KeyE')?1:0);
 if(keys.has('ShiftLeft')||keys.has('ShiftRight'))state.throttle=Math.min(1,state.throttle+.34*FIXED_DT);
 if(keys.has('ControlLeft')||keys.has('ControlRight'))state.throttle=Math.max(0,state.throttle-.34*FIXED_DT);
 state.brakes=keys.has('Space')?1:0;
}
function animateAircraft(dt){
 if(!aircraft)return;
 const parts=aircraft.userData;
 if(parts.propeller)parts.propeller.rotation.z+=state.rpm*(Math.PI*2/60)*dt;
 for(const a of parts.ailerons||[])a.rotation.x=state.controls.roll*.22*a.userData.side;
 for(const f of parts.flaps||[])f.rotation.x=-THREE.MathUtils.degToRad(state.flaps)*.8;
 if(parts.elevator)parts.elevator.rotation.x=-state.controls.pitch*.24;
 if(parts.rudder)parts.rudder.rotation.y=state.controls.yaw*.28;
}
function frame(now){requestAnimationFrame(frame);if(!renderer)return;const dt=Math.min((now-last)/1000||0,.05);last=now;if(!paused){accumulator+=dt;while(accumulator>=FIXED_DT){pilotInputs();stepEngine(engine,FIXED_DT,{throttle:state.throttle,starter:keys.has('KeyX')});state.rpm=engine.rpm;stepFlight(state,FIXED_DT,{wind});accumulator-=FIXED_DT}}animateAircraft(dt);updateCamera();updateTelemetry();renderer.render(scene,camera)}
function updateCamera(){
 if(!aircraft||!camera)return;
 aircraft.position.copy(state.position);aircraft.quaternion.copy(state.attitude);
 if(externalView){const offset=new THREE.Vector3(0,5.1,13.8).applyQuaternion(aircraft.quaternion);camera.position.copy(aircraft.position).add(offset);const look=new THREE.Vector3(0,.35,-3).applyQuaternion(aircraft.quaternion).add(aircraft.position);camera.lookAt(look)}
 else{const eye=new THREE.Vector3(0,.52,.22).applyQuaternion(aircraft.quaternion).add(aircraft.position);camera.position.copy(eye);const forward=new THREE.Vector3(0,0,-1).applyQuaternion(aircraft.quaternion);camera.lookAt(eye.add(forward.multiplyScalar(30)))}
}
function updateTelemetry(){
 const speed=state.velocity.clone().sub(wind).length()*1.94384,forward=new THREE.Vector3(0,0,-1).applyQuaternion(state.attitude),heading=(Math.atan2(-forward.x,-forward.z)*180/Math.PI+360)%360,euler=new THREE.Euler().setFromQuaternion(state.attitude,'YXZ');
 el('airspeed').textContent=Math.round(speed);el('altitude').textContent=Math.max(0,Math.round(state.position.y*3.28084));el('vertical-speed').textContent=Math.round(state.velocity.y*196.85);el('rpm').textContent=Math.round(state.rpm);el('fuel').textContent=engine.fuelGallons.toFixed(1);el('bus-voltage').textContent=engine.busVoltage.toFixed(1);el('oil-pressure').textContent=Math.round(engine.oilPressure);el('oil-temperature').textContent=Math.round(engine.oilTemperature);el('engine-status').textContent=engine.running?'RUNNING':engine.starter?'STARTING':'STOPPED';el('master-status').textContent=engine.masterOn?'BAT ON':'BAT OFF';el('alternator-status').textContent=engine.alternatorOn?'ALT ON':'ALT OFF';el('magneto-status').textContent=engine.magnetosOn?'MAGS ON':'MAGS OFF';el('heading').textContent=String(Math.round(heading)).padStart(3,'0');
 const gauges=aircraft.userData.gauges;
 gauges.ASI?.userData.setValue(speed);
 gauges.AI?.userData.setValue(THREE.MathUtils.radToDeg(euler.z));
 gauges.ALT?.userData.setValue(state.position.y*3.28084);
 gauges.TC?.userData.setValue(THREE.MathUtils.radToDeg(state.angularVelocity.y));
 gauges.DG?.userData.setValue(heading);
 gauges.VSI?.userData.setValue(state.velocity.y*196.85);
 for(const yoke of aircraft.userData.yokes||[]){yoke.rotation.x=-state.controls.pitch*.22;yoke.rotation.z=state.controls.roll*.22}
 el('throttle-readout').textContent=Math.round(state.throttle*100)+'%';el('flaps-readout').textContent=state.flaps+'°';el('gear-readout').textContent='FIXED';el('wind-readout').textContent='045 / 04 KT';el('sim-state').textContent=paused?'PAUSED':state.position.y>1.3?'AIRBORNE':'PARKED';el('camera-label').textContent=externalView?'EXTERNAL VIEW':'COCKPIT VIEW';
}
function toggleCamera(){externalView=!externalView;el('camera-toggle').innerHTML=externalView?'COCKPIT VIEW <kbd>V</kbd>':'EXTERNAL VIEW <kbd>V</kbd>'}
function setPaused(value){paused=value;el('pause-toggle').innerHTML=paused?'RESUME <kbd>P</kbd>':'PAUSE <kbd>P</kbd>'}
function reset(){state=createFlightState();engine=createEngineState();keys.clear();accumulator=0;paused=false;setPaused(false)}
try{setup()}catch(err){fail(err)}

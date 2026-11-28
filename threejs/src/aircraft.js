import * as THREE from 'three';

const mat=(color,roughness=.58,metalness=.06)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const paint=mat('#e9edf0',.34), accent=mat('#b83b32',.42), dark=mat('#20292e',.7), rubber=mat('#171a1c',.92), alloy=mat('#aeb9bd',.28,.72), cabin=mat('#252e32',.82), seat=mat('#4b4941',.88);
const glass=new THREE.MeshPhysicalMaterial({color:'#8eb7c8',metalness:.08,roughness:.1,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false});
function add(g,m,p,pos=[0,0,0],rot=[0,0,0]){const o=new THREE.Mesh(g,m);o.position.set(...pos);o.rotation.set(...rot);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function box(p,size,m,pos,rot=[0,0,0]){return add(new THREE.BoxGeometry(...size),m,p,pos,rot)}
function beam(p,a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const o=add(new THREE.CylinderGeometry(r,r,d.length(),12),m,p,A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}
function wheel(p,r,width,pos){const g=new THREE.Group();g.position.set(...pos);p.add(g);add(new THREE.CylinderGeometry(r,r,width,32),rubber,g,[0,0,0],[0,0,Math.PI/2]);add(new THREE.CylinderGeometry(r*.48,r*.48,width*1.04,24),alloy,g,[0,0,0],[0,0,Math.PI/2]);return g}
function airfoil(p,span,chord,y,z,material,taper=.18){
 const positions=[],indices=[],spanSteps=28,chordSteps=24,half=(chordSteps+1)*(spanSteps+1);
 for(let side=0;side<2;side++)for(let i=0;i<=spanSteps;i++){
  const t=i/spanSteps,eta=(t-.5)*span,localChord=chord*(1-taper*Math.abs(t*2-1)),dihedral=Math.abs(eta)*.025;
  for(let j=0;j<=chordSteps;j++){
   const u=j/chordSteps,yt=5*.12*localChord*(.2969*Math.sqrt(Math.max(u,.00001))-.1260*u-.3516*u*u+.2843*u**3-.1015*u**4);
   const yc=.02*localChord*(u<.4?(2*.4*u-u*u)/(.4*.4):((1-2*.4)+2*.4*u-u*u)/((1-.4)*(1-.4)));
   positions.push(eta,y+dihedral+yc+(side===0?yt:-yt),z+u*localChord-localChord*.48);
  }
 }
 for(let side=0;side<2;side++)for(let i=0;i<spanSteps;i++)for(let j=0;j<chordSteps;j++){const a=side*half+i*(chordSteps+1)+j,b=a+chordSteps+1,c=a+1,d=b+1;if(side===0)indices.push(a,b,c,c,b,d);else indices.push(a,c,b,c,d,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return add(g,material,p);
}
function surface(p,size,position,material=paint){const pivot=new THREE.Group();pivot.position.set(...position);p.add(pivot);box(pivot,size,material,[0,0,0]);return pivot}
function gauge(p,x,y,label,min,max){
 const g=new THREE.Group();g.position.set(x,y,-.79);p.add(g);
 add(new THREE.CylinderGeometry(.104,.104,.035,40),alloy,g,[0,0,0],[Math.PI/2,0,0]);
 add(new THREE.CylinderGeometry(.091,.091,.012,40),dark,g,[0,0,.022],[Math.PI/2,0,0]);
 add(new THREE.CircleGeometry(.084,48),mat('#e4e0d1',.95),g,[0,0,.03]);
 for(let i=0;i<=10;i++){
  const a=THREE.MathUtils.degToRad(-140+i*28),r1=.064,r2=i%2===0?.078:.072;
  box(g,[.003,r2-r1,.002],dark,[Math.sin(a)*(r1+r2)/2,Math.cos(a)*(r1+r2)/2,.034],[0,0,-a]);
 }
 const needle=new THREE.Group();g.add(needle);
 box(needle,[.004,.058,.004],accent,[0,.025,.041]);
 add(new THREE.CircleGeometry(.008,16),dark,g,[0,0,.045]);
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=32;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#242a2c';ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.fillText(label,64,22);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(.17,.04),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),g,[0,-.068,.04]);
 }
 g.userData.setValue=value=>{const t=THREE.MathUtils.clamp((value-min)/(max-min),0,1);needle.rotation.z=THREE.MathUtils.degToRad(-140+t*280)};
 g.userData.needle=needle;
 return g;
}
function makePropeller(root){
 const blades=new THREE.Group();blades.position.set(0,0,-1.92);root.add(blades);
 add(new THREE.CylinderGeometry(.105,.105,.2,24),alloy,blades,[0,0,0],[Math.PI/2,0,0]);
 for(let i=0;i<2;i++){box(blades,[.115,1.05,.035],dark,[0,.53,0],[0,0,i*Math.PI]);box(blades,[.105,.18,.04],accent,[0,.91,0],[0,0,i*Math.PI])}
 return blades;
}
export function createAircraft(){
 const root=new THREE.Group();root.name='Original C172S-inspired aircraft — procedural geometry';
 const stations=[[0,.37,.37],[.35,.405,.40],[.8,.42,.42],[1.35,.405,.40],[1.9,.36,.35],[2.55,.30,.29],[3.75,.245,.24],[5.0,.19,.19],[6.0,.12,.13]],verts=[],idx=[],n=48;
 for(const [z,rx,ry] of stations)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;verts.push(Math.cos(a)*rx,Math.sin(a)*ry,z-1.08)}
 for(let j=0;j<stations.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;idx.push(a,c,b,b,c,d)}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));fg.setIndex(idx);fg.computeVertexNormals();add(fg,paint,root).material.side=THREE.DoubleSide;
 add(new THREE.CylinderGeometry(.36,.405,.7,40),paint,root,[0,0,-1.39],[Math.PI/2,0,0]);
 add(new THREE.ConeGeometry(.15,.38,32),alloy,root,[0,0,-1.91],[Math.PI/2,0,0]);
 const propeller=makePropeller(root);
 for(const s of [-1,1]){beam(root,[s*.29,-.12,-1.0],[s*.38,-.24,-1.18],.025,alloy);beam(root,[s*.38,-.24,-1.18],[s*.4,-.24,-.9],.018,dark)}
 airfoil(root,10.97,1.72,.79,-.93,paint,.18);
 const ailerons=[],flaps=[];
 for(const s of [-1,1]){
  beam(root,[s*.52,.73,-.92],[s*3.15,-.02,-.76],.036,alloy);
  const a=surface(root,[1.55,.055,.25],[s*4.25,.78,-.18]);a.userData.side=s;ailerons.push(a);
  const f=surface(root,[1.95,.055,.31],[s*1.85,.78,-.04]);f.userData.side=s;flaps.push(f);
  beam(root,[s*3.45,.77,-.30],[s*4.95,.77,-.30],.012,alloy);
  add(new THREE.SphereGeometry(.055,16,12),mat(s<0?'#d33a32':'#38b96c',.3),root,[s*5.42,.80,-.92]);
 }
 airfoil(root,3.55,.94,.18,4.9,paint,.2);
 const elevator=surface(root,[3.0,.045,.27],[0,.18,5.3]);
 add(new THREE.BoxGeometry(.13,1.28,.93),paint,root,[0,.67,5.03],[.08,0,0]);
 const rudder=surface(root,[.06,.9,.28],[0,.78,5.41]);
 box(root,[.08,.72,.08],accent,[0,1.13,4.97]);
 const windshield=new THREE.BufferGeometry(),wv=[-.32,.38,-.83,.32,.38,-.83,-.29,.78,-.28,.29,.78,-.28];windshield.setAttribute('position',new THREE.Float32BufferAttribute(wv,3));windshield.setIndex([0,1,2,1,3,2]);windshield.computeVertexNormals();add(windshield,glass,root).material.side=THREE.DoubleSide;
 for(const s of [-1,1]){
  box(root,[.018,.34,1.15],glass,[s*.365,.48,.05],[0,0,s*.04]);
  beam(root,[s*.38,.25,-.52],[s*.38,.76,-.45],.022,paint);beam(root,[s*.38,.76,-.45],[s*.38,.74,.62],.022,paint);beam(root,[s*.38,.74,.62],[s*.38,.25,.62],.022,paint);beam(root,[s*.38,.25,.62],[s*.38,.25,-.52],.022,paint);
 }
 box(root,[.7,.07,1.15],paint,[0,.79,.05]);
 box(root,[.68,.09,1.22],cabin,[0,-.12,-.02]);box(root,[.72,.43,.09],dark,[0,.18,-.77]);
 const labels=[['ASI',0,200],['AI',-60,60],['ALT',0,10000],['TC',-6,6],['DG',0,360],['VSI',-2000,2000]],gauges={},yokes=[];
 for(let i=0;i<6;i++){const [label,min,max]=labels[i];gauges[label]=gauge(root,(i%3-1)*.215,.31-Math.floor(i/3)*.19,label,min,max)}
 for(const s of [-1,1]){
  box(root,[.23,.12,.28],seat,[s*.19,.02,.08]);box(root,[.23,.34,.09],seat,[s*.19,.22,.21],[-.08,0,0]);box(root,[.018,.24,.018],alloy,[s*.19,.22,.16]);
  const yoke=new THREE.Group();yoke.position.set(s*.18,.12,-.58);root.add(yoke);yokes.push(yoke);beam(yoke,[0,-.03,0],[0,.04,-.17],.018,alloy);const ring=add(new THREE.TorusGeometry(.105,.016,10,32),dark,yoke,[0,.08,-.18]);ring.rotation.x=.12;box(yoke,[.035,.035,.035],alloy,[0,.08,-.18]);
 }
 for(let i=0;i<3;i++){beam(root,[-.22+i*.2,-.04,-.57],[-.22+i*.2,.04,-.63],.014,alloy);add(new THREE.SphereGeometry(.035,12,10),i===0?dark:accent,root,[-.22+i*.2,.045,-.63])}
 const trim=add(new THREE.TorusGeometry(.075,.012,8,24),alloy,root,[.24,-.02,.35]);trim.rotation.x=Math.PI/2;
 for(const s of [-1,1]){beam(root,[s*.18,-.08,-.48],[s*.18,-.29,-.56],.018,alloy);box(root,[.13,.025,.06],dark,[s*.18,-.29,-.56])}
 // C172S uses fixed tricycle landing gear.
 for(const s of [-1,1]){beam(root,[s*.28,-.12,.35],[s*.82,-.67,.42],.05,alloy);wheel(root,.28,.14,[s*.82,-.68,.42])}
 beam(root,[0,-.1,-1.42],[0,-.58,-1.48],.045,alloy);wheel(root,.18,.12,[0,-.59,-1.5]);
 for(const s of [-1,1]){box(root,[.012,.045,2.3],accent,[s*.405,.04,1.1]);box(root,[.012,.018,.018],alloy,[s*.414,.25,1.1])}
 root.userData={propeller,ailerons,flaps,elevator,rudder,gauges,yokes};
 return root;
}

import * as THREE from 'three';

const paint = (color, roughness=.62, metalness=.08) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const white=paint('#e9edf0',.38), red=paint('#b83b32',.42), dark=paint('#202a30',.65), glass=new THREE.MeshPhysicalMaterial({color:'#8eb7c8',metalness:.15,roughness:.12,transparent:true,opacity:.48,side:THREE.DoubleSide}), rubber=paint('#171a1c',.9), alloy=paint('#aeb9bd',.32,.72), interior=paint('#242e32',.82);
function mesh(geometry,material,parent,position=[0,0,0],rotation=[0,0,0]){const o=new THREE.Mesh(geometry,material);o.position.set(...position);o.rotation.set(...rotation);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function box(parent,size,material,pos,rot=[0,0,0]){return mesh(new THREE.BoxGeometry(...size),material,parent,pos,rot)}
function cylinder(parent,r1,r2,length,material,pos,rot=[0,0,0],segments=20){return mesh(new THREE.CylinderGeometry(r1,r2,length,segments),material,parent,pos,rot)}
function beam(parent,a,b,r,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),material,parent,A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}
function wing(parent,span,chord,material,y,z){const g=new THREE.BufferGeometry();const v=[];const ix=[];for(let i=0;i<=12;i++){const t=i/12, x=(t-.5)*span, taper=1-.18*Math.abs(t-.5)*2, c=chord*taper;v.push(x,y,z-c*.48,x,y,z+c*.52)}for(let i=0;i<12;i++){let a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const w=mesh(g,material,parent);w.material.side=THREE.DoubleSide;return w}
function propeller(parent){const hub=cylinder(parent,.09,.11,.25,alloy,[0,0,-2.95],[Math.PI/2,0,0]);hub.rotation.x=Math.PI/2;const blades=new THREE.Group();blades.position.set(0,0,-3.08);parent.add(blades);for(let i=0;i<2;i++){const b=box(blades,[.105,1.08,.035],dark,[0,.56,0],[0,0,i*Math.PI]);b.position.y=.56;}return blades}
export function createAircraft(){
 const root=new THREE.Group();root.name='C172S-inspired original aircraft geometry';
 // Main fuselage: tapered stations create a recognisable high-wing single-engine trainer silhouette.
 const profile=[[.0,.38,.38],[.55,.43,.43],[1.35,.42,.4],[2.15,.36,.34],[2.8,.29,.28],[3.3,.22,.22],[3.65,.16,.17]];
 const verts=[],indices=[];const rings=profile.length,segments=16;
 for(let j=0;j<rings;j++){const [z,rx,ry]=profile[j];for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2;verts.push(Math.cos(a)*rx,Math.sin(a)*ry,z-1.0)}}
 for(let j=0;j<rings-1;j++)for(let i=0;i<segments;i++){const a=j*segments+i,b=j*segments+(i+1)%segments,c=(j+1)*segments+i,d=(j+1)*segments+(i+1)%segments;indices.push(a,b,c,b,d,c)}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));fg.setIndex(indices);fg.computeVertexNormals();mesh(fg,white,root).material.side=THREE.DoubleSide;
 // Nose cowling and spinner.
 cylinder(root,.34,.39,.66,white,[0,0,-1.34],[Math.PI/2,0,0],32);
 const spinner=mesh(new THREE.ConeGeometry(.15,.38,24),alloy,root,[0,0,-1.83],[Math.PI/2,0,0]);
 propeller(root);
 // High wing, struts, flaps and ailerons.
 wing(root,10.9,1.72,white,.78,-.9);
 for(const side of [-1,1]){
   beam(root,[side*.55,.72,-.95],[side*3.1,-.05,-.78],.035,alloy);
   box(root,[2.15,.055,.28],red,[side*4.25,.78,-.72]);
   box(root,[1.55,.045,.24],white,[side*3.25,.77,-.35]);
 }
 // Tailplane and vertical fin.
 wing(root,3.55,.92,white,.15,2.25);
 const fin=mesh(new THREE.BoxGeometry(.12,1.35,.95),white,root,[0,.69,2.35],[.12,0,0]);
 box(root,[.08,.7,.42],red,[0,.93,2.37]);
 // Cabin glazing and roof; separate panes leave a visible cabin structure.
 box(root,[.7,.58,1.0],glass,[0,.47,-.25]);
 for(const s of [-1,1]){beam(root,[s*.37,.12,-.78],[s*.37,.75,.22],.035,white);beam(root,[s*.37,.75,.22],[s*.37,.14,.62],.035,white)}
 box(root,[.78,.09,.72],white,[0,.78,.0]);
 // Cabin seats, panel, yoke and floor visible from cockpit camera.
 box(root,[.7,.12,1.0],interior,[0,-.12,-.05]);
 box(root,[.68,.42,.1],dark,[0,.18,-.72]);
 for(const s of [-1,1]){
   box(root,[.24,.12,.25],interior,[s*.2,.04,-.05]);
   box(root,[.2,.36,.08],interior,[s*.2,.24,.08]);
   const yoke=new THREE.Group();yoke.position.set(s*.18,.12,-.62);root.add(yoke);
   const ring=mesh(new THREE.TorusGeometry(.105,.018,8,24),dark,yoke,[0,0,-.14]);ring.rotation.x=.25;
   beam(yoke,[0,0,-.02],[0,0,-.2],.018,alloy);
 }
 // Main landing gear and nose gear.
 for(const s of [-1,1]){
   beam(root,[s*.28,-.12,.35],[s*.82,-.67,.42],.045,alloy);
   cylinder(root,.27,.27,.14,rubber,[s*.82,-.68,.42],[0,Math.PI/2,0],24);
   cylinder(root,.13,.13,.15,alloy,[s*.82,-.68,.42],[0,Math.PI/2,0],20);
 }
 beam(root,[0,-.1,-1.42],[0,-.58,-1.48],.04,alloy);
 cylinder(root,.18,.18,.12,rubber,[0,-.59,-1.5],[0,Math.PI/2,0],20);
 // Red accent stripe down the fuselage sides.
 for(const s of [-1,1])box(root,[.018,.045,2.45],red,[s*.365,.04,.55]);
 root.userData.propeller=propeller;
 return root;
}

import * as THREE from 'three';

// SI-unit, fixed-step prototype dynamics. Coefficients are deliberately provisional;
// this is an integration foundation, not a validated C172S aerodynamic model.
const G=9.80665, MASS=1110, WING_AREA=16.17, RHO0=1.225;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createFlightState(){return{position:new THREE.Vector3(0,1.25,0),velocity:new THREE.Vector3(),attitude:new THREE.Quaternion(),angularVelocity:new THREE.Vector3(),throttle:0,flaps:0,gearDown:true,brakes:0,rpm:650,onGround:true,paused:false,controls:{pitch:0,roll:0,yaw:0}}}
export function stepFlight(state,dt,environment={}) {
 const s=state,c=s.controls;const density=environment.density??RHO0,wind=environment.wind??new THREE.Vector3(1.2,0,0);
 const forward=new THREE.Vector3(0,0,-1).applyQuaternion(s.attitude),up=new THREE.Vector3(0,1,0).applyQuaternion(s.attitude),right=new THREE.Vector3(1,0,0).applyQuaternion(s.attitude);
 const airVelocity=s.velocity.clone().sub(wind),airspeed=airVelocity.length(),speed=Math.max(airspeed,0.1),q=.5*density*speed*speed;
 const bodyAir=airVelocity.clone().applyQuaternion(s.attitude.clone().invert());
 const alpha=Math.atan2(-bodyAir.y,-bodyAir.z);
 const flapLift=1+s.flaps*.012;
 const cl=clamp(.24+alpha*4.7,-.85,1.42)*flapLift;
 const lift=Math.min(q*WING_AREA*cl, MASS*G*2.1);
 const cd=.032+.055*cl*cl+(s.gearDown?.018:0)+s.flaps*.0018;
 const drag=q*WING_AREA*cd;
 const thrustMax=2100*(density/RHO0);
 s.rpm=650+s.throttle*2050*(1-Math.min(speed/100,.18));
 const thrust=thrustMax*s.throttle*Math.max(.2,1-speed/115);
 const force=new THREE.Vector3(0,-MASS*G,0).addScaledVector(up,lift).addScaledVector(airVelocity.clone().normalize(),-drag).addScaledVector(forward,thrust);
 if(s.onGround){force.y=Math.max(0,force.y);force.addScaledVector(airVelocity.clone().setY(0),-(s.brakes*.9+.025)*MASS)}
 s.velocity.addScaledVector(force,dt/MASS);
 // Aerodynamic control authority rises with dynamic pressure; pilot inputs alone command moments.
 const authority=clamp(q/450,0,1.35);
 const targetRates=new THREE.Vector3(c.pitch*1.05*authority,c.yaw*.72*authority,c.roll*1.35*authority);
 s.angularVelocity.lerp(targetRates,1-Math.exp(-dt*2.8));
 const dq=new THREE.Quaternion().setFromEuler(new THREE.Euler(s.angularVelocity.x*dt,s.angularVelocity.y*dt,s.angularVelocity.z*dt,'XYZ'));
 s.attitude.multiply(dq).normalize();
 s.position.addScaledVector(s.velocity,dt);
 if(s.position.y<=1.05){s.position.y=1.05;if(s.velocity.y<0)s.velocity.y=0;s.onGround=true}else s.onGround=false;
 if(s.onGround){const horizontal=Math.hypot(s.velocity.x,s.velocity.z);if(horizontal<.25)s.velocity.set(0,0,0)}
 return{airspeed,alpha,lift,drag,thrust,verticalSpeed:s.velocity.y,heading:(Math.atan2(-forward.x,-forward.z)*180/Math.PI+360)%360};
}

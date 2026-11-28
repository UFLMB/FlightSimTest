// Simplified C172S-style engine/electrical system model.
// Reference architecture: 24 V battery, 28 V / 60 A alternator.
// This is a training-simulator approximation, not a maintenance or flight-training device.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function createEngineState(){
 return {
  running:false,masterOn:false,magnetosOn:false,starter:false,alternatorOn:true,
  starterSeconds:0,rpm:0,fuelGallons:40,batteryCharge:1,busVoltage:0,
  oilPressure:0,oilTemperature:20,fuelFlow:0,alternatorAmps:0,batteryAmps:0,
 };
}
export function stepEngine(s,dt,controls={}){
 const throttle=clamp(controls.throttle??0,0,1);
 s.starter=!!controls.starter;
 const electricalAvailable=s.masterOn&&s.batteryCharge>0.015;
 const starterEngaged=s.starter&&electricalAvailable&&!s.running&&s.magnetosOn&&s.fuelGallons>0;
 if(starterEngaged){s.starterSeconds+=dt;s.rpm=210;if(s.starterSeconds>=1.15){s.running=true;s.rpm=650;s.starterSeconds=0}}
 else if(!s.running){s.starterSeconds=0}
 if(s.running&&(!s.magnetosOn||s.fuelGallons<=0)){s.running=false}
 const target=s.running?650+throttle*2050:0;
 s.rpm+=(target-s.rpm)*(1-Math.exp(-dt/(s.running ? .8 : .22)));
 if(s.rpm<8)s.rpm=0;
 const fuelFlow=s.running ? .65+throttle*9.7 : 0;
 s.fuelFlow=fuelFlow;
 s.fuelGallons=Math.max(0,s.fuelGallons-fuelFlow*dt/3600);
 const oilTarget=s.running?Math.min(90,22+s.rpm*.025):0;
 s.oilPressure+=(oilTarget-s.oilPressure)*(1-Math.exp(-dt/(s.running?2:.8)));
 const tempTarget=s.running?Math.min(118,72+throttle*27):20;
 s.oilTemperature+=(tempTarget-s.oilTemperature)*(1-Math.exp(-dt/(s.running?95:180)));
 const alternatorOnline=s.running&&s.alternatorOn&&s.rpm>900&&s.masterOn;
 s.busVoltage=alternatorOnline?28.2:electricalAvailable?24.0*s.batteryCharge:0;
 const loadAmps=(s.masterOn?4.5:0)+(s.starter&&!s.running?35:0);
 s.alternatorAmps=alternatorOnline?Math.min(60,loadAmps+Math.max(0,(1-s.batteryCharge)*12)):0;
 s.batteryAmps=alternatorOnline?Math.max(0,s.alternatorAmps-loadAmps):electricalAvailable?-loadAmps:0;
 if(alternatorOnline)s.batteryCharge=clamp(s.batteryCharge+Math.max(0,s.batteryAmps)*dt/(12.75*3600),0,1);
 else if(electricalAvailable)s.batteryCharge=clamp(s.batteryCharge-loadAmps*dt/(12.75*3600),0,1);
 return s;
}

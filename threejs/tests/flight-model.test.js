import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlightState, stepFlight } from '../src/flight-model.js';

test('pilot aileron input produces a roll response at flying airspeed', () => {
  const state=createFlightState();
  state.position.y=100;
  state.velocity.set(0,0,-42);
  state.controls.roll=1;
  for(let i=0;i<120;i++) stepFlight(state,1/120,{wind:new THREE.Vector3()});
  assert.ok(Math.abs(state.attitude.z)>0.01,'aircraft should respond to pilot roll input');
});

test('zero pilot control input does not command an automatic turn', () => {
  const state=createFlightState();
  state.position.y=100;
  state.velocity.set(0,0,-42);
  for(let i=0;i<120;i++) stepFlight(state,1/120,{wind:new THREE.Vector3()});
  assert.ok(Math.abs(state.attitude.z)<1e-8);
  assert.ok(Math.abs(state.attitude.y)<1e-8);
});

test('pilot throttle and flap controls are represented; C172S gear remains fixed', () => {
  const state=createFlightState();
  state.throttle=0.75;
  state.flaps=20;
  stepFlight(state,1/120,{wind:new THREE.Vector3()});
  assert.equal(state.rpm,0,'engine RPM is supplied by the separate engine system');
  assert.equal(state.flaps,20);
  assert.equal(state.gearDown,undefined);
});

test('flight state uses finite values through a short control sequence', () => {
  const state=createFlightState();
  state.position.y=80;
  state.velocity.set(0,0,-38);
  state.controls.pitch=.4;
  state.controls.roll=-.3;
  state.controls.yaw=.2;
  for(let i=0;i<600;i++) stepFlight(state,1/120,{wind:new THREE.Vector3(2,0,1)});
  assert.ok(Number.isFinite(state.position.length()));
  assert.ok(Number.isFinite(state.velocity.length()));
  assert.ok(Number.isFinite(state.attitude.length()));
});

import { createAircraft } from '../src/aircraft.js';

test('aircraft model exposes pilot-controlled surfaces and a fixed-gear C172 layout', () => {
  const aircraft=createAircraft();
  assert.ok(aircraft.userData.propeller);
  assert.equal(aircraft.userData.ailerons.length,2);
  assert.equal(aircraft.userData.flaps.length,2);
  assert.ok(aircraft.userData.elevator);
  assert.ok(aircraft.userData.rudder);
  assert.equal(aircraft.userData.yokes.length,2);
  assert.deepEqual(Object.keys(aircraft.userData.gauges).sort(),['AI','ALT','ASI','DG','TC','VSI']);
  for(const gauge of Object.values(aircraft.userData.gauges)){
    assert.equal(typeof gauge.userData.setValue,'function');
    gauge.userData.setValue(.5);
    assert.ok(Number.isFinite(gauge.userData.needle.rotation.z));
  }
  assert.ok(aircraft.getObjectByProperty('type','Mesh'));
});

test('C172-inspired airframe retains a high-wing single-engine trainer proportion', () => {
  const aircraft=createAircraft();
  aircraft.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(aircraft);
  const size=bounds.getSize(new THREE.Vector3());
  assert.ok(size.x>10.5,'wing span should be approximately 10.97 m');
  assert.ok(size.z>7.5,'overall length should be in the C172 class, not a short toy-like body');
});

import { createEngineState, stepEngine } from '../src/engine.js';

test('engine requires battery master, magnetos, fuel and a held starter command', () => {
  const engine=createEngineState();
  for(let i=0;i<180;i++) stepEngine(engine,1/120,{throttle:.08,starter:true});
  assert.equal(engine.running,false,'starter must not crank without electrical power and magnetos');
  engine.masterOn=true;engine.magnetosOn=true;
  for(let i=0;i<180;i++) stepEngine(engine,1/120,{throttle:.08,starter:true});
  assert.equal(engine.running,true,'engine should catch after sustained pilot starter input');
  assert.ok(engine.rpm>=650);
});

test('engine fuel consumption and alternator bus voltage follow engine state', () => {
  const engine=createEngineState();
  engine.masterOn=true;engine.magnetosOn=true;
  for(let i=0;i<180;i++) stepEngine(engine,1/120,{throttle:.45,starter:true});
  for(let i=0;i<600;i++) stepEngine(engine,1/120,{throttle:.45,starter:false});
  assert.ok(engine.fuelGallons<40,'running engine consumes fuel');
  assert.ok(engine.rpm>1500&&engine.rpm<=2700);
  assert.ok(engine.busVoltage>=24,'master supplies battery bus');
  assert.ok(engine.oilPressure>20,'running engine develops oil pressure');
  assert.ok(engine.fuelFlow>0);
});

test('magneto ignition is independent of battery master once the engine is running', () => {
  const engine=createEngineState();
  engine.masterOn=true;engine.magnetosOn=true;
  for(let i=0;i<180;i++) stepEngine(engine,1/120,{throttle:.2,starter:true});
  engine.masterOn=false;
  stepEngine(engine,1/120,{throttle:.2,starter:false});
  assert.equal(engine.running,true);
  assert.equal(engine.busVoltage,0);
});

import { flightClocks } from '../lib/relativity.mjs';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Test the actual production component, without a DOM or a WebGL mock.
const compiled = new URL('./.experience-check.cjs', import.meta.url);
const source = readFileSync(new URL('../components/Experience.jsx', import.meta.url), 'utf8');
writeFileSync(compiled, ts.transpileModule(source, {
  fileName: 'Experience.jsx',
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText);
const require = createRequire(import.meta.url);
const Experience = require(fileURLToPath(compiled)).default;
after(() => unlinkSync(compiled));

function experience(id = 'sun-earth') {
  const instance = new Experience({});
  instance.setState = update => Object.assign(instance.state, update);
  instance.later = () => 0;
  instance.sim = { mode: 'journey', routeId: id, elapsed: 0, prevE: 0, playing: false, pendingAt: 0, anchorE: 0, anchorW: 0, speed: 1, beta: .9999, legs: [], arrived: false, method: null, view: 'cine', speedsUsed: new Set([1]) };
  instance.state = { ...instance.state, routeId: id, mode: 'journey' };
  return instance;
}

test('hero is server-rendered and footer points to the supplied donation page', () => {
  const html = renderToStaticMarkup(React.createElement(Experience));
  assert.match(html, /BEGIN THE JOURNEY/);
  assert.match(html, /class="scene-layer"/);
  assert.ok(html.includes('src="/assets/light-mark.svg"'));
  assert.match(html, /https:\/\/buymeacoffee.com\/lighttakestime/);
  assert.doesNotMatch(html, /An independent interactive experience/);
  assert.doesNotMatch(html, /<x-dc|<sc-if|<sc-for/);
});

test('all route durations use distance divided by the speed of light', () => {
  for (const [id, distance] of [['earth-moon',384400], ['sun-earth',149597870.7], ['sun-mars',228e6], ['sun-jupiter',778.5e6]]) {
    assert.equal(experience(id).route().T, distance / 299792.458);
  }
});

test('playback catches up after a hidden tab without depending on frame count', () => {
  const e = experience();
  Object.assign(e.sim, { playing: true, anchorW: 1000, anchorE: 5, speed: 1 });
  assert.equal(e.getElapsed(61000), 65);
  e.sim.speed = 10;
  assert.equal(e.getElapsed(21000), 205);
  assert.equal(e.getElapsed(999999), e.route().T);
});

test('pause freezes time and changing speed preserves progress', () => {
  const e = experience();
  Object.assign(e.sim, { playing: true, anchorW: performance.now() - 1000, anchorE: 20 });
  e.setSpeed(10);
  assert.ok(e.sim.elapsed >= 21 && e.sim.elapsed < 21.1);
  assert.equal(e.sim.speed, 10);
  e.pause();
  assert.equal(e.getElapsed(performance.now() + 60000), e.sim.elapsed);
});

test('scrubbing is bounded and distinguishes skipping from natural arrival', () => {
  const e = experience();
  e.seek(-1, 'scrub'); assert.equal(e.sim.elapsed, 0);
  e.seek(Infinity, 'skip'); assert.equal(e.sim.elapsed, e.route().T);
  assert.equal(e.sim.arrived, true); assert.equal(e.sim.method, 'skip');
  e.seek(20, 'scrub'); assert.equal(e.sim.arrived, false);
  Object.assign(e.sim, { playing: true, anchorW: 0, anchorE: 0 });
  e.step(1e6);
  assert.equal(e.sim.arrived, true); assert.equal(e.sim.method, 'natural');
});

test('route changes and replay reset progress and schedule a fresh departure', () => {
  const e = experience();
  e.selectRoute('earth-moon'); e.dipA.fn();
  assert.equal(e.sim.routeId, 'earth-moon'); assert.equal(e.sim.elapsed, 0);
  assert.ok(e.sim.pendingAt > 0);
  e.seek(Infinity, 'skip'); e.restart(); e.dipA.fn();
  assert.equal(e.sim.arrived, false); assert.equal(e.sim.elapsed, 0);
});

test('every desktop/mobile arrival and details view renders, including fallback', () => {
  for (const id of ['earth-moon','sun-earth','sun-mars','sun-jupiter']) {
    for (const narrow of [false, true]) {
      const e = experience(id);
      e.seek(Infinity, 'skip');
      Object.assign(e.state, { narrow, panel: true, noGL: true });
      const html = renderToStaticMarkup(e.render());
      assert.match(html, /Journey details/);
      assert.match(html, /ARRIVED/);
      assert.match(html, /Simplified view/);
      assert.doesNotMatch(html, /var\(--earth-map\)/);
    }
  }
});

test('progress fires once per milestone, scrubbing cannot manufacture watched completions', () => {
  const e=experience(), events=[];
  e.emit=(name,detail)=>events.push({name,detail});
  e.play(1000);
  e.step(1000+e.route().T*510);
  e.step(1000+e.route().T*520);
  assert.deepEqual(events.filter(x=>x.name==='journey_progress').map(x=>x.detail.percent),[25,50]);
  e.seek(e.route().T * .96, 'scrub');
  e.step(performance.now()+60000);
  assert.equal(events.at(-1).detail.method,'scrub');
  assert.equal(events.filter(x=>x.name==='journey_progress').length,2);
});

test('controls fade in place, ignore tiny bounce, and wake up on return', () => {
  const e=experience();
  e.stageHeight=844; e.travelRange=4000; e.state.narrow=true;
  const el=e.controlsRef.current={inert:false};
  e.updateDepth(20,18); assert.equal(el.inert,false);
  e.updateDepth(40,26); assert.equal(el.inert,true);
  e.updateDepth(60,12); assert.equal(el.inert,true);
  e.state.idle=true;
  e.updateDepth(80,0); assert.equal(el.inert,false);
  assert.equal(e.state.idle,false);
});

test('audio recovers after interruption, a frozen clock, and a fresh manual toggle', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  global.document={hidden:false};
  t.after(()=>{delete global.document; delete global.window;});
  let created=0;
  class AC {
    state='running'; currentTime=1; sampleRate=12;
    constructor(){ created++; }
    createGain(){return {connect(){},gain:{setTargetAtTime(){},cancelScheduledValues(){}}};}
    createBiquadFilter(){return {connect(){},frequency:{},Q:{}};}
    createDelay(){return {connect(){},delayTime:{}};}
    createOscillator(){return {frequency:{},detune:{},connect(){},start(){}};}
    createBuffer(){return {getChannelData(){return new Float32Array(48);}};}
    createBufferSource(){return {connect(){},start(){}};}
    async suspend(){this.state='suspended';}
    async resume(){this.state='running';}
    async close(){this.state='closed';}
  }
  global.window={webkitAudioContext:AC};
  const e=experience();
  assert.ok(e.startSound());
  const first=e.ac;
  document.hidden=true; e.pauseAudio();
  assert.equal(first.state,'suspended');
  t.mock.timers.tick(1000); assert.equal(created,1);
  first.state='interrupted';
  document.hidden=false; e.restoreAudio();
  first.currentTime+=.5;
  t.mock.timers.tick(700); assert.equal(e.ac,first);
  e.pauseAudio(); e.restoreAudio();
  t.mock.timers.tick(700);
  assert.equal(first.state,'closed'); assert.equal(created,2);
  t.mock.timers.tick(800);
  assert.equal(e.retryAudio,true);
  e.restoreAudio(true); assert.equal(created,3);
  const old=e.ac;
  e.stopSound(); e.startSound();
  assert.equal(old.state,'closed'); assert.equal(created,4);
  e.ac.currentTime+=.5;
  t.mock.timers.tick(950);
  assert.equal(e.ac.state,'running');
  e.stopSound(); t.mock.timers.tick(500); e.restoreAudio();
  assert.equal(e.ac,null);assert.equal(created,4);
});

test('switching cameras preserves a paused journey and shares the selected route and ride', () => {
  const e = experience('sun-mars');
  e.seek(42,'scrub');
  for (const view of ['ride','cine','overview','ride']) {
    e.setView(view);
    e.dipA.fn();
    assert.equal(e.sim.elapsed,42);
    assert.equal(e.sim.playing,false);
    assert.equal(e.state.view,view);
    const link = new URL(e.shareUrl());
    assert.equal(link.searchParams.get('route'),'sun-mars');
    assert.equal(link.searchParams.get('view'),view === 'ride' ? 'ride' : null);
  }
});

test('only the journey exposes the first-person button and time dilation link', () => {
  const home = renderToStaticMarkup(React.createElement(Experience));
  assert.doesNotMatch(home,/Ride the light|href="\/time-dilation"|Spacecraft clocks/);
  const e = experience();
  assert.match(renderToStaticMarkup(e.render()),/Ride the light/);
  e.state.panel = true;
  assert.match(renderToStaticMarkup(e.render()),/href="\/time-dilation"/);
});

test('both flight clocks measure the same route and arrival at the selected pace', () => {
  for (const [id,earth,ship,shipText] of [
    ['earth-moon',1.282349,.018135,'18 ms'],
    ['sun-earth',499.054689,7.057523,'7.06 s'],
    ['sun-mars',760.602197,10.756271,'10.76 s'],
    ['sun-jupiter',2597.056187,36.727003,'36.73 s']
  ]) {
    const e=experience(id);
    e.setSpeed(100);
    e.setView('ride'); e.dipA.fn();
    assert.equal(e.sim.speed,1);
    assert.equal(e.state.clock,'ship');
    e.play(1000);
    assert.ok(Math.abs(e.getElapsed(1000+ship*500)/e.route().T-.5)<.00001);
    e.seek(e.route().T/2,'scrub');
    const before=e.sim.elapsed;
    e.pause();
    e.setClock('earth');
    assert.ok(e.sim.elapsed>=before);
    const paused=e.sim.elapsed;
    e.setClock('ship');
    assert.equal(e.sim.elapsed,paused);
    e.setClock('earth');
    e.seek(0,'scrub');
    e.play(1000);
    assert.ok(Math.abs(e.getElapsed(1000+earth*500)/e.route().T-.5)<.000001);
    e.step(1000+earth*1000+1);
    assert.ok(e.sim.arrived);
    const html = renderToStaticMarkup(e.render());
    assert.ok(html.includes(shipText + ' on board'));
    assert.match(html,/Replay in onboard time/);
  }
});

test('changing clock or leaving first person reanchors live playback without a jump', t => {
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const e=experience();
  e.setView('ride'); e.dipA.fn();
  e.play(now);
  now+=2000;
  const before=e.getElapsed(now);
  assert.ok(before>141 && before<142);
  e.setClock('earth');
  assert.equal(e.getElapsed(now),before);
  now+=1000;
  assert.ok(Math.abs(e.getElapsed(now)-before-.9999)<1e-8);
  e.setView('cine'); e.dipA.fn();
  assert.ok(Math.abs(e.getElapsed(now+1000)-before-1.9999)<1e-8);
});

test('starting from a scrolled homepage brings the playback controls back into view', () => {
  const e=experience();
  e.sim.mode='hero';
  let aligned;
  e.sectionRef.current={scrollIntoView:options=>{aligned=options;}};
  e.begin();
  assert.deepEqual(aligned,{block:'start',behavior:'instant'});
  assert.equal(e.sim.mode,'intro');
});

test('first person swaps controls, shares the chosen percentage and restores the pulse multiplier', () => {
  for (const narrow of [true,false]) {
    const e=experience();
    e.state.narrow=narrow;
    e.setSpeed(10);
    e.setView('ride'); e.dipA.fn();
    e.setCruise(.9);
    e.setCruise(1);
    e.setSpeed(100);
    assert.equal(e.sim.speed,1);
    const html=renderToStaticMarkup(e.render());
    assert.doesNotMatch(html,/aria-label="Playback speed"/);
    assert.match(html,/aria-pressed="true">90%/);
    for (const label of ['50%','90%','99%','99.99%']) assert.ok(html.includes('>'+label+'<'));
    assert.ok(html.includes('1 s on board ≈ 2.29 s on Earth'));
    assert.equal(new URL(e.shareUrl()).searchParams.get('pct'),'90');
    e.setView('overview'); e.dipA.fn();
    assert.equal(e.sim.speed,10);
    assert.equal(new URL(e.shareUrl()).searchParams.has('pct'),false);
    assert.match(renderToStaticMarkup(e.render()),/aria-label="Playback speed"/);
  }
});

test('speed changes preserve elapsed clocks and position, including after a rewind', t => {
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const e=experience();
  e.setView('ride'); e.dipA.fn();
  e.setCruise(.5);
  e.setClock('earth');
  e.play(now);
  now+=20000;
  e.setCruise(.9);
  const read=()=>flightClocks(e.sim.elapsed,e.sim.beta,e.sim.legs);
  assert.equal(e.getElapsed(now),10);
  assert.deepEqual(read(),flightClocks(10,.5));
  now+=10000;
  e.pause();
  assert.equal(e.sim.elapsed,19);
  const before=read();
  assert.equal(before.earth,30);
  assert.ok(Math.abs(before.ship-20*Math.sqrt(.75)-10*Math.sqrt(.19))<1e-9);
  e.setCruise(.99);
  assert.deepEqual(read(),before);
  e.seek(5,'scrub');
  assert.deepEqual(read(),flightClocks(5,.5));
  e.seek(e.route().T,'skip');
  assert.match(renderToStaticMarkup(e.render()),/VARIED SPEED/);
  e.setCruise(.9);
  assert.deepEqual(read(),flightClocks(e.route().T,.9));
  assert.doesNotMatch(renderToStaticMarkup(e.render()),/VARIED SPEED/);
  e.restart(); e.dipA.fn();
  assert.equal(e.sim.beta,.9);
  assert.deepEqual(read(),{earth:0,ship:0});
});

test('real journey controls send exactly one GA event per change and keep the previous speed', async t=>{
  const {createAnalytics}=await import('../lib/analytics.mjs');
  const win=global.window=Object.assign(new EventTarget(),{
    location:{origin:'https://lighttakestime.com',pathname:'/'},scrollY:0,innerHeight:500
  });
  t.after(()=>{delete global.window;});
  const doc=Object.assign(new EventTarget(),{
    documentElement:{scrollHeight:1500},createElement:()=>({}),head:{appendChild:()=>{}}
  });
  const a=createAnalytics(win,doc);
  const e=experience();
  e.setSpeed(10);
  assert.equal(win.dataLayer,undefined);
  a.start();
  e.setView('ride','camera_button');e.dipA.fn();
  e.setCruise(.9);e.setCruise(.9);
  e.setClock('earth');e.setClock('earth');
  e.play(1000);
  e.step(2000);
  e.seek(e.route().T,'skip');
  e.setCruise(.99);
  e.setClock('ship','arrival');
  e.setView('cine','camera_button');e.dipA.fn();
  const hits=win.dataLayer.slice(3);
  assert.deepEqual(hits.map(e=>e[1]),['view_changed','ride_entered','ride_speed_changed','ride_clock_changed',
    'journey_started','arrival_reached','ride_speed_changed','ride_replay','ride_exited','view_changed']);
  assert.equal(hits[1][2].interaction_source,'camera_button');
  assert.equal(hits[2][2].previous_ship_speed,'99.99%');
  assert.equal(hits[4][2].ride_clock,'earth');
  assert.equal(hits[5][2].arrival_method,'skip');
  assert.equal(hits[6][2].journey_stage,'arrived');
  assert.equal(hits[7][2].ride_clock,'ship');
  assert.ok(hits.slice(0,-1).every(h=>!h[2].playback_speed && h[2].view_mode==='ride'));
  assert.equal(hits.at(-1)[2].playback_speed,'10x');
  a.stop();
  e.setView('ride');e.dipA.fn();e.setCruise(.5);
  assert.equal(win.dataLayer.length,hits.length+3);
});

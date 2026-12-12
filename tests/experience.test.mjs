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
  instance.sim = { mode: 'journey', routeId: id, elapsed: 0, prevE: 0, playing: false, pendingAt: 0, anchorE: 0, anchorW: 0, speed: 1, arrived: false, method: null, view: 'cine', speedsUsed: new Set([1]) };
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

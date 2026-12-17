import { flightClocks, flightProgressRate, CRUISE_SPEEDS } from '../lib/relativity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { apparentAngle, clockRate, compareClocks, MAX_BETA } from '../lib/relativity.mjs';

const near = (x, y) => assert.ok(Math.abs(x-y) < 1e-10, x + ' ≠ ' + y);
test('equal clocks at rest, six ship years at 80%, and no photon frame', () => {
  assert.deepEqual(compareClocks(0), {earth:10, ship:10, gamma:1, distance:0});
  near(compareClocks(.8).ship,6);
  near(compareClocks(.8,5).distance,4);
  near(compareClocks(.8,5).ship,3);
  near(compareClocks(MAX_BETA).ship, .1414178206592);
  for(const v of [-1,1,1.1,NaN]) assert.throws(()=>compareClocks(v),RangeError);
});
test('aberration preserves the poles and moves a broadside star to 8.1 degrees at 99%',()=>{
  near(apparentAngle(Math.PI/2,.99)*180/Math.PI,8.109614455994);
  for (const v of [0,.5,.8,.99,MAX_BETA]) {
    near(apparentAngle(0,v),0);
    near(apparentAngle(Math.PI,v),Math.PI);
    for(const theta of [.1,.5,1.4,Math.PI/2,2.2,3.1]){
      const mu=Math.cos(theta);
      near(Math.cos(apparentAngle(theta,v)),(mu+v)/(1+v*mu));
    }
  }
});
test('increasing speed reduces elapsed ship time and forward angles',()=>{
  let rate=1, angle=Math.PI/2;
  for(let i=1;i<=9999;i++){
    const b=i/10000;
    assert.ok(clockRate(b)<rate && apparentAngle(Math.PI/2,b)<angle);
    rate=clockRate(b);
    angle=apparentAngle(Math.PI/2,b);
  }
  assert.ok(rate>0 && angle>0);
});

test('each selectable speed gives consistent Earth and proper time in either playback clock', () => {
  for (const beta of CRUISE_SPEEDS) {
    const times = flightClocks(100, beta);
    assert.ok(Math.abs(times.earth - 100 / beta) < 1e-10);
    assert.ok(Math.abs(times.ship - times.earth * Math.sqrt(1 - beta**2)) < 1e-10);
    for (const clock of ['earth', 'ship']) {
      assert.ok(Math.abs(times[clock] * flightProgressRate(clock, beta) - 100) < 1e-9);
    }
  }
});

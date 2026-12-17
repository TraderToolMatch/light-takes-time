import { CRUISE_SPEEDS } from '../lib/relativity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ridePose } from '../lib/ride.js';
import { createEngine } from '../lib/scene.js';

const asset = path => readFileSync(new URL('../public' + path, import.meta.url));
const catalogue = JSON.parse(readFileSync(new URL('../data/stars.json', import.meta.url)));
for (const mobile of [false, true]) {
  const name = mobile ? 'phone' : 'desktop';
  test(name + ' catalogue retains the original coordinates and colours', () => {
    const bytes = asset(mobile ? '/stars-mobile.bin' : '/stars.bin');
    const expected = mobile ? catalogue.filter(row => row[2] <= 6.5) : catalogue;
    assert.equal(bytes.length, expected.length * 6);
    expected.forEach((star, i) => {
      const n = i * 6;
      assert.deepEqual([bytes.readUInt16LE(n)/100, bytes.readInt16LE(n+2)/100,
        bytes.readInt8(n+4)/10, bytes.readInt8(n+5)/10], star);
    });
  });
}

// Use Three's real geometry, cameras, materials and matrices. Substitute only
// the browser surfaces and GPU so these checks can also run on a CI worker.
function element() {
  return {
    style:{}, children:[], appendChild(child){ this.children.push(child); },
    addEventListener(){}, removeEventListener(){}, setAttribute(){}, remove(){},
    getContext(){ return {createRadialGradient:()=>({addColorStop(){}}), fillRect(){}}; }
  };
}
for (const [width, height] of [[320,568],[390,844],[844,390],[768,1024],[1440,900]]) {
  test('scene calculations at ' + width + '×' + height + ' for all three views and all routes', async t => {
    const mobile = Math.min(width, height) < 600;
    const narrow = width < 900 || width / height < 0.85 || height < 560;
    global.window = { innerWidth:width, innerHeight:height, devicePixelRatio:3 };
    global.document = { createElement:element };
    t.after(() => { delete global.window; delete global.document; });
    let count = 0, resizeCount = 0, position, cataloguePath, stars, ratio, sky, spin, visible, uniforms;
    t.mock.method(global, 'fetch', async path => {
      cataloguePath = path;
      const data = asset(path);
      return {ok:true, arrayBuffer: async () => Uint8Array.from(data).buffer};
    });
    class Renderer {
      domElement = element();
      capabilities = { getMaxAnisotropy:()=>8 };
      getContext(){ return {}; }
      setClearColor(){} setSize(){ resizeCount++; } dispose(){} forceContextLoss(){}
      setPixelRatio(value){ratio = value;}
      render(scene, camera){
        position = camera.position.toArray();
        scene.updateMatrixWorld();
        assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
        assert.ok(camera.matrixWorldInverse.elements.every(Number.isFinite));
        const view = new THREE.Frustum().setFromProjectionMatrix(
          new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        visible = false;
        scene.traverseVisible(obj => {
          if (obj.parent?.name === 'Ride the light') uniforms = obj.material.uniforms;
          if (obj.material?.uniforms?.dayMap) {
            spin = obj.rotation.y;
            visible = view.intersectsObject(obj);
          }
          if (obj.isPoints && obj.geometry.attributes.color) sky = obj.parent.quaternion.clone();
          assert.ok(obj.matrixWorld.elements.every(Number.isFinite));
          if (obj.isPoints && obj.geometry.attributes.color) stars = obj.geometry.attributes.position.count;
        });
        count++;
      }
    }
    class Loader {
      load(path, loaded){
        assert.ok(path.startsWith(mobile ? '/tex/mobile/' : '/tex/') || path === '/tex/milky-way.webp');
        assert.equal(asset(path).toString('ascii', 8, 12), 'WEBP');
        loaded(new THREE.Texture());
      }
    }
    const engine = createEngine({...THREE, WebGLRenderer:Renderer, TextureLoader:Loader}, element(), element());
    t.after(() => engine.dispose());
    await new Promise(resolve => setImmediate(resolve));
    engine.setNarrow(narrow);
    engine.resize(width,height);
    engine.frame(16, {p:0});
    if (narrow) assert.equal(engine.heroEarth(), null);
    else assert.ok(Object.values(engine.heroEarth()).every(Number.isFinite));
    assert.ok(width * height * ratio ** 2 <= (mobile ? 1600000 : 5000000) + 1);
    assert.equal(cataloguePath, mobile ? '/stars-mobile.bin' : '/stars.bin');
    assert.equal(stars, mobile ? 9412 : 28424);
    engine.setMode('journey');
    for (const [from,to,km] of [['earth','moon',384400], ['sun','earth',149597870.7], ['sun','mars',228e6], ['sun','jupiter',778.5e6]]) {
      engine.setRoute({from,to,km,fromName:from,toName:to,milestones:[['Midpoint',km/2]]});
      for (const view of ['cine','overview','ride']) {
        engine.setView(view);
        engine.cut();
        for (const p of [0,.001,.5,.999,1]) {
          engine.frame(16*(count+1),{p,playing:p<1,arrived:p===1,method:'natural',arriveAt:count*16});
        }
      }
    }
    assert.equal(count,61);
    engine.frame(995, {p:.4, playing:true});
    const moving = uniforms.phase.value;
    engine.frame(1010, {p:.4, playing:false});
    assert.equal(uniforms.phase.value, moving);
    engine.frame(1020, {p:.4, playing:true});
    assert.ok(uniforms.phase.value > moving);
    engine.setReduced(true);
    engine.frame(1040, {p:.4, playing:true});
    assert.equal(uniforms.strength.value, 0);
    engine.setReduced(false);
    const sizes = resizeCount;
    engine.resize(width, height);
    assert.equal(resizeCount, sizes, 'unchanged viewport should not clear the canvas');
    engine.resize(width, height, height - 42);
    engine.resize(width, height);
    assert.equal(resizeCount, sizes, 'toolbar changes must not clear the canvas');
    engine.setScroll(0.5, true);
    engine.frame(1050, {p:0.5});
    assert.ok(!visible, 'scrolling must keep the active Jupiter route');
    const onRoute = position;
    engine.setScroll(1, true);
    engine.frame(1058, {p:0.5});
    assert.ok(!visible && Math.abs(position[0] - onRoute[0]) < 0.1, 'keep the same camera past the footer');
    engine.setScroll(0, false);
    engine.frame(1066, {p:0.5});
    assert.ok(!visible, 'return to the selected Sun to Jupiter route');

    for (const view of ['cine', 'overview', 'ride']) {
      engine.setView(view);
      engine.cut();
      engine.frame(1070, {p:0.5});
      engine.setScroll(0.9, true);
      engine.frame(1074, {p:0.51});
      assert.ok(!visible, view + ' should stay on the selected route');
      engine.setScroll(0, false);
    }
    engine.setMode('hero');
    engine.cut();
    engine.frame(1082, {p:0});
    const opening = {spin, sky};
    let now = 1082;
    const scroll = (progress, frames = 100) => {
      engine.setScroll(progress, progress > 0.15);
      for (let i=0; i<frames; i++) engine.frame(now += 16, {p:0});
    };
    scroll(0.5, 1);
    assert.ok(spin > opening.spin && spin < opening.spin + 0.5, 'smooth the first frame of a fast swipe');
    scroll(0.5);
    assert.ok(visible && spin > opening.spin + 2, 'Earth rotates through the middle of the article');
    const middle = sky;
    assert.ok(middle.angleTo(opening.sky) > 0.25);
    scroll(0.67);
    assert.ok(visible, 'Earth stays until the last third');
    scroll(1.2);
    assert.ok(!visible && sky.angleTo(middle) > 0.7, 'sweep across the galaxy beyond Earth');
    scroll(-0.2);
    assert.ok(visible && Math.abs(spin - opening.spin) < 0.06);
    assert.ok(sky.angleTo(opening.sky) < 0.001, 'reverse the sky when scrolling up');

    engine.setReduced(true);
    engine.frame(now += 16, {p:0});
    const still = {position, sky, spin};
    scroll(1);
    assert.deepEqual({position, sky, spin}, still, 'honor reduced motion');
  });
}

test('the first-person destination grows, the projection stays finite and motion eases at arrival', () => {
  for (const aspect of [.4,1,2.2]) {
    let previous = 0;
    for (let i=0; i<=100; i++) {
      const pose = ridePose(i/100,aspect,i,false);
      assert.ok(pose.radius > previous);
      assert.ok(pose.bend > 0 && pose.bend < 1);
      previous = pose.radius;
    }
    assert.equal(ridePose(1,aspect,8,false).strength,0);
    assert.deepEqual(ridePose(.4,aspect,8,true),ridePose(.4,aspect,25,true));
  }
});

test('faster rides tighten the same sky and strengthen the trails without moving the destination', () => {
  for (const aspect of [.4,1,2.2]) {
    const poses = CRUISE_SPEEDS.map(beta => ridePose(.5,aspect,5,false,beta));
    for (let i=1; i<poses.length; i++) {
      const a=poses[i-1], b=poses[i];
      assert.ok(a.bend < b.bend && b.bend < 1);
      assert.ok(a.warp < b.warp && a.strength < b.strength);
      assert.equal(a.radius,b.radius);
      assert.equal(ridePose(.5,aspect,5,true,CRUISE_SPEEDS[i]).strength,0);
    }
  }
});

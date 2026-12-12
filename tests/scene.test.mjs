import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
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
  test('scene calculations at ' + width + '×' + height + ' for both views and all routes', async t => {
    const mobile = Math.min(width, height) < 600;
    const narrow = width < 900 || width / height < 0.85 || height < 560;
    global.window = { innerWidth:width, innerHeight:height, devicePixelRatio:3 };
    global.document = { createElement:element };
    t.after(() => { delete global.window; delete global.document; });
    let count = 0, resizeCount = 0, position, cataloguePath, stars, ratio;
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
        scene.traverseVisible(obj => {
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
    assert.ok(Object.values(engine.heroEarth()).every(Number.isFinite));
    assert.ok(width * height * ratio ** 2 <= (mobile ? 1600000 : 5000000) + 1);
    assert.equal(cataloguePath, mobile ? '/stars-mobile.bin' : '/stars.bin');
    assert.equal(stars, mobile ? 9412 : 28424);
    engine.setMode('journey');
    for (const [from,to,km] of [['earth','moon',384400], ['sun','earth',149597870.7], ['sun','mars',228e6], ['sun','jupiter',778.5e6]]) {
      engine.setRoute({from,to,km,fromName:from,toName:to,milestones:[['Midpoint',km/2]]});
      for (const view of ['cine','overview']) {
        engine.setView(view);
        engine.cut();
        for (const p of [0,.001,.5,.999,1]) {
          engine.frame(16*(count+1),{p,arrived:p===1,method:'natural',arriveAt:count*16});
        }
      }
    }
    assert.equal(count,41);
    const sizes = resizeCount;
    engine.resize(width, height);
    assert.equal(resizeCount, sizes, 'unchanged viewport should not clear the canvas');
    engine.setMode('hero');
    engine.setReduced(true);
    engine.setNativeScroll(true);
    engine.frame(700, {p:0});
    const atTop = position;
    engine.setScroll(200);
    engine.frame(716, {p:0});
    assert.deepEqual(position, atTop, 'native scroll must not move the camera a second time');
    assert.equal(engine.heroEarth(), null);
    engine.setNativeScroll(false);
    engine.setScroll(200);
    engine.frame(732, {p:0});
    assert.notDeepEqual(position, atTop, 'desktop should still use the camera to scroll');
  });
}

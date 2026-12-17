import { apparentAngle, CRUISE_BETA } from './relativity.mjs';

// A cinematic camera effect. The angular transform acts on incoming sky
// directions only. The geometry of the planet and the route clock stay separate.
export const skyProjection = `
uniform float bend;
vec4 projectSky(vec4 mv) {
  if (bend <= 0.0) return projectionMatrix * mv;
  vec3 d = normalize(mv.xyz);
  // Forward is -Z. Relativistic aberration for a finite, sub-light camera.
  vec3 apparent = vec3(sqrt(1.0-bend*bend)*d.xy, d.z-bend)/(1.0-bend*d.z);
  return projectionMatrix * vec4(apparent * 8000.0,1.0);
}`;

export function ridePose(progress, aspect, phase, reduced, beta = CRUISE_BETA) {
  const p = Math.max(0, Math.min(1, progress));
  const size = Math.min(1, aspect);
  const approach = Math.pow(p, 4);
  const envelope = 1 - approach * approach;
  // Ease the apparent opening angle in from a wide sky. Progress and the
  // visual phase are independent of device refresh rate.
  const wind = reduced ? 0 : phase;
  const launch = reduced ? 1 : 1 - Math.exp(-wind * 1.15);
  const angle = size * (.039 + .064 * p + .23 * approach * approach);
  // Aberration scales every sky direction's tan(theta/2) by the same
  // factor. Display a fraction of that log compression (rapidity) so
  // even a 99.99% sky remains visible. Portrait needs less magnification.
  const raw = Math.tan(apparentAngle(Math.PI/2, beta)/2);
  const scale = raw ** (.28 + .13 * (1-size));
  const warp = Math.atanh(beta) / Math.atanh(CRUISE_BETA);
  return {
    bend: (1 - scale*scale) / (1 + scale*scale), radius: angle,
    warp,
    // Frame the galactic band across the viewport at low speeds, easing
    // towards the galactic pole as the forward sky tightens into a ring.
    tilt: -1.16 + .84 * warp**4 + .08*Math.sin(.19*wind),
    roll: -.68 + .18*Math.sin(.12*wind) + (reduced ? 0 : .82*p),
    strength: reduced ? 0 : envelope * warp * (.25 + .75 * launch)
  };
}

// A single indexed mesh of curved, tapered trails. The GPU projects slices
// at increasing depths. No per-particle allocation or CPU updates per frame.
const flowVertex = `
attribute vec4 seed;
uniform float phase, strength, warp, pixel, shortAxis;
varying vec3 tint;
varying vec2 section;
void main(){
  float along = position.x;
  float life = fract(seed.x + phase*(.18+.23*seed.y));
  float z = 1.08-life + (1.-along) * (.04+.13*seed.z)*warp;
  float r = (.048+.16*seed.w)/z;
  float a = 6.2831853*seed.z + warp * (.65 + .22*sin(.24*phase)) * r/(.6+r)
            + .09*sin(.32*phase+seed.z*12.0);
  vec2 dir = vec2(cos(a),sin(a));
  float w = (1.+seed.y*1.35) * pixel * (.6+.62*r);
  vec2 q = dir * (r*shortAxis) + vec2(-dir.y,dir.x)*position.y*w;
  float fade = smoothstep(.02,.38,life)*(1.-smoothstep(.88,1.,life));
  section = vec2(along,position.y);
  vec3 cool = mix(vec3(.24,.54,1.),vec3(.75,.91,1.),seed.w);
  tint = mix(cool,vec3(1.,.68,.37),step(.79,seed.y))
       * (.34+.68*seed.y)*strength*fade*smoothstep(.06,.35,r);
  gl_Position = projectionMatrix*vec4(q*1500.,-1500.,1.);
}`;
const flowFragment = `
varying vec3 tint;
varying vec2 section;
void main(){
  float centre = exp(-5.*section.y*section.y);
  float fade = section.x * smoothstep(0.,.16,1.-section.x);
  gl_FragColor = vec4(tint*centre*fade,1.);
}`;

// Swept sheets of faint light give the fly-through depth. Each ribbon
// spans a twisting arc at a different radius and drifts with the flight.
const arcVertex = `
attribute vec4 seed;
uniform float phase, strength, shortAxis;
varying vec3 tint;
varying vec2 section;
void main(){
  float t = position.x;
  float base = seed.x*6.2831853;
  float a = base + (t-.5)*(1.2+seed.w*2.7) + .13*sin(phase*.21+base);
  float offset = .07*sin(a*2.+phase*.26) + .06*sin(a*3.-phase*.19+seed.y);
  float width = mix(.003,.121,seed.z*seed.z);
  float radius = .22 + .48*seed.y + offset + .065*sin(phase*.43+base) + width*position.y;
  vec2 q = vec2(cos(a),sin(a)) * radius;
  q += vec2(.07*sin(phase*.21),.055*cos(phase*.24)) - vec2(.08,.05);
  q *= shortAxis;
  section=vec2(t,position.y);
  tint = mix(vec3(.19,.46,.91),vec3(.98,.54,.24),smoothstep(.24,.89,cos(a-2.6)))
       *strength*(.058+.14*(1.-seed.z));
  gl_Position=projectionMatrix*vec4(q*2400.,-2400.,1.);
}`;
const arcFragment = `
varying vec3 tint;
varying vec2 section;
void main(){
  float x=section.y;
  float light=(.77*exp(-5.*x*x)+.23*exp(-72.*x*x))*sin(3.141593*section.x);
  gl_FragColor=vec4(tint*light,1.);
}`;

export function createRide(THREE, phone) {
  const group = new THREE.Group();
  group.name = 'Ride the light';
  const uniforms = { phase:{value:0}, warp:{value:0}, strength:{value:0}, shortAxis:{value:1}, pixel:{value:1} };
  let s = 37;
  const random = () => (s = s * 16807 % 2147483647)/2147483647;
  function addStrips(count, steps, vertexShader, fragmentShader) {
    const geometry = new THREE.InstancedBufferGeometry();
    const positions=[], indices=[];
    for (let k=0;k<=steps;k++) {
      positions.push(k/steps,-1,0,k/steps,1,0);
      const n = k*2;
      if (k) indices.push(n-2,n-1,n,n-1,n+1,n);
    }
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    const seeds = Float32Array.from({length:count*4},random);
    geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
    geometry.instanceCount=count;
    const mesh = new THREE.Mesh(geometry,new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, transparent:true, depthWrite:false,
      blending:THREE.AdditiveBlending, side:THREE.DoubleSide, forceSinglePass:true
    }));
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  addStrips(phone ? 540 : 1150, 5, flowVertex, flowFragment);
  addStrips(phone ? 37 : 56, 76, arcVertex, arcFragment);
  return { group, uniforms };
}

"use client";
import React from "react";

import { CRUISE_BETA, CRUISE_SPEEDS, clockRate, flightClocks, flightProgressRate } from '../lib/relativity.mjs';
import distances from '../lib/distances.json';
const C_KMS = distances.speed;
const NAME = { sun: 'Sun', earth: 'Earth', moon: 'Moon', mars: 'Mars', jupiter: 'Jupiter' };
const byId = Object.fromEntries(distances.routes.map(r => [r.id, r]));
const EARTH_KM = byId['sun-earth'].km;
const ROUTES = [
  { ...byId['earth-moon'], trueScale: true, tag: 'A quick demonstration', milestones: [],
    note: 'Average Earth–Moon distance (the semi-major axis of the Moon’s orbit). It varies from about 363,000 to 406,000 km.' },
  { ...byId['sun-earth'], tag: 'The signature journey', milestones: [['Mercury', 57.9e6], ['Venus', 108.2e6]],
    note: 'One astronomical unit, the average Earth–Sun distance. Over a year it varies from about 147.1 to 152.1 million km.' },
  { ...byId['sun-mars'], tag: 'Past Earth’s orbit', milestones: [['Mercury', 57.9e6], ['Venus', 108.2e6], ['Earth', EARTH_KM]],
    note: 'Mars’s average distance from the Sun. It varies from about 206.7 to 249.3 million km.' },
  { ...byId['sun-jupiter'], tag: 'The long way out', milestones: [['Earth', EARTH_KM], ['Mars', 228.0e6]],
    note: 'Jupiter’s average distance from the Sun. It varies from about 740.6 to 816.4 million km.' }
];
ROUTES.forEach(r => { r.T = r.km / C_KMS; r.fromName = NAME[r.from]; r.toName = NAME[r.to]; r.label = r.fromName + ' → ' + r.toName; });
const routeById = id => ROUTES.find(r => r.id === id) || ROUTES[1];

function durShort(s) { if (s < 10) return s.toFixed(2) + ' s'; const t = Math.round(s), m = Math.floor(t / 60), r = t - m * 60; return m ? m + ' min ' + r + ' s' : r + ' s'; }
function durLong(s) { if (s < 10) return s.toFixed(2) + ' s'; const u = Math.round(s * 10) / 10, m = Math.floor(u / 60), r = u - m * 60; return (m ? m + ' min ' : '') + r.toFixed(1) + ' s'; }
function clk(u) { const tot = u / 10, m = Math.floor(tot / 60), s = tot - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
const km = v => Math.round(v).toLocaleString('en-US') + ' km';

const percent = beta => Math.round(beta * 10000) / 100;
const clockRatio = beta => (1 / clockRate(beta)).toFixed(2);

const journeyStage = s => s.arrived ? 'arrived' : s.playing ? 'playing' : s.elapsed > 0 ? 'paused' : 'ready';

function CruiseSpeeds({beta, choose}) {
  return <div className="cruise-speeds" role="group" aria-label="Percentage of light speed">
    {CRUISE_SPEEDS.map(speed => <button key={speed} type="button"
      aria-pressed={beta === speed} onClick={() => choose(speed)}>
      {percent(speed)}%
    </button>)}
  </div>;
}

function flightTime(seconds, total = seconds) {
  if (total < 1) return Math.round(seconds * 1000) + ' ms';
  if (total < 60) return seconds.toFixed(2) + ' s';
  const ticks = Math.round(seconds * 100);
  return Math.floor(ticks / 6000) + ':' + (ticks % 6000 / 100).toFixed(2).padStart(5,'0');
}
function flightSummary(r, {beta, legs}) {
  const t = flightClocks(r.T, beta, legs);
  const minutes = Math.floor(Math.round(t.earth * 100) / 6000);
  const earth = (minutes ? minutes + ' min ' : '') + (Math.round(t.earth * 100) % 6000 / 100).toFixed(2) + ' s';
  return flightTime(t.ship) + ' on board\n' + earth + ' on Earth';
}

function FlightClocks({elapsed, total, clock, select, beta, legs}) {
  const times = flightClocks(elapsed, beta, legs), end = flightClocks(total, beta, legs);
  return <section className="flight-timing" aria-label="Spacecraft clocks">
    <div className="flight-heading">Ship at {percent(beta)}% of light speed</div>
    <div className="flight-clocks" role="group" aria-label="Choose the clock that sets the playback pace">
      {['earth','ship'].map(id => {
        const label = id === 'earth' ? 'Earth time' : 'On board';
        return <button key={id} type="button" aria-pressed={clock === id}
          aria-label={id === 'earth' ? 'Use Earth time' : 'Use onboard time'}
          aria-describedby={'clock-' + id} onClick={() => select(id)}>
          <span>{label}</span>
          <strong id={'clock-' + id}>{flightTime(times[id],end[id])}</strong>
        </button>;
      })}
    </div>
    <div className="flight-ratio" aria-live="polite">1 s on board ≈ {clockRatio(beta)} s on Earth</div>
    <small>Choose a clock to set the pace</small>
  </section>;
}

function RideIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true">
    <path d="M2 14C4 3 19 1 22 10M2 17c7 7 19 2 20-4M7 13a5 5 0 0 1 9-4m1 3a5 5 0 0 1-8 4"/>
    <path d="M12 9l.9 2.1L15 12l-2.1.9L12 15l-.9-2.1L9 12l2.1-.9z" fill="currentColor" stroke="none"/>
  </svg>;
}

function buildMoments(r) {
  const at = d => d / C_KMS, far = d => Math.round((r.km - d) / 1e6);
  if (r.id === 'sun-earth') return [
    { at: 3, text: 'This glowing pulse stands in for sunlight leaving the Sun.' },
    { at: 30, text: 'You are watching distance become time.' },
    { at: at(57.9e6), text: 'Light reaches Mercury’s average distance from the Sun ' + durShort(at(57.9e6)) + ' after leaving.' },
    { at: at(108.2e6), text: durShort(at(108.2e6)) + ' in: Venus’s average distance. Earth is still ' + far(108.2e6) + ' million km away.' },
    { at: r.T - 30, text: 'Thirty seconds to go. Earth is about ' + Math.round(30 * C_KMS / 1e6) + ' million km ahead.' }
  ];
  if (r.id === 'sun-mars') return [
    { at: 3, text: 'This glowing pulse stands in for sunlight leaving the Sun.' },
    { at: 30, text: 'Even at the speed of light, this journey takes more than twelve minutes.' },
    { at: at(EARTH_KM), text: 'Light has crossed Earth’s average distance from the Sun. Mars is still ' + far(EARTH_KM) + ' million km farther.' }
  ];
  if (r.id === 'sun-jupiter') return [
    { at: 3, text: 'This glowing pulse stands in for sunlight leaving the Sun.' },
    { at: 40, text: 'You are watching distance become time.' },
    { at: at(EARTH_KM), text: durShort(at(EARTH_KM)) + ' in: Earth’s average distance. Jupiter is still about ' + far(EARTH_KM) + ' million km away.' },
    { at: at(228e6), text: 'Mars’s average distance. More than two-thirds of the journey remains.' },
    { at: at(404e6), text: 'This stretch crosses the main asteroid belt, which is almost entirely empty space.' },
    { at: r.T * 0.75, text: 'Three quarters of the way. Light has been travelling for ' + durShort(r.T * 0.75) + '.' }
  ];
  return [];
}
const FACTS = {
  light: [
    'Light covers about 18 million kilometres every minute.',
    'In one second, light could circle Earth about seven and a half times.',
    'The speed of light is exact by definition. Since 1983 the metre has been defined as the distance light travels in 1/299,792,458 of a second.',
    'The energy in this sunlight was released by fusion in the Sun’s core. Working its way out to the surface took many thousands of years; crossing space takes minutes.',
    'Sunlight looks white, but it is a blend of every colour. Earth’s air scatters the blue part most, which is why the daytime sky is blue.',
    'Light needs no medium. It crosses the near-vacuum between the planets without slowing down.',
    'Interplanetary space is not quite empty. The solar wind fills it with a thin stream of charged particles, a few per cubic centimetre near Earth.',
    'Light carries momentum. Japan’s IKAROS spacecraft, launched in 2010, used a solar sail to ride the gentle push of sunlight.',
    'Sunlight weakens with the square of distance. At Mars it is about 43% as strong as at Earth; at Jupiter, about 4%.',
    'Radio waves are light too. Every command sent to a spacecraft travels at this same speed.',
    'Nothing that carries information can travel faster than light in a vacuum.',
    'Light from Proxima Centauri, the nearest star beyond the Sun, takes about 4.2 years to reach us.',
    'Sunlight leaves from the photosphere, the Sun’s visible surface, at roughly 5,500 °C.',
    'Light slows inside materials: to about three-quarters of its vacuum speed in water and about two-thirds in glass.',
    'If the Sun vanished, Earth would keep seeing it and orbiting it for about 8 minutes 20 seconds. Changes in gravity also travel at the speed of light.',
    'Light from across the Milky Way can take tens of thousands of years to reach us.'
  ],
  lightEarth: [
    'Sunlight arrives at Earth with about 1,361 watts of power on every square metre facing the Sun, above the atmosphere.',
    'This light left the Sun’s surface about 8 minutes 20 seconds before it reaches Earth, so you always see the Sun as it was a little earlier.',
    'Light from the Sun reaches Earth as a near-parallel beam. That is why shadows on a clear day have sharp edges.',
    'The atmosphere filters this light before it reaches the ground. Ozone absorbs most of the Sun’s harmful ultraviolet.',
    'Sunlight carries a tiny push. Over a square kilometre near Earth, it adds up to only about 9 newtons, roughly the weight of a 1 kg bag.'
  ],
  lightMars: [
    'Each square metre at Mars receives roughly 590 watts of sunlight above the atmosphere, about 43% of what Earth gets.',
    'Sunlight reaching Mars has already been travelling for more than four minutes longer than the light reaching Earth.',
    'Light reflected by Mars takes between about 3 and 22 minutes to reach Earth, so every image of Mars is a few minutes old.',
    'Mars’s thin, dusty air scatters sunlight unevenly: by day the sky looks butterscotch, while near the Sun it turns blue.',
    'Mars rovers send images home as radio waves, which are also light. They make the trip in minutes, not hours.',
    'From Mars, Earth looks like a bright blue-white evening or morning star, just as Venus does from Earth.'
  ],
  lightJupiter: [
    'Each square metre at Jupiter receives only about 50 watts of sunlight, roughly 4% of what Earth gets.',
    'Sunlight reflected by Jupiter takes 33 to 53 minutes to reach Earth, so you always see Jupiter as it was most of an hour ago.',
    'In the 1670s, the delay of Io’s eclipses gave Ole Rømer the first evidence that light travels at a finite speed.',
    'Jupiter reflects about half of the sunlight that falls on it, which is why it shines brighter than any star in our night sky.',
    'By the time this light reaches Jupiter, the Sun there appears only about a fifth as wide as it does from Earth.',
    'Juno’s solar panels are among the largest ever flown to the outer planets, because sunlight this far out is so faint.'
  ],
  earth: [
    'About 30% of the sunlight reaching Earth is reflected straight back to space by clouds, ice and air.',
    'Earth is closest to the Sun in early January, so sunlight then arrives about 16 seconds sooner than in early July.',
    'Earth’s atmosphere bends incoming sunlight. At sunset you still see the Sun for a couple of minutes after it has geometrically dipped below the horizon.',
    'Plants turn only around 1% of the sunlight that reaches them into chemical energy, yet that powers almost every food chain on Earth.',
    'Auroras are caused by charged particles from the Sun, far slower than light. After a solar eruption they take one to three days to arrive.',
    'Moonlight is sunlight that took about 8 minutes 20 seconds to reach the Moon, then 1.3 seconds more to reach you.'
  ],
  mars: [
    'Mars looks red because its dust and rocks are rich in iron oxide, which reflects red light and absorbs blue.',
    'Sunsets on Mars are blue. Fine dust scatters blue light forward, close to the direction of the Sun.',
    'A radio command from Earth takes between about 3 and 22 minutes to reach Mars, depending on where the two planets are in their orbits.',
    'Because of that delay, nobody drives a Mars rover live. Commands are planned and sent in batches, and rovers avoid hazards on their own.',
    'From Mars, the Sun appears about two-thirds as wide as it does from Earth.',
    'Solar-powered rovers such as Opportunity needed large panels to work with Mars’s weaker sunlight.',
    'In 2018 a planet-wide dust storm blocked so much sunlight that Opportunity lost power and its mission ended.',
    'A day on Mars, called a sol, lasts 24 hours and 39 minutes.',
    'Mars is about half as wide as Earth: 6,779 km across.',
    'Mars’s atmosphere has less than 1% of Earth’s surface pressure, so more ultraviolet sunlight reaches the ground.',
    'Phobos, the larger of Mars’s two moons, orbits so fast that it rises in the west and sets in the east.',
    'Olympus Mons on Mars is the tallest known volcano in the solar system, about 22 km high.'
  ],
  jupiter: [
    'Sunlight at Jupiter is only about 4% as strong as at Earth. NASA’s Juno still runs on solar power, using three panels each about 9 metres long.',
    'Jupiter is about 11 times wider than Earth. More than 1,300 Earths could fit inside it.',
    'Ole Rømer made the first estimate of light’s speed in 1676 by noticing that eclipses of Jupiter’s moon Io ran early or late depending on Earth’s distance.',
    'Jupiter’s Great Red Spot is a storm wider than Earth that has been watched for more than 150 years.',
    'A day on Jupiter lasts under 10 hours, the shortest of any planet.',
    'Radio signals between Earth and Juno take roughly 33 to 53 minutes one way, depending on the planets’ positions.',
    'Galileo discovered Jupiter’s four largest moons in 1610: Io, Europa, Ganymede and Callisto.',
    'Ganymede is the largest moon in the solar system, wider than the planet Mercury.',
    'Europa probably hides a salt-water ocean beneath its ice, kept liquid by tidal heating rather than sunlight.',
    'Io is the most volcanically active body known in the solar system.',
    'Jupiter gives off more heat than it receives from the Sun, left over from its formation.',
    'Jupiter’s auroras are far more powerful than Earth’s and glow brightly in ultraviolet light.',
    'Jupiter’s bands are clouds of ammonia ice and other compounds, stretched by fast east–west winds.',
    'Jupiter has faint dusty rings, discovered by Voyager 1 in 1979.',
    'A year on Jupiter lasts almost 12 Earth years.',
    'Jupiter is so massive that its shared centre of mass with the Sun lies just outside the Sun’s surface.'
  ]
};
function minuteFacts(r) {
  if (r.T < 60) return [];
  const own = r.to === 'earth' ? [FACTS.earth, FACTS.lightEarth] : r.to === 'mars' ? [FACTS.mars, FACTS.lightMars] : [FACTS.jupiter, FACTS.lightJupiter];
  const shift = r.to === 'earth' ? 0 : r.to === 'mars' ? 5 : 10, gen = FACTS.light.slice(shift).concat(FACTS.light.slice(0, shift));
  const pools = [own[0].slice(), own[1].slice(), gen];
  const out = []; let alt = 0;
  for (let m = 1; m * 60 < r.T - 10; m++) {
    const kmNow = m * 60 * C_KMS / 1e6;
    let text = null;
    const order = m % 3 === 0 ? [2, 0, 1] : m % 3 === 1 ? [0, 1, 2] : [1, 0, 2];
    for (const k of order) { if (!text && pools[k].length) text = pools[k].shift(); }
    if (!text) text = (alt++ % 2 === 0)
      ? 'Light has now travelled ' + Math.round(kmNow) + ' million km, about ' + Math.round(kmNow * 1e6 / 384400).toLocaleString('en-US') + ' times the distance from Earth to the Moon.'
      : 'Light has now travelled ' + (kmNow / 149.5978707).toFixed(2) + ' times the average Earth–Sun distance.';
    out.push({ at: m * 60, text, kicker: (m === 1 ? '1 MINUTE' : m + ' MINUTES') + ' · ' + Math.round(kmNow) + ' MILLION KM' });
  }
  return out;
}
const ARRIVAL = {
  'earth-moon': 'Light crosses the gap to the Moon in about 1.3 seconds. Scientists time this trip with laser pulses bounced off reflectors left on the lunar surface.',
  'sun-earth': 'The sunlight reaching Earth left the Sun about 8 minutes and 19 seconds ago.',
  'sun-mars': 'Sunlight reaching Mars left the Sun about twelve and a half minutes ago.',
  'sun-jupiter': 'Sunlight reaching Jupiter left the Sun about 43 minutes ago.'
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const IVORY = '#f3ead8', GREY = '#8e92a6', GOLD = '#d9b878';

export default class Experience extends React.Component {
  state = { mode: 'hero', heroOut: false, routeId: 'sun-earth', elapsed: 0, playing: false, arrived: false, method: null, speed: 1, clock: 'ship', beta: CRUISE_BETA, legs: [], view: 'cine',
    panel: false, sound: false, narrText: '', narrKicker: '', narrOn: false, narrow: false, reduced: false, toast: '', noGL: false, glReady: false, live: '',
    caption: false, wave: false, idle: false, hot: false, ctrlFocus: false, uiIn: false, dotGone: false };
  sectionRef = React.createRef(); stageRef = React.createRef(); dimRef = React.createRef(); navBgRef = React.createRef(); railRef = React.createRef(); navRef = React.createRef(); railThumbRef = React.createRef(); h1Ref = React.createRef(); oRef = React.createRef(); labelRef = React.createRef(); fadeRef = React.createRef();
  controlsRef = React.createRef(); trackRef = React.createRef(); photonRef = React.createRef(); dotRef = React.createRef(); beginRef = React.createRef();

  mounted = false;
  timers = new Set();
  later(fn, ms) { const id = setTimeout(() => { this.timers.delete(id); if (this.mounted) fn(); }, ms); this.timers.add(id); return id; }

  componentDidMount() {
    this.mounted = true;
    this.mountGeneration = (this.mountGeneration || 0) + 1;
    this.frame = this.frame.bind(this);
    this.sim = { mode: 'hero', routeId: 'sun-earth', view: 'cine', clock: 'ship', beta: CRUISE_BETA, legs: [], elapsed: 0, prevE: 0, playing: false, pendingAt: 0, anchorE: 0, anchorW: 0, speed: 1, arrived: false, method: null, arriveAt: 0, speedsUsed: new Set([1]) };
    this.lastSync = 0; this.lastNarrAt = -1e9; this.visible = true; this.lastActive = performance.now();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); this.mq = mq;
    this.onMq = () => { this.setState({ reduced: mq.matches }); this.eng && this.eng.setReduced(mq.matches); };
    mq.addEventListener && mq.addEventListener('change', this.onMq);
    const reduced = mq.matches; if (reduced) this.sim.view = 'overview';
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stageRef.current);
    this.ro.observe(this.sectionRef.current);
    this.ro.observe(this.sectionRef.current.parentElement);
    this.onKey = e => { this.poke(); this.handleKey(e); }; window.addEventListener('keydown', this.onKey);
    this.onDown = e => { this.poke(); if (this.state.panel && !e.target.closest('[data-panel],.support-card')) this.setState({ panel: false }); };
    window.addEventListener('pointerdown', this.onDown);
    this.onMove = e => { this.poke(); if (e.pointerType === 'mouse') this.ptr = { x: e.clientX / window.innerWidth * 2 - 1, y: e.clientY / window.innerHeight * 2 - 1 }; }; window.addEventListener('pointermove', this.onMove, { passive: true });
    this.setState({ reduced, view: this.sim.view });
    this.resize();
    let initial = null;
    try { const q = new URLSearchParams(location.search).get('route'); if (q && ROUTES.some(r => r.id === q)) initial = q; } catch (e) {}
    if (new URLSearchParams(location.search).get('view') === 'ride') {
      this.sim.view = 'ride';
      this.sim.directRide = true;
      const requested = Number(new URLSearchParams(location.search).get('pct'));
      this.sim.beta = CRUISE_SPEEDS.find(v => percent(v) === requested) ?? CRUISE_BETA;
      this.setState({view:'ride', beta:this.sim.beta});
    }
    if (initial) this.enterDirect(initial);
    else if (this.sim.view === 'ride') this.begin('ride');
    this.onVis = () => {
      cancelAnimationFrame(this.raf);
      if (document.visibilityState === 'visible') { this.lastRendered = 0; this.raf = requestAnimationFrame(this.frame); }
      if (document.hidden) this.pauseAudio();
      else this.restoreAudio();
    };
    document.addEventListener('visibilitychange', this.onVis);
    this.onAudioHide = () => this.pauseAudio();
    this.onAudioShow = () => this.restoreAudio();
    this.onAudioGesture = () => {
      if (this.soundWanted && (this.retryAudio || this.ac?.state !== 'running')) this.restoreAudio(true);
    };
    window.addEventListener('pagehide', this.onAudioHide);
    window.addEventListener('pageshow', this.onAudioShow);
    window.addEventListener('focus', this.onAudioShow);
    window.addEventListener('click', this.onAudioGesture, true);
    window.addEventListener('keydown', this.onAudioGesture, true);
    this.loadGL();
    this.raf = requestAnimationFrame(this.frame);
  }
  componentWillUnmount() {
    this.mounted = false;
    this.mountGeneration++;
    this.timers.forEach(clearTimeout); this.timers.clear();
    cancelAnimationFrame(this.raf); clearInterval(this.tick); this.ro && this.ro.disconnect(); this.io && this.io.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('pointerdown', this.onDown); window.removeEventListener('pointermove', this.onMove);
    this.mq && this.mq.removeEventListener && this.mq.removeEventListener('change', this.onMq);
    clearTimeout(this.narrTimer); clearTimeout(this.toastTimer); clearTimeout(this.capTimer); clearTimeout(this.navVisT);
    if (this.eng) { this.eng.dispose(); this.eng = null; }
    window.removeEventListener('pagehide', this.onAudioHide);
    window.removeEventListener('pageshow', this.onAudioShow);
    window.removeEventListener('focus', this.onAudioShow);
    window.removeEventListener('click', this.onAudioGesture, true);
    window.removeEventListener('keydown', this.onAudioGesture, true);
    this.soundWanted = false;
    this.disposeAudio();
  }

  async loadGL() {
    const generation = this.mountGeneration;
    try {
      const [THREE, mod] = await Promise.all([import('three'), import('../lib/scene.js')]);
      if (!this.mounted || generation !== this.mountGeneration || !this.stageRef.current) return;
      const eng = mod.createEngine(THREE, this.stageRef.current, this.labelRef.current, () => this.useFallback());
      if (!eng) throw new Error('WebGL unavailable');
      this.eng = eng; eng.setReduced(this.state.reduced); this.resize();
      if (this.sim.mode === 'journey' || this.introSwitched) { eng.setMode('journey'); eng.setRoute(this.route()); eng.setView(this.sim.view); eng.cut(); }
      else if (!navigator.connection?.saveData) this.later(() => this.eng && this.eng.preload(['sun']), 2500);
      this.setState({ glReady: true });
    } catch (e) { if (this.mounted && generation === this.mountGeneration) this.setState({ noGL: true }); }
  }
  useFallback() {
    if (this.eng) { this.eng.dispose(); this.eng = null; }
    if (this.mounted) this.setState({ noGL: true, glReady: false });
  }
  resize() {
    const el = this.stageRef.current; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    // Measure the full page only on layout changes, never during a scroll.
    // The small viewport frames the controls, the large one covers exposed sky.
    const section = this.sectionRef.current;
    const frameH = Math.min(H, section.clientHeight);
    this.stageHeight = frameH;
    this.travelRange = Math.max(1, section.parentElement.clientHeight - H);
    const narrow = W < 900 || W / frameH < 0.85 || frameH < 560;
    if (narrow && this.h1Ref.current) {
      this.h1Ref.current.style.removeProperty('mask-image');
      this.h1Ref.current.style.removeProperty('-webkit-mask-image');
      this.h1Ref.current.style.removeProperty('transform');
    }
    if (narrow !== this.state.narrow) this.setState({ narrow });
    if (this.eng) {
      this.eng.setNarrow(narrow);
      this.eng.resize(W, H, frameH);
    }
  }
  route() { return routeById(this.sim.routeId); }
  emit(name, detail = {}) {
    if (typeof window === 'undefined') return;
    const s = this.sim;
    const settings = s.view === 'ride' ? {beta:s.beta, clock:s.clock} : {speed:s.speed};
    window.dispatchEvent(new CustomEvent('lighttakestime:event', {
      detail: { name, route:s.routeId, view:s.view, stage:journeyStage(s), ...settings, ...detail }
    }));
  }
  flashCaption() { clearTimeout(this.capTimer); this.setState({ caption: true }); this.capTimer = this.later(() => this.setState({ caption: false }), 8000); }
  poke() { this.lastActive = performance.now(); if (this.state.idle) this.setState({ idle: false }); }
  setFade(f) { const el = this.fadeRef.current; if (el) el.style.opacity = String(clamp(f, 0, 1)); }
  dip(fn, inD, outD) { this.dipA = { t0: performance.now(), fn, done: false, inD: inD || 260, outD: outD || 520 }; }

  // ——— entry ———
  begin(view = this.state.reduced ? 'overview' : 'cine') {
    if (this.sim.mode !== 'hero') return;
    // The launcher is still reachable partway down the page. Return to the
    // top so the controls are active when the introductory transition ends.
    this.sectionRef.current?.scrollIntoView({block:'start', behavior:'instant'});
    this.sim.view = view;
    this.setState({ view });
    this.emit('journey_begin');
    this.sim.mode = 'intro'; this.introT0 = performance.now(); this.introSwitched = false;
    this.eng && this.eng.preload(['sun']);
    this.setState({ mode: 'intro', heroOut: true, dotGone: true });
    if (this.mq?.matches || this.state.reduced) { this.dip(() => { this.toJourneyWorld(true); this.finishIntro(); this.sim.pendingAt = performance.now() + 500; }, 200, 400); this.introT0 = 0; return; }
    this.launchPhoton();
  }
  launchPhoton() {
    const dot = this.dotRef.current, ph = this.photonRef.current; if (!dot || !ph || !ph.animate) return;
    const r = dot.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, W = window.innerWidth, H = window.innerHeight;
    ph.style.opacity = '1';
    const a = ph.animate([
      { transform: 'translate(' + (x - 140) + 'px,' + y + 'px) scaleX(0.05)', opacity: 1 },
      { transform: 'translate(' + (x + W * 0.25 - 140) + 'px,' + (y - H * 0.08) + 'px) scaleX(1)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + (W * 1.05) + 'px,' + (y - H * 0.2) + 'px) scaleX(1.6)', opacity: 0 }
    ], { duration: 1150, easing: 'cubic-bezier(0.55, 0, 0.3, 1)', fill: 'forwards' });
    a.onfinish = () => { ph.style.opacity = '0'; };
  }
  toJourneyWorld(cut) {
    const s = this.sim; s.routeId = 'sun-earth'; s.elapsed = 0; s.legs = []; s.prevE = 0; s.started = false; s.sought = false; s.arrived = false; s.method = null;
    this.moments = buildMoments(this.route()).concat(minuteFacts(this.route())).sort((a, b) => a.at - b.at); this.nq = [];
    if (this.eng) { this.eng.setIntro(0); this.eng.setMode('journey'); this.eng.setRoute(this.route()); this.eng.setView(s.view); if (cut || s.view === 'ride') this.eng.cut(); else this.eng.establish(); }
  }
  finishIntro() {
    this.sim.mode = 'journey'; this.introT0 = 0;
    this.setState({ mode: 'journey' }); this.flashCaption();
    this.later(() => this.setState({ uiIn: true }), 60);
    this.sync(true);
  }
  goHome() {
    const se = document.scrollingElement || document.documentElement, y = Math.max(window.scrollY || 0, se.scrollTop || 0), reduced = this.state.reduced;
    this.emit('home_clicked');
    const reset = () => {
      const s = this.sim;
      if (s.view === 'ride') this.emit('ride_exited',{source:'home'});
      Object.assign(s, { mode: 'hero', view:'cine', directRide:false, routeId: 'sun-earth', clock: 'ship', beta: CRUISE_BETA, legs: [], speed: 1, elapsed: 0, prevE: 0, playing: false, pendingAt: 0, arrived: false, method: null });
      s.speedsUsed = new Set([s.speed]); this.introT0 = 0; this.introSwitched = false; this.moments = []; this.nq = [];
      clearTimeout(this.narrTimer); clearTimeout(this.capTimer);
      if (this.eng) { this.eng.setMode('hero'); this.eng.setIntro(0); this.eng.cut(); }
      window.scrollTo({ top: 0, behavior: 'auto' });
      this.setState({ mode: 'hero', view:'cine', clock: 'ship', beta: CRUISE_BETA, legs: [], speed: 1, heroOut: false, dotGone: false, hot: false, uiIn: false, caption: false, panel: false, narrOn: false, idle: false, elapsed: 0, playing: false, arrived: false, method: null, routeId: 'sun-earth', live: 'Back at the beginning.' });
      try { if (/^https?:/.test(location.protocol)) { const u = new URL(location.href); u.searchParams.delete('route'); u.searchParams.delete('view'); u.searchParams.delete('pct'); history.replaceState(history.state, '', u.toString()); } } catch (e) {}
    };
    const inHero = this.sim.mode === 'hero';
    if (y < 4) { if (!inHero) this.dip(reset, 380, 900); return; }
    if (reduced) { if (inHero) window.scrollTo({ top: 0, behavior: 'auto' }); else reset(); return; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (inHero) return;
    let done = false; const go = () => { if (done) return; done = true; window.removeEventListener('scrollend', go); this.dip(reset, 380, 900); };
    window.addEventListener('scrollend', go); this.later(go, Math.min(1600, 500 + y * 0.35));
  }
  enterDirect(id) {
    const s = this.sim; s.mode = 'journey'; s.routeId = id; this.moments = buildMoments(this.route()).concat(minuteFacts(this.route())).sort((a, b) => a.at - b.at); this.nq = [];
    if (this.eng) { this.eng.setMode('journey'); this.eng.setRoute(this.route()); this.eng.setView(s.view); this.eng.cut(); }
    this.setState({ mode: 'journey', heroOut: true, uiIn: true }); this.flashCaption(); this.sync(true);
  }
  updateIntro(now) {
    const k = (now - this.introT0) / 1000;
    if (this.eng) this.eng.setIntro(Math.min(1, k / 1.35));
    const f = k < 0.85 ? 0 : k < 1.35 ? (k - 0.85) / 0.5 : k < 2.1 ? 1 - (k - 1.35) / 0.75 : 0;
    this.setFade(f);
    if (k >= 1.35 && !this.introSwitched) { this.introSwitched = true; this.toJourneyWorld(false); }
    if (k >= 2.75) { this.setFade(0); this.finishIntro(); this.play(now); }
  }

  // ——— simulation ———
  getElapsed(now) {
    const s = this.sim;
    if (!s.playing) return s.elapsed;
    // Keep progress in light-seconds so changing perspective never changes position.
    const rate = s.view === 'ride' ? flightProgressRate(s.clock, s.beta) : s.speed;
    return Math.min(this.route().T, s.anchorE + Math.max(0, now - s.anchorW) / 1000 * rate);
  }
  reanchor() {
    const s = this.sim;
    if (!s.playing) return;
    const now = performance.now();
    s.elapsed = s.anchorE = this.getElapsed(now);
    s.anchorW = now;
  }
  setCruise(beta) {
    const s = this.sim;
    if (s.view !== 'ride' || !CRUISE_SPEEDS.includes(beta) || s.beta === beta) return;
    this.reanchor();
    if (s.arrived) {
      // After arrival the presets compare whole trips from departure.
      s.legs = [];
    } else if (s.elapsed > (s.legs.at(-1)?.end ?? 0)) {
      s.legs = [...s.legs, { end:s.elapsed, beta:s.beta }];
    }
    const previousBeta = s.beta;
    s.beta = beta;
    this.emit('ride_speed_changed', { previousBeta, source:'preset' });
    if (s.arrived) this.setState({live:flightSummary(this.route(), s)});
    this.updateJourneyUrl();
    this.poke();
    this.sync(true);
  }
  setClock(clock, source = 'clock_panel') {
    const s = this.sim;
    if (s.view !== 'ride' || s.clock === clock) return;
    this.reanchor();
    s.clock = clock;
    this.emit(source === 'arrival' ? 'ride_replay' : 'ride_clock_changed', {source});
    this.poke();
    this.sync(true);
  }
  play(now) {
    const s = this.sim; now = now || performance.now();
    if (s.arrived) { this.restart(); return; }
    s.pendingAt = 0; s.playing = true; s.anchorE = s.elapsed; s.anchorW = now;
    if (s.directRide && s.view === 'ride') {
      s.directRide = false;
      this.emit('ride_entered',{source:'ride_link'});
    }
    if (!s.started) { s.started = true; s.milestone = 0; s.speedsUsed = new Set([s.speed]); this.emit('journey_started'); }
    this.sync(true);
  }
  pause() {
    const s = this.sim;
    s.elapsed = this.getElapsed(performance.now());
    s.playing = false;
    s.pendingAt = 0;
    if (!s.arrived && s.elapsed >= this.route().T) this.arrive('natural');
    this.sync(true);
  }
  togglePlay() { const s = this.sim; if (s.mode !== 'journey') return; if (s.playing || s.pendingAt) { this.emit('journey_paused'); this.pause(); }
    else { if (s.started && !s.arrived) this.emit('journey_resumed'); this.play(); } }
  seek(e, method) {
    const s = this.sim, r = this.route(), now = performance.now();
    s.sought = true;
    s.elapsed = clamp(e, 0, r.T); s.prevE = s.elapsed; this.nq = [];
    // A rewind discards the speed history beyond the new position.
    if (s.legs.length && s.elapsed < s.legs.at(-1).end) {
      const i = s.legs.findIndex(leg => leg.end >= s.elapsed);
      const clipped = { ...s.legs[i], end:s.elapsed };
      s.legs = s.elapsed ? [...s.legs.slice(0, i), clipped] : [];
    }
    if (s.playing) { s.anchorE = s.elapsed; s.anchorW = now; }
    if (s.elapsed >= r.T) { if (!s.arrived) this.arrive(method); s.playing = false; }
    else if (s.arrived) { s.arrived = false; s.method = null; }
    this.sync(true);
  }
  arrive(method) {
    const s = this.sim; s.arrived = true; s.method = method; s.playing = false; s.pendingAt = 0; s.arriveAt = performance.now();
    clearTimeout(this.narrTimer);
    this.emit('arrival_reached', { method: s.sought && method === 'natural' ? 'scrub' : method });
    if (method === 'natural') this.chime();
    this.setState({ narrOn: false, idle: false, live: 'Arrived at ' + this.route().toName + '. ' + (s.view === 'ride' ? flightSummary(this.route(), s) : ARRIVAL[s.routeId]) });
  }
  restart() {
    this.emit('journey_restarted');
    this.dip(() => { const s = this.sim; s.elapsed = 0; s.legs = []; s.prevE = 0; s.started = false; s.sought = false; s.arrived = false; s.method = null; s.playing = false; this.eng && this.eng.cut(); s.pendingAt = performance.now() + (this.state.reduced ? 200 : 650); this.nq = []; this.setState({ narrOn: false, live: '' }); this.sync(true); });
  }
  selectRoute(id) {
    const prev = this.sim.routeId;
    this.setState({ panel: false });
    this.dip(() => {
      const s = this.sim; s.routeId = id; s.elapsed = 0; s.legs = []; s.prevE = 0; s.started = false; s.sought = false; s.playing = false; s.arrived = false; s.method = null;
      this.moments = buildMoments(this.route()).concat(minuteFacts(this.route())).sort((a, b) => a.at - b.at); this.nq = [];
      if (this.eng) { this.eng.setRoute(this.route()); this.eng.cut(); }
      s.pendingAt = performance.now() + (this.state.reduced ? 300 : 900);
      clearTimeout(this.narrTimer); this.setState({ narrOn: false, live: '' }); this.flashCaption();
      this.updateJourneyUrl();
      this.emit('route_changed', { from: prev, to: id }); this.sync(true);
    }, 300, 650);
  }
  setSpeed(v) {
    const s = this.sim; if (s.view === 'ride' || v === s.speed) return;
    this.reanchor();
    if (s.playing) s.speedsUsed.add(v);
    s.speed = v; this.emit('playback_speed_changed', { speed: v }); this.sync(true);
  }
  setView(v, source = 'details') {
    if (this.sim.view === v) return;
    this.setState({panel:false, narrOn:false});
    this.poke();
    this.dip(() => {
      this.reanchor();
      const s = this.sim;
      if (v === 'ride') {
        // Playback multipliers only apply to the light pulse.
        s.previousSpeed = s.speed;
        s.speed = 1;
        s.clock = 'ship';
      } else if (s.view === 'ride') {
        this.emit('ride_exited',{source});
        s.directRide = false;
        s.speed = s.previousSpeed || 1;
      }
      this.nq = [];
      s.prevE = s.elapsed;
      s.view = v;
      if (s.arrived) this.setState({live:v === 'ride' ? flightSummary(this.route(), s) : ARRIVAL[s.routeId]});
      this.emit('view_changed',{source});
      if (v === 'ride') this.emit('ride_entered',{source});
      this.flashCaption();
      this.updateJourneyUrl();
      if (this.eng) { this.eng.setView(v); this.eng.cut(); }
      this.sync(true);
    }, 240, 480);
  }
  pumpNarr(now) {
    if (!this.nq || !this.nq.length || this.props.narration === false || this.sim.arrived) return;
    const sp = this.sim.speed, fast = sp > 1;
    if (now - this.lastNarrAt < (sp >= 100 ? 3400 : fast ? 5200 : 10000)) return;
    if (fast) { const facts = this.nq.filter(x => x.kicker); if (facts.length) this.nq = [facts[facts.length - 1]]; }
    const m = this.nq.shift(); this.lastNarrAt = now; clearTimeout(this.narrTimer);
    this.setState({ narrText: m.text, narrKicker: m.kicker || '', narrOn: true });
    this.narrTimer = this.later(() => this.setState({ narrOn: false }), sp >= 100 ? 3200 : fast ? 4800 : 8600);
  }
  step(now) {
    const s = this.sim;
    if (s.mode === 'intro' && this.introT0) this.updateIntro(now);
    if (s.mode !== 'journey') return;
    if (s.pendingAt && now >= s.pendingAt) this.play(now);
    if (!s.playing) return;
    const r = this.route(), e = this.getElapsed(now), prev = s.prevE;
    s.elapsed = e;
    if (s.started && !s.sought) {
      while (s.milestone < 75 && e >= r.T * (s.milestone + 25) / 100) {
        s.milestone += 25;
        this.emit('journey_progress', { percent: s.milestone });
      }
    }
    if (s.view !== 'ride' && this.moments) { for (const m of this.moments) if (m.at > prev && m.at <= e) { this.nq = this.nq || []; this.nq.push(m); } if (this.nq && this.nq.length > 3) this.nq.splice(0, this.nq.length - 3); }
    s.prevE = e;
    if (e >= r.T) { s.elapsed = r.T; this.arrive('natural'); this.sync(true); }
  }
  sync(force) {
    const s = this.sim, now = performance.now();
    if (!force && now - this.lastSync < (s.view === 'ride' ? 50 : 100)) return; this.lastSync = now;
    const st = this.state, playing = s.playing || !!s.pendingAt;
    if (st.elapsed !== s.elapsed || st.playing !== playing || st.arrived !== s.arrived || st.routeId !== s.routeId || st.speed !== s.speed || st.clock !== s.clock || st.beta !== s.beta || st.legs !== s.legs || st.view !== s.view || st.method !== s.method)
      this.setState({ elapsed: s.elapsed, playing, arrived: s.arrived, routeId: s.routeId, speed: s.speed, clock: s.clock, beta: s.beta, legs: s.legs, view: s.view, method: s.method });
  }
  frame(now) {
    if (!this.mounted || document.hidden) return;
    this.raf = requestAnimationFrame(this.frame);
    const y = clamp(window.scrollY || 0, 0, this.travelRange || 1);
    const reading = y >= this.stageHeight && now - (this.railAt || 0) > 1600 && y === this.lastY;
    const interval = reading && !this.sim.playing ? 100 : reading && !this.state.reduced ? 1000 / 30 : this.state.reduced ? (this.sim.playing ? 33 : 100) : 1000 / 60;
    if (this.lastRendered && now - this.lastRendered < interval - 1) return;
    this.lastRendered = now;
    this.step(now);
    if (this.dipA) {
      const d = this.dipA, k = now - d.t0; let f;
      if (k < d.inD) f = k / d.inD; else { if (!d.done) { d.done = true; d.fn(); } f = 1 - (k - d.inD) / d.outD; if (f <= 0) { f = 0; this.dipA = null; } }
      this.setFade(f);
    }
    this.pumpNarr(now);
    if (this.state.sound && !this.state.reduced && now - (this.waveAt || 0) > 700) { this.waveAt = now; this.setState({ wave: !this.state.wave }); }
    this.updateDepth(now, y);
    if (this.eng) {
      const s = this.sim, r = this.route();
      try { this.eng.frame(now, { playing: s.playing, beta: s.beta, throttled: interval > 20, p: s.mode === 'journey' || this.introSwitched ? s.elapsed / r.T : 0, arrived: s.arrived, method: s.method, arriveAt: s.arriveAt }); }
      catch (err) { if (!this.frameErr) { this.frameErr = true; console.error('Scene frame error', err); this.useFallback(); } }
      if (!this.state.narrow && y < this.stageHeight) this.applyMask();
    }
    const st = this.state;
    if (st.mode === 'journey' && !st.idle && st.playing && !st.panel && !st.ctrlFocus && now - this.lastActive > 4500) this.setState({ idle: true });
    this.sync(false);
  }
  updateDepth(now, y) {
    const H = this.stageHeight || 800;
    const k = clamp(y / H, 0, 1.6);
    const progress = y / (this.travelRange || 1);
    const changed = this.lastY !== y;
    if (changed) { this.lastY = y; this.railAt = now; }
    // Pin the transport to the viewport. A small dead band ignores bounce
    // around the top edge and avoids repeated fades on touch devices.
    const controls = this.controlsRef.current;
    if (controls) {
      const reading = y > (controls.inert ? 8 : 24);
      if (reading !== controls.inert) {
        controls.inert = reading;
        if (reading) {
          if (this.state.panel || this.state.ctrlFocus) this.setState({ panel:false, ctrlFocus:false });
        } else this.poke();
      }
    }
    // Reading only changes contrast. The route and playback own the camera.
    const shade = this.state.reduced ? 0.77 : this.sim.mode !== 'hero' ? 0.52
      : (this.state.narrow ? 0.67 : 0.54) - 0.29 * clamp((progress - 0.60) / 0.20, 0, 1);
    if (this.dimRef.current) this.dimRef.current.style.opacity = String(clamp(k / 0.76, 0, 1) * shade);
    if (this.eng) this.eng.setScroll(progress, k >= 0.72);
    const nav = this.navRef.current;
    if (nav) {
      const prevY = this.navY == null ? y : this.navY, dy = y - prevY; this.navY = y;
      this.navAcc = Math.sign(dy) === Math.sign(this.navAcc || 0) ? (this.navAcc || 0) + dy : dy;
      if (y < 80 || this.state.panel || now - (this.navForce || -1e9) < 1500) this.navHidden = false;
      else if (this.navAcc > 24) this.navHidden = true;
      else if (this.navAcc < -12) this.navHidden = false;
      if (this.navHidden !== this.navShownHidden) {
        this.navShownHidden = this.navHidden;
        nav.style.transform = this.navHidden ? 'translateY(-110%)' : 'translateY(0)';
        nav.style.opacity = this.navHidden ? '0' : '1';
        nav.style.visibility = '';
        if (this.navHidden) { clearTimeout(this.navVisT); this.navVisT = this.later(() => { if (this.navHidden && this.navRef.current) this.navRef.current.style.visibility = 'hidden'; }, 700); }
      }
    }
    if (this.navBgRef.current) this.navBgRef.current.style.opacity = String(clamp((k - 0.4) * 2, 0, 1));
    const rail = this.railRef.current, thumb = this.railThumbRef.current;
    if (!this.state.narrow && rail && thumb) {
      const max = this.travelRange || 1, th = Math.max(48, H * H / (max + H));
      thumb.style.height = th + 'px'; thumb.style.transform = 'translateY(' + (progress * (H - th)).toFixed(1) + 'px)';
      rail.style.opacity = now - (this.railAt || -1e9) < 1200 ? '1' : '0';
    }
    if (this.labelRef.current) this.labelRef.current.style.opacity = k > 0.03 ? '0' : '1';
    if (this.state.narrow) return;
    const p = this.ptr || { x: 0, y: 0 }; this.ps = this.ps || { x: 0, y: 0 };
    const a = this.state.reduced ? 0 : 0.045;
    this.ps.x += ((this.state.reduced ? 0 : p.x) - this.ps.x) * a * 1.6; this.ps.y += ((this.state.reduced ? 0 : p.y) - this.ps.y) * a * 1.6;
    if (this.eng) {
      this.eng.setPointer(this.ps.x, this.ps.y);
      if (!(this.anchorTick > 0)) {
        this.anchorTick = 20; const o = this.oRef.current;
        if (o && !this.state.narrow && this.sim.mode === 'hero') { const r = o.getBoundingClientRect(); if (r.width) this.eng.setHeroAnchor(r.right - r.width * 0.3 + this.ps.x * 5); }
        else if (this.state.narrow) this.eng.setHeroAnchor(null);
      } else this.anchorTick--;
    }
    const h = this.h1Ref.current; if (h) h.style.transform = 'translate3d(' + (-this.ps.x * 5).toFixed(2) + 'px,' + (-this.ps.y * 3).toFixed(2) + 'px,0)';
  }
  applyMask() {
    const h = this.h1Ref.current; if (!h || !this.eng || !this.eng.heroEarth) return;
    const s = this.eng.heroEarth();
    if (!s) { if (h.style.maskImage !== 'none') { h.style.maskImage = 'none'; h.style.webkitMaskImage = 'none'; } return; }
    const rc = h.getBoundingClientRect();
    const m = 'radial-gradient(' + s.rx.toFixed(1) + 'px ' + s.ry.toFixed(1) + 'px at ' + (s.cx - rc.left).toFixed(1) + 'px ' + (s.cy - rc.top).toFixed(1) + 'px, transparent 99.2%, #000 100%)';
    h.style.maskImage = m; h.style.webkitMaskImage = m;
  }
  handleKey(e) {
    if (e.key === 'Escape' && this.state.panel) { this.setState({ panel: false }); return; }
    if ((e.key === ' ' || e.code === 'Space') && this.sim.mode === 'journey') {
      const tg = e.target; if (tg && tg.closest && tg.closest('button, input, a, textarea, select, [role="slider"], [role="dialog"]')) return;
      if (this.controlsRef.current?.inert || window.scrollY > 24) return;
      e.preventDefault(); this.togglePlay();
    }
  }

  // ——— sound ———
  disposeAudio() {
    clearTimeout(this.audioProbe);
    clearTimeout(this.audioFade);
    const ac = this.ac;
    this.ac = null;
    this.master = null;
    if (!ac) return;
    ac.onstatechange = null;
    try { if (ac.state !== 'closed') ac.close().catch(() => {}); } catch {}
  }
  pauseAudio() {
    clearTimeout(this.audioProbe);
    this.audioAway = true;
    const ac = this.ac;
    if (!ac) return;
    if (!this.soundWanted) { this.disposeAudio(); return; }
    try { ac.suspend().catch(() => {}); } catch {}
  }
  restoreAudio(gesture = false, rebuilt = false) {
    if (document.hidden || !this.soundWanted) return;
    this.audioAway = false;
    if (!this.ac || this.ac.state === 'closed' || (gesture && this.retryAudio)) {
      if (!this.createAudio()) { this.retryAudio = true; return; }
      rebuilt = true;
    }
    const ac = this.ac, before = ac.currentTime;
    this.retryAudio = false;
    // Safari can leave resume() pending, or report "running" while its
    // audio clock is frozen. Verify forward progress without awaiting it.
    try { ac.resume().catch(() => { if (this.ac === ac) this.retryAudio = true; }); }
    catch { this.retryAudio = true; }
    clearTimeout(this.audioProbe);
    this.audioProbe = setTimeout(() => {
      this.audioProbe = null;
      if (this.ac !== ac || !this.soundWanted || this.audioAway || document.hidden) return;
      if (ac.state === 'running' && ac.currentTime > before) { this.retryAudio = false; return; }
      if (!rebuilt) {
        this.disposeAudio();
        this.restoreAudio(false, true);
      } else {
        // Autoplay may require a new gesture. Retry synchronously on the next tap.
        this.retryAudio = true;
      }
    }, 650);
  }
  startSound() {
    if (!this.createAudio()) return false;
    this.soundWanted = true;
    this.restoreAudio(false, true);
    return true;
  }
  createAudio() {
    this.disposeAudio();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      const ac = new AC();
      this.ac = ac;
      const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.3; lp.connect(master);
      const delay = ac.createDelay(2); delay.delayTime.value = 0.9; const fb = ac.createGain(); fb.gain.value = 0.42; const wet = ac.createGain(); wet.gain.value = 0.5;
      lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      [[55, 0.16, 'sine', 0], [110, 0.12, 'sine', 0.3], [164.81, 0.07, 'sine', -0.2], [220, 0.05, 'triangle', 0.15], [246.94, 0.028, 'sine', -0.35], [329.63, 0.022, 'sine', 0.4], [440.5, 0.01, 'sine', -0.1]].forEach(([fq, gv, ty, pan], i) => {
        const o = ac.createOscillator(); o.type = ty; o.frequency.value = fq; o.detune.value = (i % 2 ? 1 : -1) * 4;
        const gn = ac.createGain(); gn.gain.value = gv;
        const lfo = ac.createOscillator(); lfo.frequency.value = 0.03 + i * 0.011; const lg = ac.createGain(); lg.gain.value = gv * 0.55; lfo.connect(lg); lg.connect(gn.gain); lfo.start();
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        o.connect(gn); if (p) { p.pan.value = pan; gn.connect(p); p.connect(lp); } else gn.connect(lp); o.start();
      });
      const len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; ch[i] = last * 3.2; }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
      const ng = ac.createGain(); ng.gain.value = 0.12; src.connect(bp); bp.connect(ng); ng.connect(lp); src.start();
      const nl = ac.createOscillator(); nl.frequency.value = 0.05; const nlg = ac.createGain(); nlg.gain.value = 220; nl.connect(nlg); nlg.connect(bp.frequency); nl.start();
      this.master = master;
      master.gain.setTargetAtTime(0.34, ac.currentTime, 0.65);
      ac.onstatechange = () => {
        if (this.ac !== ac || !this.soundWanted || this.audioAway || document.hidden || this.audioProbe) return;
        if (ac.state === 'running') this.retryAudio = false;
        else if (!this.retryAudio) this.restoreAudio();
      };
      return true;
    } catch { this.disposeAudio(); return false; }
  }
  stopSound() {
    this.soundWanted = false;
    this.retryAudio = false;
    clearTimeout(this.audioProbe);
    const ac = this.ac;
    if (!ac || ac.state !== 'running') { this.disposeAudio(); return; }
    this.master.gain.cancelScheduledValues(ac.currentTime);
    this.master.gain.setTargetAtTime(0, ac.currentTime, 0.08);
    this.audioFade = setTimeout(() => {
      if (!this.soundWanted && ac === this.ac) this.disposeAudio();
    }, 420);
  }
  chime() {
    if (!this.soundWanted || this.ac?.state !== 'running') return; const ac = this.ac, t0 = ac.currentTime;
    [[523.25, 0.05], [783.99, 0.035], [1046.5, 0.015]].forEach(([f, g]) => {
      const o = ac.createOscillator(); o.frequency.value = f; const gn = ac.createGain();
      gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t0 + 0.08); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 4.5);
      o.connect(gn); gn.connect(ac.destination); o.start(t0); o.stop(t0 + 4.6);
    });
  }
  showToast(msg) { clearTimeout(this.toastTimer); this.setState({ toast: msg }); this.toastTimer = this.later(() => this.setState({ toast: '' }), 3200); }
  journeyUrl(u) {
    const {routeId, view, beta} = this.sim;
    u.searchParams.set('route', routeId);
    if (view === 'ride') u.searchParams.set('view','ride');
    else u.searchParams.delete('view');
    if (view === 'ride' && beta !== CRUISE_BETA) u.searchParams.set('pct', percent(beta));
    else u.searchParams.delete('pct');
    return u.toString();
  }
  updateJourneyUrl() {
    try {
      history.replaceState(history.state, '', this.journeyUrl(new URL(location.href)));
    } catch {}
  }
  shareUrl() {
    const origin = typeof location !== 'undefined' && /^https?:/.test(location.protocol)
      ? location.origin : 'https://lighttakestime.com';
    return this.journeyUrl(new URL('/', origin));
  }
  scrubTo(clientX) {
    const el = this.trackRef.current; if (!el) return; const rc = el.getBoundingClientRect();
    this.seek(clamp((clientX - rc.left) / rc.width, 0, 1) * this.route().T, 'scrub');
  }

  renderVals() {
    const st = this.state, r = routeById(st.routeId), T = r.T, e = Math.min(st.elapsed, T), frac = e / T, done = st.arrived || e >= T;
    let elapsedText, remainingText;
    if (T < 10) { const TU = Math.round(T * 100), eU = done ? TU : Math.floor(e * 100 + 1e-6); elapsedText = (eU / 100).toFixed(2) + ' s'; remainingText = ((TU - eU) / 100).toFixed(2) + ' s'; }
    else { const TU = Math.round(T * 10), eU = done ? TU : Math.floor(e * 10 + 1e-6); elapsedText = clk(eU); remainingText = clk(TU - eU); }
    const riding = st.view === 'ride', clock = st.clock || 'ship';
    const pace = clock === 'earth' ? 'Earth' : 'On board';
    const travelDuration = route => riding ? flightTime(flightClocks(route.T, st.beta)[clock]) : durShort(route.T);
    if (riding) {
      const total = flightClocks(T, st.beta, st.legs)[clock];
      elapsedText = flightTime(flightClocks(e, st.beta, st.legs)[clock],total);
      remainingText = flightTime(flightClocks(T-e, st.beta)[clock],total);
    }
    const kmDone = done ? r.km : r.km * frac;
    const wide = !st.narrow, sp = st.speed;
    const used = this.sim ? Array.from(this.sim.speedsUsed) : [1];
    const arrivalHow = st.method === 'natural' ? (used.length === 1 && used[0] === 1 ? 'Watched in real time' : 'Watched with accelerated playback') : 'Reached by skipping ahead';
    const spC = v => sp === v ? IVORY : GREY, spL = v => sp === v ? GOLD : 'transparent';
    const pick = id => () => this.selectRoute(id);
    const journey = st.mode === 'journey';
    return {
      sectionRef: this.sectionRef, stageRef: this.stageRef, dimRef: this.dimRef, navBgRef: this.navBgRef, railRef: this.railRef, navRef: this.navRef, navFocus: () => { this.navHidden = false; this.navForce = performance.now(); }, railThumbRef: this.railThumbRef, h1Ref: this.h1Ref, goHome: () => this.goHome(), oRef: this.oRef, labelRef: this.labelRef, fadeRef: this.fadeRef, trackRef: this.trackRef, photonRef: this.photonRef, dotRef: this.dotRef, beginRef: this.beginRef,
      stageOpacity: st.glReady ? 1 : 0, noGL: st.noGL, isWide: wide, isNarrow: !wide, reduced: st.reduced,
      sceneLabel: journey ? (st.view === 'ride' ? 'First-person flight through a curving star field from ' : 'Illustration of a light pulse travelling from ') + r.fromName + ' to ' + r.toName + ', ' + Math.round(frac * 100) + '% of the way.' : 'Earth’s curved horizon in the lower right, lit by distant sunlight from the upper left.',
      showHero: st.mode !== 'journey', heroOpacity: st.heroOut ? 0 : 1, heroPE: st.heroOut ? 'none' : 'auto',
      dotX: st.hot && !st.reduced ? '4px' : '0px', dotScale: st.hot ? 1.18 : 1, trailS: st.hot && !st.reduced ? 1 : 0, dotOpacity: st.dotGone ? 0 : 1,
      ctaSpacing: st.hot && !st.reduced ? '0.46em' : '0.34em', lineA: st.hot ? 0.55 : 0.22,
      heroFont: wide ? 'clamp(50px, 7.9vw, 152px)' : 'min(10.2vw, 56px)', ctaColor: st.hot ? '#f4fbfb' : '#dcecee',
      heroTop: wide ? '50%' : 'clamp(118px, 19svh, 190px)', heroTf: wide ? 'translateY(-44%)' : 'none',
      sweepAnim: st.reduced ? 'none' : 'ltt-sweep 9s ease-in-out 2.4s infinite',
      btnOn: () => this.setState({ hot: true }), btnOff: () => this.setState({ hot: false }),
      begin: () => this.begin(),
      isJourney: journey, captionOpacity: (st.caption || st.arrived) && !(st.arrived && st.narrow) ? 1 : 0,
      routeCaps: r.label.toUpperCase(), routeAria: 'Change route. Current route: ' + r.label, captionSub: durLong(T) + ' at the speed of light',
      originUpper: r.fromName.toUpperCase(), destUpper: r.toName.toUpperCase(),
      narrText: st.narrText, narrKicker: st.narrKicker, hasKicker: !!st.narrKicker, narrOpacity: st.narrOn && !st.arrived ? 1 : 0,
      narrTop: wide ? 'clamp(156px, 27vh, 250px)' : 'calc(max(30px, env(safe-area-inset-top)) + 104px)', narrFont: wide ? 'clamp(18px, 1.7vw, 22px)' : '17px',
      showArrival: st.arrived && journey, arrivalText: riding ? flightSummary(r, st) : ARRIVAL[r.id], arrivalHow,
      arrTop: wide ? '50%' : 'auto', arrBottom: wide ? 'auto' : 'calc(150px + env(safe-area-inset-bottom))', arrTransform: wide ? 'translateY(-42%)' : 'none',
      arrGap: wide ? '16px' : '10px', arrPad: wide ? '0' : '56px 24px 4px', arrMargin: wide ? '0' : '0 -24px',
      otherRoutes: ROUTES.filter(o => o.id !== r.id).map(o => ({ label: o.label, time: travelDuration(o), onSelect: pick(o.id) })),
      ctrlOpacity: !st.uiIn ? 0 : st.idle ? 0.28 : 1,
      ctrlFocusIn: () => this.setState({ ctrlFocus: true, idle: false }), ctrlFocusOut: () => this.setState({ ctrlFocus: false }),
      panel: st.panel, panelAria: st.panel ? 'true' : 'false',
      togglePanel: () => { if (!st.panel) this.emit('details_opened'); this.setState({ panel: !st.panel, idle: false }); }, closePanel: () => this.setState({ panel: false }),
      routeItems: ROUTES.map(o => ({ label: o.label, tag: o.tag, time: travelDuration(o), checked: o.id === r.id ? 'true' : 'false', color: o.id === r.id ? IVORY : '#c9ccd8', dot: o.id === r.id ? GOLD : 'rgba(239,231,214,0.18)', onSelect: pick(o.id) })),
      routeNote: r.note,
      scaleNote: st.view === 'ride' ? 'First person uses a compressed distance scale so you can see your destination grow.' : r.trueScale ? 'Earth, the Moon and the distance between them are modelled to scale; perspective makes the nearer body look larger. Only the pulse is enlarged.' : 'Cinematic view: illustrative. Distance behind and ahead of the pulse is compressed and the bodies are enlarged so they stay visible. Overview: distance along the route is uniform; body sizes are still enlarged.',
      elapsedText, remainingText, distanceDone: km(kmDone), distanceLeft: km(r.km - kmDone), distanceTotal: km(r.km), travelTimeLong: durLong(T),
      speedShort: riding ? pace.toUpperCase() : sp === 1 ? 'REAL TIME' : sp + '× ACCELERATED', speedLong: riding ? percent(st.beta) + '% c · ' + pace : sp === 1 ? 'Real time (1×)' : sp + '× accelerated', speedColor: sp === 1 ? GREY : GOLD,
      sp1Aria: sp === 1 ? 'true' : 'false', sp10Aria: sp === 10 ? 'true' : 'false', sp100Aria: sp === 100 ? 'true' : 'false',
      sp1Color: spC(1), sp10Color: spC(10), sp100Color: spC(100), sp1Line: spL(1), sp10Line: spL(10), sp100Line: spL(100),
      setSpeed1: () => this.setSpeed(1), setSpeed10: () => this.setSpeed(10), setSpeed100: () => this.setSpeed(100),
      vCineAria: st.view === 'cine' ? 'true' : 'false', vOvAria: st.view === 'overview' ? 'true' : 'false',
      vCineBg: st.view === 'cine' ? 'rgba(239,231,214,0.1)' : 'transparent', vOvBg: st.view === 'overview' ? 'rgba(239,231,214,0.1)' : 'transparent',
      vCineColor: st.view === 'cine' ? IVORY : GREY, vOvColor: st.view === 'overview' ? IVORY : GREY,
      setViewCine: () => this.setView('cine'), setViewOverview: () => this.setView('overview'),
      playingUi: st.playing, pausedUi: !st.playing, playLabel: st.playing ? 'Pause' : (st.arrived ? 'Play again' : 'Play'),
      togglePlay: () => this.togglePlay(), restart: () => this.restart(),
      jump: () => this.seek(T, 'skip'), arrived: st.arrived, jumpOpacity: st.arrived ? 0.4 : 1,
      pctInt: Math.round(frac * 100), pctCss: (frac * 100).toFixed(3) + '%',
      progressText: (riding ? pace + ' ' : '') + elapsedText + ' of ' + (riding ? flightTime(flightClocks(T, st.beta, st.legs)[clock]) : durLong(T)) + ', ' + km(kmDone) + ' travelled',
      onTrackDown: ev => { const el = ev.currentTarget; try { el.setPointerCapture(ev.pointerId); } catch (x) {} this.scrubbing = true; this.wasPlaying = this.sim.playing || !!this.sim.pendingAt; if (this.wasPlaying) this.pause(); this.scrubTo(ev.clientX); },
      onTrackMove: ev => { if (this.scrubbing) this.scrubTo(ev.clientX); },
      onTrackUp: () => { if (!this.scrubbing) return; this.scrubbing = false; this.emit('timeline_scrubbed',{source:'timeline'}); if (this.wasPlaying && !this.sim.arrived) this.play(); },
      onTrackKey: ev => {
        const k = ev.key, cur = this.sim.elapsed, f = ev.shiftKey ? 0.1 : 0.01; let v = null;
        if (k === 'ArrowRight' || k === 'ArrowUp') v = cur + T * f; else if (k === 'ArrowLeft' || k === 'ArrowDown') v = cur - T * f;
        else if (k === 'PageUp') v = cur + T * 0.1; else if (k === 'PageDown') v = cur - T * 0.1; else if (k === 'Home') v = 0; else if (k === 'End') v = T;
        if (v !== null) { ev.preventDefault(); this.seek(v, k === 'End' ? 'skip' : 'scrub'); if (!ev.repeat) this.emit('timeline_scrubbed',{source:'keyboard'}); }
      },
      soundWord: st.sound ? 'SOUND ON' : 'SOUND OFF', soundColor: st.sound ? '#f0e6cf' : 'rgba(236,236,232,0.62)',
      soundAria: st.sound ? 'Ambient sound is on. Turn it off' : 'Ambient sound is off. Turn it on',
      bar1: st.sound ? (st.wave ? '7px' : '5px') : '1.5px', bar2: st.sound ? (st.wave ? '12px' : '14px') : '1.5px', bar3: st.sound ? (st.wave ? '16px' : '9px') : '1.5px', bar4: st.sound ? (st.wave ? '9px' : '13px') : '1.5px', bar5: st.sound ? (st.wave ? '5px' : '7px') : '1.5px',
      soundPressed: st.sound ? 'true' : 'false', soundLabel: st.sound ? 'Ambient sound: on' : 'Ambient sound: off',
      toggleSound: () => { if (st.sound) { this.emit('sound_off'); this.setState({ sound: false }); this.stopSound(); } else if (this.startSound()) { this.emit('sound_on'); this.setState({ sound: true }); } else this.showToast('Sound is not supported in this browser.'); },
      share: async () => {
        const url = this.shareUrl(); this.emit('share_clicked');
        try {
          if (navigator.share && st.narrow) { await navigator.share({ title: 'Light Takes Time', text: 'Watch light travel ' + r.label + '.', url }); return; }
          await navigator.clipboard.writeText(url); this.showToast('Link to ' + r.label + ' copied.');
        } catch (err) { if (!(err && err.name === 'AbortError')) this.showToast(url); }
      },
      hasToast: !!st.toast, toast: st.toast,
      liveText: st.live,
      onCredit: () => this.emit('portfolio_credit_clicked')
    };
  }

  render() {
    const { arrBottom, arrGap, arrMargin, arrPad, arrTop, arrTransform, arrivalHow, arrivalText, arrived, bar1, bar2, bar3, bar4, bar5, begin, beginRef, btnOff, btnOn, captionOpacity, captionSub, closePanel, ctaColor, ctaSpacing, ctrlFocusIn, ctrlFocusOut, ctrlOpacity, destUpper, dimRef, distanceDone, distanceLeft, distanceTotal, dotOpacity, dotRef, dotScale, dotX, elapsedText, fadeRef, goHome, h1Ref, hasKicker, hasToast, heroFont, heroOpacity, heroPE, heroTf, heroTop, isJourney, isNarrow, isWide, jump, jumpOpacity, labelRef, lineA, liveText, narrFont, narrKicker, narrOpacity, narrText, narrTop, navBgRef, navFocus, navRef, noGL, oRef, onCredit, onTrackDown, onTrackKey, onTrackMove, onTrackUp, originUpper, otherRoutes, panel, panelAria, pausedUi, pctCss, pctInt, photonRef, playLabel, playingUi, progressText, railRef, railThumbRef, reduced, remainingText, restart, routeAria, routeCaps, routeItems, routeNote, scaleNote, sceneLabel, sectionRef, setSpeed1, setSpeed10, setSpeed100, setViewCine, setViewOverview, share, showArrival, showHero, soundAria, soundColor, soundLabel, soundPressed, soundWord, sp100Aria, sp100Color, sp100Line, sp10Aria, sp10Color, sp10Line, sp1Aria, sp1Color, sp1Line, speedColor, speedLong, speedShort, stageOpacity, stageRef, sweepAnim, toast, togglePanel, togglePlay, toggleSound, trackRef, trailS, travelTimeLong, vCineAria, vCineBg, vCineColor, vOvAria, vOvBg, vOvColor } = this.renderVals();
    const riding = this.state.view === 'ride';
    return (
<div id={"top"} style={{"overflowX": "clip", "background": "transparent", "color": "var(--color-text)", "fontFamily": "var(--font-body)", "minWidth": "0"}}>

  <div className="scene-layer" aria-hidden="true">
    <div ref={stageRef} role={"img"} aria-label={sceneLabel} style={{"position": "absolute", "inset": "0", "opacity": stageOpacity, "transition": "opacity 1.6s ease"}}></div>
    <div ref={dimRef} style={{"position": "absolute", "inset": "0", "background": "#06070c", "opacity": "0"}}></div>
  </div>

<section ref={sectionRef} className="journey"
  data-route={isJourney ? this.state.routeId : undefined} data-view={this.state.view}
  data-stage={journeyStage(this.state)} data-speed={this.state.speed}
  data-beta={riding ? this.state.beta : undefined} data-clock={riding ? this.state.clock : undefined}
  aria-label={"Light Takes Time interactive journey"} style={{"position": "relative", "height": "100svh", "minHeight": "520px", "overflow": "hidden", "background": "transparent", "touchAction": "manipulation"}}>
  {noGL && !isJourney && <>
    <div aria-hidden={"true"} style={{"position": "absolute", "inset": "0", "overflow": "hidden"}}>
      <div style={{"position": "absolute", "right": "-22vmax", "bottom": "-58vmax", "width": "110vmax", "height": "110vmax", "borderRadius": "50%", "background": "radial-gradient(circle at 28% 26%, rgba(6,7,12,0) 34%, rgba(6,7,12,0.97) 64%), var(--earth-map) 40% 30% / cover", "boxShadow": "-6px -10px 60px rgba(110,160,255,0.22)"}}></div>
      <div style={{"position": "absolute", "left": "-10vmax", "top": "-12vmax", "width": "50vmax", "height": "50vmax", "borderRadius": "50%", "background": "radial-gradient(circle, rgba(255,206,150,0.16), rgba(255,180,110,0) 65%)"}}></div>
    </div>
  </>}

  <nav ref={navRef} onFocusCapture={navFocus} aria-label={"Site"} style={{"position": "fixed", "zIndex": "20", "top": "0", "left": "0", "right": "0", "padding": "max(30px, env(safe-area-inset-top)) max(24px, 4.6vw) 18px", "display": "flex", "pointerEvents": "none", "transition": "transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.5s ease", "willChange": "transform"}}>
    <div ref={navBgRef} aria-hidden={"true"} style={{"position": "absolute", "inset": "0 0 -24px 0", "background": "linear-gradient(to bottom, rgba(6,7,12,0.85), rgba(6,7,12,0))", "opacity": "0", "pointerEvents": "none"}}></div>
    <button type={"button"} onClick={goHome} aria-label={"Light Takes Time, back to the beginning"} style={{"position": "relative", "pointerEvents": "auto", "display": "flex", "alignItems": "center", "gap": "16px", "margin": "-8px -10px", "padding": "8px 10px", "minHeight": "44px", "border": "0", "borderRadius": "12px", "background": "transparent", "fontFamily": "var(--font-body)", "fontSize": "11.5px", "letterSpacing": "0.34em", "fontWeight": "500", "color": "rgba(236,236,232,0.8)", "cursor": "pointer", "WebkitTapHighlightColor": "transparent"}} className="ltt-hover-0"><img src="/assets/light-mark.svg" width="32" height="32" alt="" /><span>{"LIGHT TAKES TIME"}</span></button>
    <button type={"button"} onClick={toggleSound} aria-pressed={soundPressed} aria-label={soundAria} style={{"position": "relative", "pointerEvents": "auto", "margin": "-8px -10px -8px auto", "display": "flex", "alignItems": "center", "gap": "12px", "minHeight": "44px", "minWidth": "44px", "padding": "8px 10px", "border": "0", "borderRadius": "12px", "background": "transparent", "fontFamily": "var(--font-body)", "fontSize": "10.5px", "letterSpacing": "0.3em", "fontWeight": "500", "color": soundColor, "cursor": "pointer", "transition": "color 0.4s ease", "WebkitTapHighlightColor": "transparent"}} className="ltt-hover-1">
      {isWide && <><span>{soundWord}</span></>}
      <span aria-hidden={"true"} style={{"display": "flex", "alignItems": "center", "gap": "3px", "height": "16px"}}>
        <span style={{"width": "1.5px", "borderRadius": "1px", "background": "currentColor", "height": bar1, "transition": "height 0.5s cubic-bezier(0.2, 0.7, 0.2, 1)"}}></span>
        <span style={{"width": "1.5px", "borderRadius": "1px", "background": "currentColor", "height": bar2, "transition": "height 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.05s"}}></span>
        <span style={{"width": "1.5px", "borderRadius": "1px", "background": "currentColor", "height": bar3, "transition": "height 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.1s"}}></span>
        <span style={{"width": "1.5px", "borderRadius": "1px", "background": "currentColor", "height": bar4, "transition": "height 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.15s"}}></span>
        <span style={{"width": "1.5px", "borderRadius": "1px", "background": "currentColor", "height": bar5, "transition": "height 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s"}}></span>
      </span>
    </button>
  </nav>

  <div aria-hidden={"true"} style={{"position": "fixed", "zIndex": "21", "top": "0", "right": "0", "bottom": "0", "width": "2px", "pointerEvents": "none", "opacity": "0", "transition": "opacity 0.6s ease"}} ref={railRef} className="scroll-rail">
    <div ref={railThumbRef} style={{"position": "absolute", "right": "0", "width": "2px", "top": "0", "height": "20%", "borderRadius": "2px", "background": "linear-gradient(to bottom, rgba(236,236,232,0), rgba(236,236,232,0.55) 30%, rgba(236,236,232,0.55) 70%, rgba(236,236,232,0))"}}></div>
  </div>

  <div ref={labelRef} aria-hidden={"true"} style={{"position": "absolute", "inset": "0", "zIndex": "3", "transition": "opacity 0.4s ease", "pointerEvents": "none", "overflow": "hidden"}}></div>

  <div style={{"position": "absolute", "zIndex": "6", "top": "max(30px, env(safe-area-inset-top))", "left": "max(24px, 4.6vw)", "right": "24px", "display": "flex", "flexDirection": "column", "gap": "18px", "pointerEvents": "none"}}>
    <div aria-hidden={"true"} style={{"height": "30px"}}></div>
    {isJourney && riding && !arrived && !panel && <FlightClocks elapsed={this.state.elapsed} beta={this.state.beta} legs={this.state.legs}
      total={routeById(this.state.routeId).T} clock={this.state.clock} select={id=>this.setClock(id)} />}
    {isJourney && !riding && <>
      <div className="route-caption" style={{"display": "flex", "flexDirection": "column", "gap": "6px", "opacity": captionOpacity, "transition": "opacity 1.4s ease"}}>
        <span style={{"fontSize": "13px", "letterSpacing": "0.3em", "fontWeight": "500", "color": "#f3ead8"}}>{routeCaps}</span>
        <span style={{"fontSize": "12px", "color": "var(--color-neutral-400)", "letterSpacing": "0.02em"}}>{captionSub}</span>
      </div>
    </>}
  </div>

  {showHero && <>
    <div className="intro" style={{"position": "absolute", "zIndex": "5", "left": "max(24px, 8vw)", "right": "24px", "top": heroTop, "transform": heroTf, "opacity": heroOpacity, "transition": "opacity 0.8s ease", "pointerEvents": heroPE, "display": "flex", "flexDirection": "column", "gap": "clamp(36px, 6.5vh, 76px)"}}>
      <h1 ref={h1Ref} style={{"margin": "-0.12em -0.14em -0.22em -0.04em", "padding": "0.12em 0.14em 0.22em 0.04em", "fontWeight": "300", "fontSize": heroFont, "lineHeight": "1.0", "letterSpacing": "-0.052em", "color": "#f2efe8", "willChange": "transform"}}>{"Even light has"}<br />{"a long "}<em style={{"fontFamily": "'Instrument Serif', Georgia, serif", "fontStyle": "italic", "fontWeight": "400", "letterSpacing": "-0.012em", "fontSize": "1.08em", "color": "#dfe9ea", "paddingRight": "0.04em"}}>{"way to g"}<span ref={oRef}>{"o."}</span></em></h1>
      <button ref={beginRef} type={"button"} onClick={begin} onMouseEnter={btnOn} onMouseLeave={btnOff} onFocus={btnOn} onBlur={btnOff} aria-label={"Begin the journey"} style={{"position": "relative", "alignSelf": "flex-start", "display": "flex", "alignItems": "center", "gap": "26px", "minHeight": "56px", "padding": "12px 6px 14px 4px", "border": "0", "background": "transparent", "color": "#dcecee", "fontFamily": "var(--font-body)", "fontWeight": "500", "fontSize": "clamp(12.5px, 1vw, 15.5px)", "cursor": "pointer", "overflow": "visible", "WebkitTapHighlightColor": "transparent"}}>
        <span aria-hidden={"true"} style={{"position": "relative", "width": "22px", "height": "22px", "flex": "none", "display": "grid", "placeItems": "center"}}>
          <span style={{"position": "absolute", "right": "50%", "top": "50%", "width": "46px", "height": "1px", "marginTop": "-0.5px", "transformOrigin": "right center", "transform": "scaleX(" + (trailS) + ")", "background": "linear-gradient(to right, rgba(200,236,240,0), rgba(220,244,246,0.85))", "transition": "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)", "opacity": dotOpacity}}></span>
          <span ref={dotRef} style={{"position": "relative", "display": "grid", "placeItems": "center", "transform": "translateX(" + (dotX) + ") scale(" + (dotScale) + ")", "transition": "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.2s ease", "opacity": dotOpacity, "filter": "drop-shadow(0 0 6px rgba(170,230,240,0.8)) drop-shadow(0 0 16px rgba(150,215,230,0.35))"}}>
            <svg width={"16"} height={"16"} viewBox={"0 0 24 24"} aria-hidden={"true"}><path d={"M12 0 C12.6 7.6 16.4 11.4 24 12 C16.4 12.6 12.6 16.4 12 24 C11.4 16.4 7.6 12.6 0 12 C7.6 11.4 11.4 7.6 12 0 Z"} fill={"#eefafb"}></path></svg>
          </span>
        </span>
        <span style={{"position": "relative", "color": ctaColor, "letterSpacing": ctaSpacing, "transition": "color 0.5s ease, letter-spacing 0.7s cubic-bezier(0.2, 0.7, 0.2, 1)"}}>{"BEGIN THE JOURNEY"}</span>
        <span aria-hidden={"true"} style={{"position": "absolute", "left": "52px", "right": "0", "bottom": "2px", "height": "1px", "overflow": "hidden", "background": "linear-gradient(to right, rgba(180,225,232,0), rgba(180,225,232," + (lineA) + ") 30%, rgba(180,225,232," + (lineA) + ") 70%, rgba(180,225,232,0))", "transition": "background 0.5s ease"}}>
          <span style={{"position": "absolute", "top": "0", "left": "0", "width": "34%", "height": "1px", "background": "linear-gradient(to right, rgba(230,250,252,0), rgba(236,252,253,0.95), rgba(230,250,252,0))", "opacity": "0", "animation": sweepAnim}}></span>
        </span>
      </button>
    </div>
  </>}

  <div ref={photonRef} aria-hidden={"true"} style={{"position": "fixed", "left": "0", "top": "0", "width": "140px", "height": "2px", "marginTop": "-1px", "pointerEvents": "none", "zIndex": "30", "opacity": "0", "borderRadius": "2px", "transformOrigin": "right center", "background": "linear-gradient(to right, rgba(255,226,180,0), rgba(255,242,218,0.95))", "boxShadow": "0 0 10px 2px rgba(255,200,130,0.3)"}}></div>

  {isJourney && <>
    {noGL && <>
      <div aria-hidden={"true"} style={{"position": "fixed", "opacity": 0.72, "pointerEvents": "none", "zIndex": "0", "left": "max(24px, 8vw)", "right": "max(24px, 8vw)", "top": "46%", "height": "1px", "background": "linear-gradient(to right, rgba(239,231,214,0), rgba(239,231,214,0.2) 8%, rgba(239,231,214,0.2) 92%, rgba(239,231,214,0))"}}>
        <div style={{"position": "absolute", "left": "0", "top": "-1px", "height": "3px", "width": pctCss, "background": "linear-gradient(to right, rgba(255,210,150,0), rgba(255,226,180,0.8))"}}></div>
        <div style={{"position": "absolute", "top": "-5px", "left": pctCss, "width": "10px", "height": "10px", "marginLeft": "-5px", "borderRadius": "50%", "background": "#fff2dc", "boxShadow": "0 0 16px 5px rgba(255,200,130,0.4)"}}></div>
        <span style={{"position": "absolute", "left": "0", "top": "18px", "fontSize": "12px", "letterSpacing": "0.16em", "color": "#efe7d6"}}>{originUpper}</span>
        <span style={{"position": "absolute", "right": "0", "top": "18px", "fontSize": "12px", "letterSpacing": "0.16em", "color": "#efe7d6"}}>{destUpper}</span>
        <span style={{"position": "absolute", "left": "0", "top": "40px", "fontSize": "11.5px", "color": "var(--color-neutral-500)"}}>{"Simplified view: 3D graphics are unavailable in this browser."}</span>
      </div>
    </>}

    {!riding && <div className="narration" aria-live={"polite"} style={{"position": "absolute", "zIndex": "5", "left": "max(24px, 5vw)", "right": "24px", "top": narrTop, "maxWidth": "460px", "display": "flex", "flexDirection": "column", "gap": "10px", "pointerEvents": "none", "transition": "opacity 1.4s ease", "opacity": narrOpacity, "textShadow": "0 0 28px rgba(0,0,0,0.85)"}}>
      {hasKicker && <>
        <span style={{"fontSize": "10.5px", "letterSpacing": "0.26em", "color": "#d9b878", "fontVariantNumeric": "tabular-nums"}}>{narrKicker}</span>
      </>}
      <p style={{"margin": "0", "fontSize": narrFont, "fontWeight": "300", "lineHeight": "1.4", "letterSpacing": "-0.005em", "color": "#f4eee2", "textWrap": "pretty"}}>{narrText}</p>
    </div>}

    {showArrival && <>
      <div className={riding ? "arrival ship-arrival" : "arrival"} style={{"position": "absolute", "zIndex": "6", "left": "max(24px, 5vw)", "right": "24px", "top": arrTop, "bottom": arrBottom, "transform": arrTransform, "maxWidth": "410px", "display": "flex", "flexDirection": "column", "gap": arrGap, "padding": arrPad, "margin": arrMargin}}>
        <span style={{"fontSize": "11px", "letterSpacing": "0.3em", "color": "#d9b878"}}>{"ARRIVED · "}{destUpper}{riding && (this.state.legs.some(leg => leg.beta !== this.state.beta) ? " · VARIED SPEED" : " · " + percent(this.state.beta) + "% c")}</span>
        <p style={{"margin": "0", "fontSize": "clamp(20px, 2.1vw, 28px)", "fontWeight": "300", "lineHeight": "1.3", "letterSpacing": "-0.015em", "color": "#f6efe2", "textWrap": "pretty"}}>{arrivalText}</p>
        <div style={{"display": "flex", "flexWrap": "wrap", "gap": "4px 18px", "fontSize": "13px", "color": "var(--color-neutral-300)", "fontVariantNumeric": "tabular-nums"}}>
          <span>{distanceTotal}</span>
          {riding ? <a href="/time-dilation">Why do the clocks differ? ↗</a> : <span>{travelTimeLong}</span>}
          {!riding && isWide && <><span style={{"color": "var(--color-neutral-400)"}}>{arrivalHow}</span></>}
        </div>
        {riding && <button type="button" className="clock-replay" onClick={() => {
          this.sectionRef.current?.scrollIntoView({block:'start', behavior:'instant'});
          this.setClock(this.state.clock === 'earth' ? 'ship' : 'earth', 'arrival');
          this.restart();
        }}>{this.state.clock === 'earth' ? 'Replay in onboard time' : 'Replay in Earth time'}</button>}
        {isNarrow && !riding && <>
          <button type={"button"} data-panel={"1"} onClick={togglePanel} style={{"alignSelf": "flex-start", "minHeight": "44px", "padding": "0 18px", "border": "1px solid #e6cf9f70", "borderRadius": "22px", "background": "transparent", "color": "#f3ead8", "fontFamily": "var(--font-body)", "fontSize": "13px", "letterSpacing": "0.04em", "cursor": "pointer"}}>{"Choose another route"}</button>
        </>}
        {isWide && <>
        <div style={{"display": "flex", "flexDirection": "column", "alignItems": "flex-start", "gap": "2px", "marginTop": "4px"}}>
          <span style={{"fontSize": "11px", "letterSpacing": "0.22em", "color": "var(--color-neutral-500)", "marginBottom": "4px"}}>{riding ? 'CONTINUE · ' + (this.state.clock === 'earth' ? 'EARTH TIME' : 'ON BOARD') : 'CONTINUE'}</span>
          {otherRoutes.map((o, index) => <React.Fragment key={o.label || index}>
            <button type={"button"} onClick={o.onSelect} style={{"display": "flex", "alignItems": "baseline", "gap": "12px", "minHeight": "40px", "padding": "6px 0", "border": "0", "background": "transparent", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "15px", "cursor": "pointer", "textAlign": "left"}} className="ltt-hover-2">
              <span>{o.label}</span>
              <span style={{"fontSize": "12.5px", "color": "var(--color-neutral-400)", "fontVariantNumeric": "tabular-nums"}}>{o.time}</span>
            </button>
          </React.Fragment>)}
          {!riding && <button type={"button"} onClick={restart} style={{"minHeight": "40px", "padding": "6px 0", "border": "0", "background": "transparent", "color": "var(--color-neutral-400)", "fontFamily": "var(--font-body)", "fontSize": "13px", "letterSpacing": "0.04em", "cursor": "pointer"}} className="ltt-hover-3">{"Replay this journey"}</button>}
        </div>
        </>}
      </div>
    </>}

    <div ref={this.controlsRef} className="controls" onFocusCapture={ctrlFocusIn} onBlurCapture={ctrlFocusOut} style={{"position": "fixed", "zIndex": "8", "left": "0", "right": "0", "bottom": "0", "padding": "56px max(20px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left))", "background": "transparent", "textShadow": "0 0 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.6)", "opacity": ctrlOpacity}}>
      <div style={{"maxWidth": "1100px", "margin": "0 auto", "position": "relative"}}>

        {!noGL && !panel && !arrived && <button type="button" className="ride-switch"
          onClick={()=>this.setView(riding ? 'cine' : 'ride','camera_button')}>
          <RideIcon />{riding ? 'Exit first person' : 'Ride the light'}
        </button>}
        {panel && <>
          <div data-panel={"1"} role={"dialog"} aria-label={"Journey details"} style={{"position": "absolute", "right": "0", "bottom": "calc(100% + 10px)", "width": "min(420px, 100%)", "maxHeight": "min(68svh, 620px)", "overflowY": "auto", "overscrollBehavior": "contain", "padding": "18px 20px 20px", "borderRadius": "16px", "background": "rgba(13,14,21,0.95)", "backdropFilter": "blur(14px)", "WebkitBackdropFilter": "blur(14px)", "boxShadow": "0 24px 60px rgba(0,0,0,0.6)", "display": "flex", "flexDirection": "column", "gap": "20px", "fontSize": "13px", "lineHeight": "1.5"}}>
            <div style={{"display": "flex", "alignItems": "center", "justifyContent": "space-between", "gap": "12px"}}>
              <h2 style={{"margin": "0", "fontSize": "15px", "fontWeight": "500", "letterSpacing": "0.02em", "color": "#f3ead8"}}>{"Journey details"}</h2>
              <button type={"button"} onClick={togglePanel} aria-label={"Close journey details"} style={{"width": "40px", "height": "40px", "display": "grid", "placeItems": "center", "border": "0", "borderRadius": "10px", "background": "transparent", "color": "var(--color-neutral-300)", "cursor": "pointer"}} className="ltt-hover-4"><svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"none"} stroke={"currentColor"} strokeWidth={"18"} strokeLinecap={"round"} aria-hidden={"true"}><line x1={"200"} y1={"56"} x2={"56"} y2={"200"}></line><line x1={"200"} y1={"200"} x2={"56"} y2={"56"}></line></svg></button>
            </div>

            <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}>
              <span style={{"fontSize": "10.5px", "letterSpacing": "0.22em", "color": "var(--color-neutral-500)"}}>{riding ? 'ROUTE · ' + (this.state.clock === 'earth' ? 'EARTH TIME' : 'ON BOARD') : 'ROUTE'}</span>
              <div role={"radiogroup"} aria-label={"Route"} style={{"display": "flex", "flexDirection": "column"}}>
                {routeItems.map((it, index) => <React.Fragment key={it.label || index}>
                  <button type={"button"} role={"radio"} aria-checked={it.checked} onClick={it.onSelect} style={{"display": "flex", "alignItems": "center", "justifyContent": "space-between", "gap": "14px", "minHeight": "48px", "padding": "8px 10px", "margin": "0 -10px", "border": "0", "borderRadius": "10px", "background": "transparent", "cursor": "pointer", "textAlign": "left", "fontFamily": "var(--font-body)"}} className="ltt-hover-5">
                    <span style={{"display": "flex", "alignItems": "center", "gap": "10px"}}>
                      <span style={{"width": "6px", "height": "6px", "borderRadius": "50%", "background": it.dot}}></span>
                      <span style={{"display": "flex", "flexDirection": "column"}}>
                        <span style={{"fontSize": "14.5px", "color": it.color}}>{it.label}</span>
                        <span style={{"fontSize": "11.5px", "color": "var(--color-neutral-500)"}}>{it.tag}</span>
                      </span>
                    </span>
                    <span style={{"fontSize": "12.5px", "color": "var(--color-neutral-300)", "fontVariantNumeric": "tabular-nums", "whiteSpace": "nowrap"}}>{it.time}</span>
                  </button>
                </React.Fragment>)}
              </div>
            </div>

            <div style={{"display": "flex", "flexDirection": "column", "gap": "8px"}}>
              <span style={{"fontSize": "10.5px", "letterSpacing": "0.22em", "color": "var(--color-neutral-500)"}}>{"PLAYBACK AND VIEW"}</span>
              <div style={{"display": "flex", "flexWrap": "wrap", "gap": "8px"}}>
                <button type={"button"} onClick={restart} style={{"minHeight": "40px", "padding": "8px 14px", "border": "0", "borderRadius": "10px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}} className="ltt-hover-6">{"Restart"}</button>
                <button type={"button"} onClick={jump} disabled={arrived} style={{"minHeight": "40px", "padding": "8px 14px", "border": "0", "borderRadius": "10px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer", "opacity": jumpOpacity}} className="ltt-hover-7">{"Jump to arrival"}</button>
              </div>
              <div className="camera-modes" role={"radiogroup"} aria-label={"Camera view"} style={{"display": "flex", "width": "fit-content", "borderRadius": "10px", "background": "rgba(239,231,214,0.04)", "overflow": "hidden"}}>
                <button type={"button"} role={"radio"} aria-checked={vCineAria} onClick={setViewCine} style={{"minHeight": "40px", "padding": "8px 14px", "border": "0", "background": vCineBg, "color": vCineColor, "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}}>{"Cinematic"}</button>
                {!noGL && <button type="button" role="radio" aria-checked={riding} onClick={()=>this.setView('ride')}>First person</button>}
                <button type={"button"} role={"radio"} aria-checked={vOvAria} onClick={setViewOverview} style={{"minHeight": "40px", "padding": "8px 14px", "border": "0", "background": vOvBg, "color": vOvColor, "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}}>{"Overview"}</button>
              </div>
            </div>

            <div className="clock-guide">
              <strong>How fast is your clock?</strong>
              <p>At {percent(this.state.beta)}% of light speed, one second on board spans about {clockRatio(this.state.beta)} seconds in Earth’s frame. Your watch ticks normally. You measure a shorter distance to your destination.</p>
              <p>Change speed in flight and both clocks keep the time already elapsed. After arrival, choose another speed to compare the whole trip. We treat both endpoints as stationary in the Earth frame and ignore gravity and acceleration.</p>
              <a href="/time-dilation">Explore time dilation ↗</a>
            </div>
            <dl style={{"margin": "0", "display": "grid", "gridTemplateColumns": "auto minmax(0, 1fr)", "gap": "7px 18px", "fontVariantNumeric": "tabular-nums"}}>
              <dt style={{"color": "var(--color-neutral-500)"}}>{riding ? 'Elapsed · ' + (this.state.clock === 'earth' ? 'Earth' : 'ship') : 'Elapsed'}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{elapsedText}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{riding ? 'Remaining · ' + (this.state.clock === 'earth' ? 'Earth' : 'ship') : 'Remaining'}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{remainingText}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{"Distance travelled"}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{distanceDone}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{"Distance remaining"}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{distanceLeft}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{"Total distance"}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{distanceTotal}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{"Light travel time"}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{travelTimeLong}</dd>
              <dt style={{"color": "var(--color-neutral-500)"}}>{"Playback"}</dt><dd style={{"margin": "0", "color": "#efe7d6"}}>{speedLong}</dd>
            </dl>

            <div style={{"display": "flex", "flexWrap": "wrap", "gap": "8px"}}>
              <button type={"button"} onClick={toggleSound} aria-pressed={soundPressed} style={{"display": "flex", "alignItems": "center", "gap": "8px", "minHeight": "40px", "padding": "8px 14px", "border": "0", "borderRadius": "10px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}} className="ltt-hover-8">
                <svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"none"} stroke={"currentColor"} strokeWidth={"16"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}><path d={"M80 168H32a8 8 0 0 1-8-8V96a8 8 0 0 1 8-8h48l72-56v192Z"}></path><path d={"M192 104a32 32 0 0 1 0 48"}></path></svg>
                <span>{soundLabel}</span>
              </button>
              <button type={"button"} onClick={share} style={{"display": "flex", "alignItems": "center", "gap": "8px", "minHeight": "40px", "padding": "8px 14px", "border": "0", "borderRadius": "10px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}} className="ltt-hover-9">
                <svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"none"} stroke={"currentColor"} strokeWidth={"16"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}><polyline points={"86 82 128 40 170 82"}></polyline><line x1={"128"} y1={"152"} x2={"128"} y2={"40"}></line><path d={"M176 104h24a8 8 0 0 1 8 8v96a8 8 0 0 1-8 8H56a8 8 0 0 1-8-8v-96a8 8 0 0 1 8-8h24"}></path></svg>
                <span>{"Share this journey"}</span>
              </button>
            </div>
            {hasToast && <>
              <p role={"status"} style={{"margin": "-10px 0 0", "fontSize": "12.5px", "color": "#d9b878", "overflowWrap": "anywhere"}}>{toast}</p>
            </>}

            <div style={{"display": "flex", "flexDirection": "column", "gap": "8px", "color": "var(--color-neutral-300)"}}>
              <span style={{"fontSize": "10.5px", "letterSpacing": "0.22em", "color": "var(--color-neutral-500)"}}>{"ABOUT THIS VIEW"}</span>
              <p style={{"margin": "0"}}>{scaleNote}</p>
              <p style={{"margin": "0"}}>{routeNote}{" These are averages, not today’s live positions, and each route is shown on its own."}</p>
              <p style={{"margin": "0"}}>A photon has no rest frame, so the first-person clocks describe a spacecraft. We zoom in on the sky ahead to show how stars appear to crowd together. The trails are artistic. The light pulse in the other views travels at 299,792.458 km/s.</p>
              {reduced && <><p style={{"margin": "0"}}>{"Reduced motion is on: the camera cuts instead of moving and ambient motion is paused."}</p></>}
              <p style={{"margin": "0", "color": "var(--color-neutral-500)"}}>{"Space plays or pauses. Arrow keys move the progress bar when it has focus."}</p>
              <a href={"#about"} onClick={closePanel} style={{"fontSize": "13px"}}>{"About the journey and sources"}</a>
            </div>
          </div>
        </>}

        {isWide && <>
          <div style={{"display": "flex", "alignItems": "center", "gap": "14px"}}>
            <button type={"button"} onClick={togglePlay} aria-label={playLabel} style={{"flex": "none", "width": "44px", "height": "44px", "display": "grid", "placeItems": "center", "border": "0", "borderRadius": "50%", "background": "rgba(239,231,214,0.08)", "color": "#f6efe2", "cursor": "pointer"}} className="ltt-hover-10">
              {playingUi && <><svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"currentColor"} aria-hidden={"true"}><rect x={"60"} y={"40"} width={"44"} height={"176"} rx={"10"}></rect><rect x={"152"} y={"40"} width={"44"} height={"176"} rx={"10"}></rect></svg></>}
              {pausedUi && <><svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"currentColor"} aria-hidden={"true"}><path d={"M80 42.5c0-9.4 10.3-15.2 18.3-10.3l136 85.5c7.5 4.7 7.5 15.6 0 20.3l-136 85.5C90.3 228.4 80 222.6 80 213.2Z"}></path></svg></>}
            </button>
            <button type={"button"} data-panel="1" onClick={togglePanel} aria-label={routeAria} style={{"flex": "none", "minHeight": "44px", "padding": "0 6px", "border": "0", "background": "transparent", "color": "#f3ead8", "fontFamily": "var(--font-body)", "fontSize": "12px", "fontWeight": "500", "letterSpacing": "0.24em", "cursor": "pointer", "whiteSpace": "nowrap"}} className="ltt-hover-11">{routeCaps}</button>
            <div ref={trackRef} role={"slider"} tabIndex={"0"} aria-label={"Journey progress"} aria-valuemin={"0"} aria-valuemax={"100"} aria-valuenow={pctInt} aria-valuetext={progressText} onPointerDown={onTrackDown} onPointerMove={onTrackMove} onPointerUp={onTrackUp} onLostPointerCapture={onTrackUp} onPointerCancel={onTrackUp} onKeyDown={onTrackKey} style={{"flex": "1 1 auto", "position": "relative", "height": "32px", "cursor": "pointer", "touchAction": "none", "borderRadius": "4px"}}>
              <div style={{"position": "absolute", "left": "0", "right": "0", "top": "15.5px", "height": "1px", "background": "rgba(239,231,214,0.18)"}}></div>
              <div style={{"position": "absolute", "left": "0", "top": "15px", "height": "2px", "width": pctCss, "background": "linear-gradient(to right, rgba(217,184,120,0.25), rgba(240,214,164,0.9))"}}></div>
              <div style={{"position": "absolute", "top": "12px", "left": pctCss, "width": "8px", "height": "8px", "marginLeft": "-4px", "borderRadius": "50%", "background": "#fff3dc", "boxShadow": "0 0 10px 3px rgba(255,200,130,0.4)"}}></div>
            </div>
            <div style={{"flex": "none", "display": "flex", "flexDirection": "column", "alignItems": "flex-end", "gap": "1px", "minWidth": "132px"}}>
              <span style={{"fontSize": "14px", "color": "#f3ead8", "fontVariantNumeric": "tabular-nums"}}>{remainingText}{" left"}</span>
              <span style={{"fontSize": "11px", "letterSpacing": "0.06em", "color": speedColor}}>{speedShort}</span>
            </div>
            {riding ? <CruiseSpeeds beta={this.state.beta} choose={v=>this.setCruise(v)} /> : (
              <div role={"radiogroup"} aria-label={"Playback speed"} style={{"flex": "none", "display": "flex", "gap": "2px"}}>
                <button type={"button"} role={"radio"} aria-checked={sp1Aria} onClick={setSpeed1} style={{"minWidth": "40px", "height": "40px", "padding": "0 8px", "border": "0", "borderRadius": "8px", "background": "transparent", "color": sp1Color, "boxShadow": "inset 0 -1px 0 " + (sp1Line), "fontFamily": "var(--font-body)", "fontSize": "13px", "fontVariantNumeric": "tabular-nums", "cursor": "pointer"}} className="ltt-hover-12">{"1×"}</button>
                <button type={"button"} role={"radio"} aria-checked={sp10Aria} onClick={setSpeed10} style={{"minWidth": "40px", "height": "40px", "padding": "0 8px", "border": "0", "borderRadius": "8px", "background": "transparent", "color": sp10Color, "boxShadow": "inset 0 -1px 0 " + (sp10Line), "fontFamily": "var(--font-body)", "fontSize": "13px", "fontVariantNumeric": "tabular-nums", "cursor": "pointer"}} className="ltt-hover-13">{"10×"}</button>
                <button type={"button"} role={"radio"} aria-checked={sp100Aria} onClick={setSpeed100} style={{"minWidth": "40px", "height": "40px", "padding": "0 8px", "border": "0", "borderRadius": "8px", "background": "transparent", "color": sp100Color, "boxShadow": "inset 0 -1px 0 " + (sp100Line), "fontFamily": "var(--font-body)", "fontSize": "13px", "fontVariantNumeric": "tabular-nums", "cursor": "pointer"}} className="ltt-hover-14">{"100×"}</button>
              </div>
            )}
            <button type={"button"} data-panel={"1"} onClick={togglePanel} aria-expanded={panelAria} style={{"flex": "none", "display": "flex", "alignItems": "center", "gap": "8px", "minHeight": "44px", "padding": "0 14px", "border": "0", "borderRadius": "22px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}} className="ltt-hover-15">
              <svg width={"15"} height={"15"} viewBox={"0 0 256 256"} fill={"none"} stroke={"currentColor"} strokeWidth={"16"} strokeLinecap={"round"} aria-hidden={"true"}><line x1={"40"} y1={"88"} x2={"216"} y2={"88"}></line><line x1={"40"} y1={"168"} x2={"216"} y2={"168"}></line><circle cx={"96"} cy={"88"} r={"16"} fill={"#0b0c12"}></circle><circle cx={"168"} cy={"168"} r={"16"} fill={"#0b0c12"}></circle></svg>
              <span>{"Journey details"}</span>
            </button>
          </div>
        </>}

        {isNarrow && <>
          <div className="compact-controls" style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}>
            <div style={{"display": "flex", "alignItems": "baseline", "justifyContent": "space-between", "gap": "12px"}}>
              <button type={"button"} data-panel="1" onClick={togglePanel} aria-label={routeAria} style={{"minHeight": "36px", "padding": "0", "border": "0", "background": "transparent", "color": "#f3ead8", "fontFamily": "var(--font-body)", "fontSize": "11.5px", "fontWeight": "500", "letterSpacing": "0.22em", "cursor": "pointer", "whiteSpace": "nowrap"}}>{routeCaps}</button>
              <span style={{"fontSize": "13px", "color": "#f3ead8", "fontVariantNumeric": "tabular-nums", "whiteSpace": "nowrap"}}>{remainingText}{" left · "}<span style={{"color": speedColor}}>{speedShort}</span></span>
            </div>
            <div ref={trackRef} role={"slider"} tabIndex={"0"} aria-label={"Journey progress"} aria-valuemin={"0"} aria-valuemax={"100"} aria-valuenow={pctInt} aria-valuetext={progressText} onPointerDown={onTrackDown} onPointerMove={onTrackMove} onPointerUp={onTrackUp} onLostPointerCapture={onTrackUp} onPointerCancel={onTrackUp} onKeyDown={onTrackKey} style={{"position": "relative", "height": "32px", "cursor": "pointer", "touchAction": "none"}}>
              <div style={{"position": "absolute", "left": "0", "right": "0", "top": "15.5px", "height": "1px", "background": "rgba(239,231,214,0.2)"}}></div>
              <div style={{"position": "absolute", "left": "0", "top": "15px", "height": "2px", "width": pctCss, "background": "linear-gradient(to right, rgba(217,184,120,0.25), rgba(240,214,164,0.9))"}}></div>
              <div style={{"position": "absolute", "top": "11px", "left": pctCss, "width": "10px", "height": "10px", "marginLeft": "-5px", "borderRadius": "50%", "background": "#fff3dc", "boxShadow": "0 0 10px 3px rgba(255,200,130,0.4)"}}></div>
            </div>
            <div className={riding ? "cruise-row" : undefined} style={{"display": "flex", "alignItems": "center", "gap": "8px"}}>
              <button type={"button"} onClick={togglePlay} aria-label={playLabel} style={{"flex": "none", "width": "48px", "height": "48px", "display": "grid", "placeItems": "center", "border": "0", "borderRadius": "50%", "background": "rgba(239,231,214,0.08)", "color": "#f6efe2", "cursor": "pointer"}}>
                {playingUi && <><svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"currentColor"} aria-hidden={"true"}><rect x={"60"} y={"40"} width={"44"} height={"176"} rx={"10"}></rect><rect x={"152"} y={"40"} width={"44"} height={"176"} rx={"10"}></rect></svg></>}
                {pausedUi && <><svg width={"16"} height={"16"} viewBox={"0 0 256 256"} fill={"currentColor"} aria-hidden={"true"}><path d={"M80 42.5c0-9.4 10.3-15.2 18.3-10.3l136 85.5c7.5 4.7 7.5 15.6 0 20.3l-136 85.5C90.3 228.4 80 222.6 80 213.2Z"}></path></svg></>}
              </button>
              {riding ? <CruiseSpeeds beta={this.state.beta} choose={v=>this.setCruise(v)} /> : (
                <div role={"radiogroup"} aria-label={"Playback speed"} style={{"display": "flex", "gap": "2px"}}>
                  <button type={"button"} role={"radio"} aria-checked={sp1Aria} onClick={setSpeed1} style={{"minWidth": "46px", "height": "46px", "border": "0", "borderRadius": "10px", "background": "transparent", "color": sp1Color, "boxShadow": "inset 0 -1px 0 " + (sp1Line), "fontFamily": "var(--font-body)", "fontSize": "14px", "cursor": "pointer"}}>{"1×"}</button>
                  <button type={"button"} role={"radio"} aria-checked={sp10Aria} onClick={setSpeed10} style={{"minWidth": "46px", "height": "46px", "border": "0", "borderRadius": "10px", "background": "transparent", "color": sp10Color, "boxShadow": "inset 0 -1px 0 " + (sp10Line), "fontFamily": "var(--font-body)", "fontSize": "14px", "cursor": "pointer"}}>{"10×"}</button>
                  <button type={"button"} role={"radio"} aria-checked={sp100Aria} onClick={setSpeed100} style={{"minWidth": "46px", "height": "46px", "border": "0", "borderRadius": "10px", "background": "transparent", "color": sp100Color, "boxShadow": "inset 0 -1px 0 " + (sp100Line), "fontFamily": "var(--font-body)", "fontSize": "14px", "cursor": "pointer"}}>{"100×"}</button>
                </div>
              )}
              <button type={"button"} data-panel={"1"} onClick={togglePanel} aria-expanded={panelAria} aria-label={"Journey details"} style={{"marginLeft": "auto", "flex": "none", "display": "flex", "alignItems": "center", "gap": "8px", "height": "46px", "padding": "0 14px", "border": "0", "borderRadius": "23px", "background": "rgba(239,231,214,0.06)", "color": "#efe7d6", "fontFamily": "var(--font-body)", "fontSize": "13px", "cursor": "pointer"}}>
                <svg width={"15"} height={"15"} viewBox={"0 0 256 256"} fill={"none"} stroke={"currentColor"} strokeWidth={"16"} strokeLinecap={"round"} aria-hidden={"true"}><line x1={"40"} y1={"88"} x2={"216"} y2={"88"}></line><line x1={"40"} y1={"168"} x2={"216"} y2={"168"}></line><circle cx={"96"} cy={"88"} r={"16"} fill={"#0b0c12"}></circle><circle cx={"168"} cy={"168"} r={"16"} fill={"#0b0c12"}></circle></svg>
                <span>{"Details"}</span>
              </button>
            </div>
          </div>
        </>}
      </div>
    </div>
  </>}

  <div ref={fadeRef} aria-hidden={"true"} style={{"position": "absolute", "inset": "0", "zIndex": "7", "background": "#06070c", "opacity": "0", "pointerEvents": "none"}}></div>
  <div aria-live={"polite"} style={{"position": "absolute", "width": "1px", "height": "1px", "overflow": "hidden", "clipPath": "inset(50%)"}}>{liveText}</div>
</section>

<main id={"about"} style={{"position": "relative", "zIndex": "1", "padding": "clamp(96px, 16vw, 200px) max(6vw, 24px) 48px", "maxWidth": "1240px", "margin": "0 auto"}}>
  <div style={{"maxWidth": "720px"}}>
    <div style={{"fontSize": "11px", "letterSpacing": "0.3em", "color": "#d9b878", "marginBottom": "16px"}}>{"ABOUT THE JOURNEY"}</div>
    <h2 style={{"fontSize": "clamp(28px, 3.6vw, 42px)", "fontWeight": "300", "letterSpacing": "-0.03em", "lineHeight": "1.12", "margin": "0 0 20px", "color": "#f4eee2", "textWrap": "balance"}}>{"How long does light take to travel across the solar system?"}</h2>
    <p style={{"fontSize": "17px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0 0 64px", "textWrap": "pretty"}}>{"Light travels at 299,792.458 kilometres per second in a vacuum. At that speed, a pulse takes 1.28 seconds to go from Earth to the Moon. Sunlight takes about 8 minutes 19 seconds to reach Earth, 12 minutes 41 seconds to reach Mars and 43 minutes 17 seconds to reach Jupiter. Try the speed of light simulator above in real time, or speed up playback by 10× or 100×."}</p>

    <div style={{"display": "flex", "flexDirection": "column", "gap": "48px"}}>
      <article>
        <h3 style={{"fontSize": "21px", "margin": "0 0 10px", "color": "#f3ead8"}}>{"How long does sunlight take to reach Earth?"}</h3>
        <p style={{"fontSize": "16px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0", "textWrap": "pretty"}}>{"About 8 minutes and 19 seconds. That uses the average Earth–Sun distance of 149,597,870.7 km, one astronomical unit. Earth’s orbit is slightly elliptical, so the trip ranges from about 8 minutes 11 seconds in early January, when Earth is closest to the Sun, to about 8 minutes 27 seconds in early July. The Sun you see in the sky is the Sun as it was that long ago."}</p>
      </article>
      <article>
        <h3 style={{"fontSize": "21px", "margin": "0 0 10px", "color": "#f3ead8"}}>{"How long does light take to reach the Moon?"}</h3>
        <p style={{"fontSize": "16px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0", "textWrap": "pretty"}}>{"About 1.3 seconds. At the Moon’s average distance of 384,400 km, light takes 1.28 seconds. The Moon’s orbit carries it between roughly 363,000 and 406,000 km from Earth, which puts the trip between about 1.21 and 1.35 seconds. Scientists still time it directly, by firing laser pulses at reflectors left on the lunar surface and measuring how long the light takes to come back."}</p>
      </article>
      <article>
        <h3 style={{"fontSize": "21px", "margin": "0 0 10px", "color": "#f3ead8"}}>{"Why does light take time to travel?"}</h3>
        <p style={{"fontSize": "16px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0", "textWrap": "pretty"}}>{"Light moves at a finite speed. In a vacuum it covers 299,792.458 km every second, a value fixed exactly because it is used to define the metre. Nothing that carries information travels faster. On Earth the delay is too small to notice, but across the solar system it adds up to minutes and then hours. The first estimate came in 1676, when Ole Rømer noticed that eclipses of Jupiter’s moon Io arrived early or late depending on how far Earth was from Jupiter."}</p>
      </article>
      <article>
        <h3 style={{fontSize:'21px',margin:'0 0 10px',color:'#f3ead8'}}>What if you could fly almost as fast as light?</h3>
        <p style={{fontSize:'16px',lineHeight:1.65,color:'var(--color-neutral-300)',margin:0}}>Your watch would tick normally. Over the same trip, less time would pass for you than in Earth’s frame. A spacecraft can approach light speed, but it can never reach it.</p>
      </article>
      <article>
        <h3 style={{"fontSize": "21px", "margin": "0 0 10px", "color": "#f3ead8"}}>{"Are the distances and planet sizes shown to scale?"}</h3>
        <p style={{"fontSize": "16px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0 0 12px", "textWrap": "pretty"}}>{"Partly. Journey times always come from the real average distance. The cinematic view is illustrative: the space behind and ahead of the pulse is compressed so the Sun and the destination stay readable, and the bodies are enlarged. The Overview places the pulse along the route at a uniform scale, so its position matches the fraction of the journey completed. At true scale the Sun is about 109 times wider than Earth and Earth sits about 107 Sun-widths away, so Earth would be smaller than a pixel on most screens."}</p>
        <p style={{"fontSize": "16px", "lineHeight": "1.65", "color": "var(--color-neutral-300)", "margin": "0", "textWrap": "pretty"}}>{"On the Earth–Moon route, Cinematic and Overview show both bodies and the distance between them to scale. Only the pulse is enlarged. First person compresses distance on every route to keep the destination visible."}</p>
      </article>
    </div>
  </div>

  <div style={{"marginTop": "88px", "maxWidth": "860px"}}>
    <h2 style={{"fontSize": "24px", "fontWeight": "400", "letterSpacing": "-0.015em", "margin": "0 0 16px", "color": "#f3ead8"}}>{"Every route at a glance"}</h2>
    <p style={{color:'var(--color-neutral-300)',lineHeight:1.55}}>Choose a route to see how the travel time is calculated and try it in the simulator.</p>
    <ul className="route-list" aria-label="Route comparison">
      {ROUTES.map(route => (
        <li key={route.id}>
          <div className="route-summary">
            <a href={'/light-travel-time/' + route.slug}>{route.label}<span aria-hidden="true"> ↗</span></a>
            <span><span className="sr-only">Light time </span>{durShort(route.T)}</span>
          </div>
          <dl>
            <div><dt>Average distance</dt><dd>{Math.round(route.km).toLocaleString('en-US')} km</dd></div>
            <div><dt>Time range</dt><dd>{route.range}</dd></div>
          </dl>
        </li>
      ))}
    </ul>
    <div className="route-table" role="region" aria-label="Route comparison">
      <table className={"table"} style={{"width": "100%", "tableLayout": "fixed", "fontSize": "clamp(12px, 3.2vw, 15px)", "fontVariantNumeric": "tabular-nums", "overflowWrap": "anywhere"}}>
        <thead><tr><th scope={"col"}>{"Route"}</th><th scope={"col"}>{"Average distance"}</th><th scope={"col"}>{"Light time"}</th><th scope={"col"}>{"Range"}</th></tr></thead>
        <tbody>
          {ROUTES.map(route => (
            <tr key={route.id}>
              <td><a href={'/light-travel-time/' + route.slug}>{route.label}</a></td>
              <td>{Math.round(route.km).toLocaleString('en-US')} km</td>
              <td>{durShort(route.T)}</td>
              <td>{route.range}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>

  <div style={{"marginTop": "88px", "display": "grid", "gridTemplateColumns": "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", "gap": "48px 64px", "maxWidth": "1080px"}}>
    <div>
      <h2 style={{"fontSize": "24px", "fontWeight": "400", "letterSpacing": "-0.015em", "margin": "0 0 16px", "color": "#f3ead8"}}>{"Methodology"}</h2>
      <ul style={{"margin": "0", "paddingLeft": "18px", "display": "flex", "flexDirection": "column", "gap": "10px", "fontSize": "14.5px", "lineHeight": "1.6", "color": "var(--color-neutral-300)"}}>
        <li>{"Travel time is distance divided by 299,792.458 km/s. Playback follows the clock, not the frame rate, so a slow device shows the same timing as a fast one."}</li>
        <li>{"Distances are representative averages (orbital semi-major axes). They are not today’s positions, and the planets are not lined up: each route is a separate, illustrative journey."}</li>
        <li>{"Accelerated playback is always labelled. At 1× the pulse moves in real time. In first person, choose which clock runs in real time. The short camera move after “Begin the journey” is a transition; the journey clock starts at departure."}</li>
        <li>{"In first person, choose a speed from 50% to 99.99% of light speed. For each leg we divide distance by ship speed to get Earth time, then multiply by √(1 − v²/c²) for onboard time. Each clock adds up its times across all legs. We magnify the sky to show relativistic aberration. The light trails illustrate motion."}</li>
        <li>{"Surfaces use Solar System Scope textures based on NASA imagery. Parts of the Earth map are filled with similar invented terrain, so treat the surfaces as faithful impressions rather than maps."}</li>
        <li>{"During longer journeys a short fact appears for every minute of light travel. They describe the destination and light itself; dates and figures come from NASA mission and fact-sheet pages."}</li>
        <li>{"Ambient sound is off until you switch it on. It is synthesised in your browser; no recordings are used."}</li>
      </ul>
    </div>
    <div>
      <h2 style={{"fontSize": "24px", "fontWeight": "400", "letterSpacing": "-0.015em", "margin": "0 0 16px", "color": "#f3ead8"}}>{"Sources and credits"}</h2>
      <ul style={{"margin": "0", "paddingLeft": "18px", "display": "flex", "flexDirection": "column", "gap": "10px", "fontSize": "14.5px", "lineHeight": "1.6", "color": "var(--color-neutral-300)"}}>
        <li><a href={"https://physics.nist.gov/cuu/Constants/Value/c.html"} rel={"noopener"} target={"_blank"}>{"NIST, CODATA: speed of light in vacuum"}</a></li>
        <li><a href={"https://www.iau.org/static/resolutions/IAU2012_English.pdf"} rel={"noopener"} target={"_blank"}>{"IAU 2012 Resolution B2: the astronomical unit"}</a></li>
        <li><a href={"https://nssdc.gsfc.nasa.gov/planetary/factsheet/"} rel={"noopener"} target={"_blank"}>{"NASA NSSDCA: Planetary Fact Sheet (Mars and Jupiter distances, perihelion and aphelion)"}</a></li>
        <li><a href={"https://science.nasa.gov/moon/facts/"} rel={"noopener"} target={"_blank"}>{"NASA Science · Moon facts"}</a></li>
        <li>{"Sun, Earth, Moon, Mars and Jupiter textures: "}<a href={"https://www.solarsystemscope.com/textures/"} rel={"noopener"} target={"_blank"}>{"Solar System Scope"}</a>{", licensed "}<a href={"https://creativecommons.org/licenses/by/4.0/"} rel={"noopener"} target={"_blank"}>{"CC BY 4.0"}</a>{", via "}<a href={"https://commons.wikimedia.org/wiki/Category:Solar_System_Scope"} rel={"noopener"} target={"_blank"}>{"Wikimedia Commons"}</a></li>
        <li>{"Behind the catalogued stars, a fainter layer of up to 42,000 points (fewer on phones) is generated to follow the Milky Way’s density. Those points are illustrative, not real stars. The catalogue supplies the stars’ directions. In first person, their apparent positions shift with the camera’s simulated speed. Before you start a journey, scrolling turns Earth and moves the view across the Milky Way. This motion is illustrative."}</li>
        <li>{"Up to 28,424 stars down to magnitude 7.6, slightly fainter than the naked-eye limit. Positions, magnitudes and colours: Hipparcos and Tycho catalogue data via "}<a href={"https://github.com/ofrohn/d3-celestial"} rel={"noopener"} target={"_blank"}>{"d3-celestial"}</a>{" (BSD 3-Clause). The Milky Way glow is an approximation placed using galactic coordinates, not a photograph."}</li>
        <li>{"3D rendering: "}<a href={"https://threejs.org"} rel={"noopener"} target={"_blank"}>{"three.js"}</a>{" (MIT licence)"}</li>
      </ul>
    </div>
  </div>
</main>

<footer style={{"position": "relative", "zIndex": "1", "padding": "56px max(6vw, 20px) max(40px, env(safe-area-inset-bottom))", "maxWidth": "1240px", "margin": "0 auto", "display": "flex", "flexWrap": "wrap", "gap": "12px 32px", "justifyContent": "space-between", "alignItems": "center", "fontSize": "13px", "color": "var(--color-neutral-500)"}}>
  <a className={"support-footer"} href={"https://buymeacoffee.com/lighttakestime"} target={"_blank"} rel={"noopener noreferrer"}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M4 8h13v6a6.5 6.5 0 0 1-13 0V8Zm13 1h2a3 3 0 1 1-2 5M3 22h16M8 2v3M13 1v4" /></svg>{" Buy me a coffee "}<span aria-hidden={"true"}>{"↗"}</span></a>
<div className="privacy-links"><button type="button" data-cookie-settings="">Cookie settings</button><a href="/privacy">Privacy &amp; cookies</a></div>
    <a href={"https://evanchristidis.com"} rel={"noopener"} onClick={onCredit} aria-label={"Website by Evan Christidis, visit evanchristidis.com"} style={{"display": "flex", "alignItems": "center", "gap": "14px", "minHeight": "44px", "textDecoration": "none", "color": "rgba(214,214,220,0.72)", "transition": "color 0.4s ease"}} className="ltt-hover-16">
    <span style={{"fontFamily": "'Instrument Serif', Georgia, serif", "fontStyle": "italic", "fontSize": "19px", "letterSpacing": "0.005em", "lineHeight": "1"}}>{"Website by Evan."}</span>
    <img src={"/assets/evan-mark.png"} alt="" width={"26"} height={"26"} style={{"flex": "none", "display": "block", "width": "26px", "height": "26px"}} />
  </a>
</footer>
</div>

    );
  }
}

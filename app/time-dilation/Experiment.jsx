'use client';
import { useEffect, useRef, useState } from 'react';
import { apparentAngle, compareClocks, EARTH_YEARS, MAX_BETA } from '../../lib/relativity.mjs';
import { createSky } from './sky';

const percent = n => Number((100 * n).toFixed(2)) + '%';
const format = years => years.toFixed(2);
const emit = (name,beta,source) => window.dispatchEvent(new CustomEvent('lighttakestime:event',
  {detail:{name,beta,source}}));

function Sky({beta}) {
  const [zoomed, setZoomed] = useState(false);
  const closeUp = beta >= .99 && zoomed;
  const zoom = closeUp ? 10 : 1;
  useEffect(() => { if (beta < .99) setZoomed(false); }, [beta]);
  const ref = useRef(null), sky = useRef(null);
  useEffect(() => {
    sky.current = createSky(ref.current);
    return () => sky.current?.destroy();
  }, []);
  useEffect(() => { sky.current?.render(beta, zoom); }, [beta, zoom]);
  const angle = apparentAngle(Math.PI/2, beta) * 180/Math.PI;
  const radius = 39.5 * angle * zoom / 90;
  return <div className="td-sky">
    <div role="img" className="td-map" aria-label={'Looking forward. A star originally 90 degrees to your right appears ' + angle.toFixed(1) + ' degrees from straight ahead.'}>
    <canvas ref={ref} aria-hidden="true" />
    <div className="td-grid" aria-hidden="true">
      {[1,2,3].map(n => <span key={n} style={{width:79*n/3 + '%'}} />)}
      <i className="td-axis" />
      <i className="td-bow" />
      <i className="td-trace" style={{width: (39.5-radius)+'%'}} />
      <i className="td-beacon" style={{left:(50+radius)+'%'}} />
    </div>
    </div>
    <div className="td-bearing">
      <span>Guide star &nbsp;·&nbsp; {angle.toFixed(1)}° from ahead</span>
      {beta >= .99 && <button aria-pressed={closeUp} onClick={()=>{
        emit(closeUp ? 'relativity_zoom_out' : 'relativity_zoom_in', beta);
        setZoomed(!closeUp);
      }}>{closeUp ? 'Zoom out' : 'Zoom 10×'}</button>}
    </div>
  </div>;
}

function Dial({name, years, ship}) {
  return <div className={'td-dial' + (ship ? ' onboard' : '')}>
    <svg viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r="67" strokeWidth="4" pathLength="100" strokeDasharray=".14 1.86" opacity=".46" />
      <circle cx="70" cy="70" r="61" strokeWidth="1.25" opacity=".16" />
      <circle cx="70" cy="70" r="61" strokeWidth="1.7" pathLength="100" strokeDasharray={10*years + ' 100'} transform="rotate(-90 70 70)" />
      <circle cx="70" cy="9" r="2" fill="currentColor" transform={'rotate(' + years*36 + ' 70 70)'} />
    </svg>
    <div><span>{name}</span><strong>{format(years)}</strong>years</div>
  </div>;
}

export default function Experiment() {
  const [beta, setBeta] = useState(.8);
  const [years, setYears] = useState(EARTH_YEARS);
  const [running, setRunning] = useState(false);
  const transition = useRef(0);
  const selected = useRef(beta);
  const clocks = compareClocks(beta, years);
  const total = compareClocks(beta);
  useEffect(() => () => cancelAnimationFrame(transition.current), []);
  useEffect(() => {
    if (!running) return;
    let frame, previous = null;
    const pause = () => { if (document.hidden) setRunning(false); };
    function tick(now) {
      if (previous !== null) {
        const elapsed = (now - previous) / 1000;
        setYears(t => Math.min(EARTH_YEARS, t + elapsed));
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', pause);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', pause); };
  }, [running]);
  useEffect(() => {
    if (running && years >= EARTH_YEARS) {
      emit('relativity_complete',selected.current);
      setRunning(false);
    }
  }, [years,running]);

  function choose(value, animate = false) {
    if (animate && value !== selected.current) emit('relativity_speed_changed',value,'preset');
    selected.current = value;
    // A speed change sets up a new constant-speed trip, never a clock running backwards.
    setRunning(false);
    setYears(EARTH_YEARS);
    cancelAnimationFrame(transition.current);
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBeta(value);
      return;
    }
    // Interpolate rapidity to give the last few percent enough screen time.
    const start = performance.now(), from = Math.atanh(beta), to = Math.atanh(value);
    function step(now) {
      const t = Math.max(0, Math.min(1, (now-start)/650));
      setBeta(t === 1 ? value : Math.tanh(from + (to-from)*t*t*(3-2*t)));
      if (t < 1) transition.current = requestAnimationFrame(step);
    }
    transition.current = requestAnimationFrame(step);
  }
  function toggle() {
    if (years === EARTH_YEARS) { setYears(0); emit('relativity_play',selected.current); }
    else emit(running ? 'relativity_pause' : 'relativity_resume', selected.current);
    setRunning(!running);
  }
  return <section className="td-lab" aria-label="Time dilation simulator">
    <div className="td-view">
      <Sky beta={beta} />
      <Dial name="On Earth" years={clocks.earth} />
      <Dial name="On board" years={clocks.ship} ship />
    </div>
    <div className="td-panel">
      <div className="td-speed">
        <label htmlFor="td-velocity">Ship speed</label>
        <span><b>{percent(beta)}</b> of light speed</span>
      </div>
      <input id="td-velocity" type="range" min="0" max={MAX_BETA*100} step=".01"
        value={(beta*100).toFixed(2)} aria-valuetext={percent(beta)+' of light speed'}
        style={{'--progress': beta/MAX_BETA*100+'%'}} onChange={e=>choose(e.target.valueAsNumber/100)} />
      <div className="td-presets" aria-label="Speed presets" role="group">
        {[0, .8, .95, .99, MAX_BETA].map(v=>
          <button key={v} aria-pressed={beta===v} onClick={()=>choose(v,true)}>{percent(v)}</button>)}
      </div>
      <div className="td-play">
        <button onClick={toggle}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path fill="currentColor" d={running ? 'M3 2h3v12H3z M10 2h3v12h-3z' : 'M3 1L15 8L3 15Z'}/>
          </svg>
          {running ? 'Pause clocks' : years === EARTH_YEARS ? 'Play 10 years' : 'Resume clocks'}
        </button>
        {years < EARTH_YEARS && <button className="td-end" onClick={()=>{emit('relativity_skip',selected.current);setRunning(false);setYears(EARTH_YEARS);}}>Skip to end</button>}
        <small>1 second = 1 Earth year</small>
      </div>
      <p className="td-result" aria-live="polite" aria-atomic="true">
        {beta===0 ? 'At rest relative to Earth, both clocks keep the same time.' :
          <>In <strong>10 Earth years</strong>, you age <strong>{format(total.ship)} years</strong> on board{total.ship < 1 && <> (about {Math.round(total.ship*365.25)} days)</>}. Your ship covers {Number(total.distance.toFixed(3))} {total.distance === 1 ? 'light-year' : 'light-years'} in Earth’s frame.</>}
      </p>
    </div>
    <div id="analytics-slot" />
    <details onToggle={e=>{if(e.currentTarget.open) emit('relativity_formula_opened',selected.current);}}>
      <summary>How are the clocks calculated?</summary>
      <p>Divide speed <i>v</i> by light speed <i>c</i>. The closer that fraction gets to one, the smaller the fraction of Earth time that passes on board.</p>
      <p className="td-formula">Ship time = Earth time × √(1 − (v/c)²)</p>
      <p>At {percent(beta)} of light speed, the Lorentz factor γ is {total.gamma.toFixed(3)}. Dividing 10 years by γ gives {format(total.ship)} years on board.</p>
      <p>Changing speed resets both dials to the end of a new constant-speed trip. The blue dial shows time between departure and arrival according to clocks synchronised in Earth’s frame. The gold dial shows the time that passes on the ship’s own clock. They leave out signal delays, acceleration, gravity and any return trip. One full circle represents ten years.</p>
    </details>
  </section>;
}

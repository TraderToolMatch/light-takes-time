import { pageMetadata, simulator, website } from '../../lib/seo';
import { absolute } from '../../lib/site-url';
import SupportPrompt from '../../components/SupportPrompt';
import StructuredData from '../../components/StructuredData';
import Experiment from './Experiment';
import './relativity.css';

const path = '/time-dilation';
const description = 'Compare ten years on Earth with time aboard a spacecraft. Adjust your speed and see how relativistic aberration changes the apparent positions of the stars.';
export const metadata = pageMetadata(path, 'Time Dilation Simulator | Light Takes Time', description);
const resource = {
  ...simulator, '@id': absolute(path + '#simulator'), url: absolute(path),
  name: 'Time dilation simulator', description,
  teaches: 'Explore time dilation and stellar aberration in special relativity.',
};

export default function Relativity() {
  return <div className="td">
    <StructuredData nodes={[website, resource]} />
    <nav aria-label="Site">
      <a href="/"><img src="/assets/light-mark.svg" width="32" height="32" alt="" />Light Takes Time</a>
      <a href="/">← Light journey</a>
    </nav>
    <main>
      <header>
        <h1>Ten years <em>on Earth.</em></h1>
        <p>How much would you age on a spaceship? Change your speed and watch the sky ahead.</p>
      </header>
      <Experiment />
      <div className="td-flight">
        <a href="/?view=ride">Ride the light <span aria-hidden="true">↗</span></a>
        <p>Choose a speed from 50% to 99.99% of light speed and compare your watch with Earth time as you fly from the Sun to Earth.</p>
      </div>
      <article>
        <h2>Would you feel time slow down?</h2>
        <p>Your heartbeat feels normal. So does every tick of your watch. But compare the same trip using Earth’s clocks and your watch, and you’ll find a difference. At 80% of light speed, six years pass for you during ten Earth years. Physicists call this <strong>time dilation</strong>.</p>
        <p>If you flew out and back at that speed, spending five Earth years each way with an idealised instant turnaround, you’d meet a friend who had aged ten years while you had aged six. That’s a way to travel into Earth’s future. Both of you still move forward in time.</p>
        <h2>Why do the stars crowd together?</h2>
        <p>Set the speed to 0%. The gold star is directly to your right, 90° from the direction of travel. Now try 99%. The star now appears just 8.1° from the central crosshair. Zoom in to see how tightly the stars cluster ahead.</p>
        <p>Your motion changes the direction from which starlight appears to arrive. This is <strong>relativistic aberration</strong>. The stars themselves don’t have to move or bend for this to happen. The effect comes from how you measure the incoming light.</p>
        <details>
          <summary>How the sky map works</summary>
          <p>Each ring marks another 30° from the centre, or 3° when you zoom in at speeds of 99% and above. We plot direction on a flat map, with radius proportional to the angle θ′ seen on board. For a star at angle θ in Earth’s sky, cos θ′ = (cos θ + v/c) ÷ (1 + (v/c) cos θ).</p>
          <p>The map uses a bright subset of the <a href="https://github.com/ofrohn/d3-celestial">Hipparcos and Tycho catalogues via d3-celestial</a>, with an illustrative Milky Way, guide star and fallback sky. It treats stars as distant and fixed. Colour and brightness are illustrative. A real observer would also measure shifts in the light’s frequency and intensity.</p>
        </details>
        <h2>What would a photon see?</h2>
        <p>There’s no valid frame of reference in which a photon is at rest. The proper time along light’s path is zero, but we can’t put a clock or a camera in that frame. A ship with mass can get closer and closer to light speed without ever reaching it. That’s why the slider stops at 99.99%.</p>
        <p className="td-reading">Further reading &nbsp;·&nbsp; <a href="https://scholar.harvard.edu/files/david-morin/files/relativity_chap_1.pdf#page=21">Time dilation</a> &nbsp;·&nbsp; <a href="https://webhome.phy.duke.edu/~hsg/264L/files/lectures/lecture-notes-2015-09-16.pdf#page=3">Stellar aberration</a> &nbsp;·&nbsp; <a href="https://van.physics.illinois.edu/ask/listing/21554">What does a photon see?</a></p>
        <a href="/" className="td-return">← Back to the light journey</a>
      </article>
    </main>
    <footer>
      <a href="https://buymeacoffee.com/lighttakestime" target="_blank" rel="noopener noreferrer">Buy me a coffee ↗</a>
      <div className="privacy-links"><button type="button" data-cookie-settings="">Cookie settings</button><a href="/privacy">Privacy &amp; cookies</a></div>
    </footer>
    <SupportPrompt />
  </div>;
}

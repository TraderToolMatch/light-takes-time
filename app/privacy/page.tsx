import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy & cookies | Light Takes Time',
  description: 'How Light Takes Time handles analytics and how to change your choice.',
  alternates: { canonical: '/privacy' },
};

export default function Privacy() {
  return <main className="privacy-page">
    <a href="/">← Back to Light Takes Time</a>
    <h1>Privacy &amp; cookies</h1>
    <p>Updated 17 December 2026</p>
    <p>I’m Evan Christidis, the person responsible for Light Takes Time in Greece.
      You can use every part of this free, ad-free simulator without analytics.
      To contact me, email <a href="mailto:hello@evanchristidis.com">hello@evanchristidis.com</a>.</p>
    <button type="button" data-cookie-settings="">Cookie settings</button>
    <h2>What happens when you visit</h2>
    <p>Vercel hosts the site and Google Fonts supplies the typefaces. To deliver and protect the pages,
      these services receive connection details such as your IP address, browser information and the resources requested.
      I rely on my legitimate interest in running a reliable site for this processing.
      See <a href="https://vercel.com/legal/privacy-policy">Vercel’s privacy policy</a> and the
      <a href="https://developers.google.com/fonts/faq/privacy"> Google Fonts privacy FAQ</a>.</p>
    <p>The first-party cookie <code>__Host-ltt-analytics-v1</code> remembers your decision for 180 days.
      The tab uses <code>ltt:support-prompt:v1</code> in session storage to count visible time across pages and show the support prompt once after a minute.
      These settings contain no unique visitor ID. Blocking storage may cause prompts to appear again.</p>
    <h2>Optional analytics</h2>
    <p>Only with your consent will I load Google Tag Manager and Google Analytics 4 to understand how people use the simulator and improve it.
      Google receives a browser identifier, page and referral information, approximate location, device and browser details, and interactions.
      These include scroll depth, routes, camera views, playback progress, pauses, skips and arrivals.
      I also measure ship speed choices, clock switches, replays, guide links and use of the time dilation experiment.
      Support prompt views, dismissals and link clicks can include the current journey settings.
      I don’t use advertising tags or session recordings.</p>
    <p>Google Analytics uses first-party cookies named <code>_ga</code> and <code>_ga_*</code> to distinguish browsers and sessions.
      The site requests a 180-day lifetime without renewal on each visit. Browser limits may shorten this.
      The property uses the initial two-month event and user data retention setting. Aggregated reports can remain available longer.</p>
    <p>Choose Cookie settings on any page to withdraw permission. This stops further measurement on this browser and clears the site’s Analytics cookies.
      It doesn’t undo processing that took place before withdrawal. The privacy page itself does not load analytics.</p>
    <h2>Providers and your rights</h2>
    <p>Google and Vercel may process data outside the European Economic Area, including in the United States.
      Their transfer safeguards may include adequacy decisions or standard contractual clauses.
      Read about <a href="https://policies.google.com/technologies/partner-sites">Google’s use of partner site data</a>,
      <a href="https://policies.google.com/privacy/frameworks"> Google’s transfer safeguards</a> and
      <a href="https://vercel.com/legal/dpa"> Vercel’s data processing terms</a>.</p>
    <p>External sites such as Buy Me a Coffee handle your information under their own policies when you follow a link.
      The simulator does not receive payment details or confirmation of a donation.</p>
    <p>You may ask me for access, correction, erasure, restriction or portability of your data, or object to processing based on legitimate interests.
      You can also lodge a complaint with the <a href="https://www.dpa.gr/en">Hellenic Data Protection Authority</a> or your local supervisory authority.</p>
  </main>;
}

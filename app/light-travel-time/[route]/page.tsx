import { notFound } from 'next/navigation';
import { guides, speedSource } from '../../../lib/guides';
import distances from '../../../lib/distances.json';
import { absolute } from '../../../lib/site-url';
import { creator, image, pageMetadata, siteName, website } from '../../../lib/seo';
import StructuredData from '../../../components/StructuredData';
import SupportPrompt from '../../../components/SupportPrompt';
import './guide.css';

type Props = { params: Promise<{ route: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map(g => ({ route: g.slug }));
async function resolveGuide({ params }: Props) {
  const { route } = await params;
  return guides.find(g => g.slug === route) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const g = await resolveGuide(props);
  return pageMetadata(g.path, g.title + ' | ' + siteName, g.summary);
}

export default async function Guide(props: Props) {
  const g = await resolveGuide(props);
  const url = absolute(g.path);
  const breadcrumb = {
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumbs',
    itemListElement: [ {name: siteName, item: absolute('/')}, {name:g.label, item:url} ]
      .map((item, i) => ({ '@type':'ListItem', position:i+1, ...item })),
  };
  const page = {
    '@type':['WebPage','LearningResource'], '@id':url + '#page', url, name:g.question,
    description:g.summary, inLanguage:'en', isAccessibleForFree:true, author:creator, image,
    isPartOf:{'@id':website['@id']}, breadcrumb:{'@id':breadcrumb['@id']},
    citation:[g.source, speedSource], learningResourceType:'Worked example',
  };
  const km = g.km.toLocaleString('en-US');
  return <div className="guide">
    <StructuredData nodes={[website, breadcrumb, page]} />
    <nav aria-label="Breadcrumb"><a href="/"><img src="/assets/light-mark.svg" width="26" height="26" alt="" style={{ verticalAlign: "middle", marginRight: 8 }} />Light Takes Time</a> <span aria-hidden="true">/</span> {g.label}</nav>
    <main>
      <header>
        <div className={'globe globe-' + g.to} aria-hidden="true" />
        <div className="eyebrow">Light travel time</div>
        <h1>{g.question}</h1>
        <p>{g.summary}</p>
        <a className="launch" href={'/?route=' + g.id}>Open the {g.label} simulation <span aria-hidden="true">↗</span></a>
      </header>
      <article>
        <h2>How to calculate the travel time</h2>
        <p>Divide the distance by the speed of light in a vacuum. Kilometres divided by kilometres per second gives the travel time in seconds.</p>
        <div className="calculation">
          <div>{km} km ÷ {distances.speed.toLocaleString('en-US')} km/s</div>
          <strong>≈ {g.seconds.toLocaleString('en-US', {maximumFractionDigits:3})} seconds</strong>
          <span>Typical one-way range &nbsp; {g.range}</span>
        </div>
        <h2>{g.subtitle}</h2><p>{g.detail}</p>
        <h2>Try it in the simulator</h2><p>{g.experiment}</p>
        <p className="credits">By <a href={creator.url}>{creator.name}</a> · Sources include <a href={g.source}>NASA Science on {g.to==='moon'?'Earth and the Moon':g.destination}</a> and <a href={speedSource}>NIST on the speed of light</a>.</p>
      </article>
    </main>
    <nav className="compare" aria-label="Other journeys">
      <h2>Compare light travel times</h2>
      {guides.filter(other => g.id !== other.id).map(other =>
        <a key={other.id} href={other.path}>{other.label}<span>{other.time} &nbsp; ↗</span></a>)}
      <a href="/time-dilation">Time dilation<span>Compare clocks ↗</span></a>
    </nav>
    <footer><a href="/">Back to the simulator</a><div className="privacy-links"><button type="button" data-cookie-settings="">Cookie settings</button><a href="/privacy">Privacy &amp; cookies</a></div>
  <a href="https://buymeacoffee.com/lighttakestime" target="_blank" rel="noopener noreferrer">Buy me a coffee ↗</a></footer>
    <SupportPrompt />
  </div>;
}

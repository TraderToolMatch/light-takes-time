import Experience from '../components/Experience';
import SupportPrompt from '../components/SupportPrompt';
import StructuredData from '../components/StructuredData';
import { homeDescription, homeTitle, pageMetadata, simulator, website } from '../lib/seo';

export const metadata = pageMetadata('/', homeTitle, homeDescription);

export default function Home() {
  return <><StructuredData nodes={[website, simulator]} /><Experience /><SupportPrompt /></>;
}

import { shop } from '../config/shop';

export const GET = () =>
  new Response(['User-agent: *', 'Allow: /', 'Disallow: /api/', `Sitemap: ${shop.url}/sitemap-index.xml`, ''].join('\n'));

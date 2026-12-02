import type { APIRoute } from 'astro';

const EXCLUDED_ROUTES = new Set<string>(['/404/', '/500/']);

const PRIORITY_ORDER = [
  '/',
  '/resize-image-to-20kb/',
  '/resize-image-to-50kb/',
  '/resize-image-to-100kb/',
  '/bulk-image-resizer/',
  '/instagram-image-resizer/',
  '/about/',
  '/contact/',
  '/privacy-policy/',
  '/terms/',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function filePathToRoute(filePath: string): string | null {
  const relative = filePath
    .replace(/^\/src\/pages/, '')
    .replace(/\.(astro|md|mdx)$/, '');

  const segments = relative.split('/').filter(Boolean);

  // Skip Astro private files (_*) and dynamic route templates ([...])
  if (segments.some((seg) => seg.startsWith('_') || seg.includes('['))) {
    return null;
  }

  let route = relative;
  if (route === '/index') {
    route = '/';
  } else if (route.endsWith('/index')) {
    route = `${route.slice(0, -'/index'.length)}/`;
  } else if (!route.endsWith('/')) {
    route = `${route}/`;
  }

  if (EXCLUDED_ROUTES.has(route)) {
    return null;
  }

  return route;
}

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() || 'https://imageresizerweb.com').replace(/\/+$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);

  const pageModules = import.meta.glob('/src/pages/**/*.{astro,md,mdx}');
  const routeSet = new Set<string>();

  for (const filePath of Object.keys(pageModules)) {
    const route = filePathToRoute(filePath);
    if (route) {
      routeSet.add(route);
    }
  }

  const routes = Array.from(routeSet).sort((a, b) => {
    const idxA = PRIORITY_ORDER.indexOf(a);
    const idxB = PRIORITY_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });

  const urlEntries = routes
    .map((route) => {
      const loc = escapeXml(`${baseUrl}${route}`);
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};

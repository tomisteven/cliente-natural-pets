/**
 * Genera public/sitemap.xml y public/robots.txt para SEO.
 *
 * - SITE_URL: dominio público del sitio (por defecto el de Netlify).
 * - SITEMAP_API_URL / VITE_API_URL: API desde donde lee productos y categorías.
 *
 * Si la API no responde durante el build, se conserva el sitemap existente
 * (no se rompe el deploy) y se registra un aviso.
 *
 * Uso local:
 *   SITEMAP_API_URL=http://localhost:5050/api node scripts/generate-sitemap.mjs
 */
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

// Lee una variable desde .env si no vino por variable de entorno
const readEnv = (key) => {
    if (process.env[key]) return process.env[key];
    try {
        const content = fsSync.readFileSync(path.resolve(__dirname, '..', '.env'), 'utf8');
        const line = content.split(/\r?\n/).find(l => l.trim().startsWith(`${key}=`));
        if (!line) return undefined;
        return line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
    } catch {
        return undefined;
    }
};

const SITE_URL = (process.env.SITE_URL || process.env.VITE_SITE_URL || readEnv('VITE_SITE_URL') || 'https://cliente-natural-pets.netlify.app')
    .trim()
    .replace(/\/+$/, '');
const API_URL = (process.env.SITEMAP_API_URL || process.env.VITE_API_URL || readEnv('VITE_API_URL') || 'https://servidor-natural-pet.vercel.app/api')
    .trim()
    .replace(/\/+$/, '');

const today = new Date().toISOString().slice(0, 10);

const escapeXml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const urlEntry = ({ loc, lastmod, changefreq, priority }) => `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''}${changefreq ? `\n    <changefreq>${changefreq}</changefreq>` : ''}${priority ? `\n    <priority>${priority}</priority>` : ''}
  </url>`;

const fetchJson = async (url, timeoutMs = 15000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
};

const fetchProducts = async () => {
    const products = [];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages && page <= 200) {
        const data = await fetchJson(`${API_URL}/products?limit=100&page=${page}`);
        const list = Array.isArray(data?.products) ? data.products : [];
        list.forEach(product => {
            if (product?.slug) products.push({ slug: product.slug, updatedAt: product.updatedAt || product.createdAt });
        });
        totalPages = Number(data?.totalPages) || 1;
        page += 1;
    }
    return products;
};

const fetchCategories = async () => {
    try {
        const data = await fetchJson(`${API_URL}/categories`, 8000);
        return (Array.isArray(data) ? data : []).filter(c => c?.isActive !== false && c?.name).map(c => c.name);
    } catch {
        return [];
    }
};

const buildRobots = () => `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /checkout
Disallow: /perfil
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

const buildStaticEntries = (categories = []) => {
    const entries = [
        urlEntry({ loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' }),
        urlEntry({ loc: `${SITE_URL}/productos`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
        urlEntry({ loc: `${SITE_URL}/combos`, lastmod: today, changefreq: 'weekly', priority: '0.8' })
    ];
    categories.forEach(name => {
        entries.push(urlEntry({
            loc: `${SITE_URL}/productos?categoria=${encodeURIComponent(name)}`,
            lastmod: today,
            changefreq: 'weekly',
            priority: '0.7'
        }));
    });
    return entries;
};

const buildSitemapXml = (entries) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>
`;

const main = async () => {
    await fs.mkdir(PUBLIC_DIR, { recursive: true });

    // robots.txt siempre se actualiza con el dominio configurado
    await fs.writeFile(path.join(PUBLIC_DIR, 'robots.txt'), buildRobots(), 'utf8');

    const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');

    try {
        const [products, categories] = await Promise.all([fetchProducts(), fetchCategories()]);
        const entries = buildStaticEntries(categories);

        const seen = new Set();
        products.forEach(({ slug, updatedAt }) => {
            if (seen.has(slug)) return;
            seen.add(slug);
            const lastmod = updatedAt ? new Date(updatedAt).toISOString().slice(0, 10) : today;
            entries.push(urlEntry({
                loc: `${SITE_URL}/producto/${encodeURIComponent(slug)}`,
                lastmod,
                changefreq: 'weekly',
                priority: '0.6'
            }));
        });

        await fs.writeFile(sitemapPath, buildSitemapXml(entries), 'utf8');
        console.log(`[seo] sitemap.xml generado: ${products.length} productos, ${categories.length} categorías, dominio ${SITE_URL}`);
    } catch (error) {
        console.warn(`[seo] No se pudo consultar la API (${API_URL}): ${error.message}`);
        try {
            const existing = await fs.readFile(sitemapPath, 'utf8');
            // Aunque no haya API, adaptamos las URLs del sitemap existente al dominio configurado
            const updated = existing.replace(/(<loc>)https?:\/\/[^/]+/g, `$1${SITE_URL}`);
            if (updated !== existing) await fs.writeFile(sitemapPath, updated, 'utf8');
            console.warn(`[seo] Se conserva el sitemap.xml existente${updated !== existing ? ` (actualizado al dominio ${SITE_URL})` : ''}.`);
        } catch {
            const entries = buildStaticEntries([]);
            await fs.writeFile(sitemapPath, buildSitemapXml(entries), 'utf8');
            console.warn('[seo] API no disponible: se generó un sitemap.xml básico con las rutas principales.');
        }
    }
};

main();

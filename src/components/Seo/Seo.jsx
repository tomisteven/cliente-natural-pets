import { useEffect } from 'react';
import { SITE_NAME, DEFAULT_SITE_URL, DEFAULT_OG_IMAGE, DEFAULT_DESCRIPTION, getSiteUrl, absoluteUrl } from '../../utils/seo';

const PAGE_SCRIPT_ID = 'seo-page-jsonld';

const upsertMeta = (attr, key, content) => {
    if (content === undefined || content === null) return;
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.setAttribute('content', String(content));
};

const upsertLink = (rel, href) => {
    let el = document.head.querySelector(`link[rel="${rel}"]`);
    if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        document.head.appendChild(el);
    }
    el.setAttribute('href', href);
};

/**
 * Actualiza las etiquetas SEO del <head> por página:
 * title, description, keywords, robots, canonical, Open Graph, Twitter Card y JSON-LD.
 */
const Seo = ({
    title,
    description = DEFAULT_DESCRIPTION,
    keywords,
    path = '/',
    image = DEFAULT_OG_IMAGE,
    type = 'website',
    robots = 'index, follow',
    jsonLd = null
}) => {
    const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

    useEffect(() => {
        const siteUrl = getSiteUrl();
        const fullTitle = title || `${SITE_NAME} | Distribuidora Mayorista de Alimentos para Mascotas`;
        const url = absoluteUrl(path);
        const imageUrl = image && /^https?:\/\//i.test(image) ? image : absoluteUrl(image || DEFAULT_OG_IMAGE);

        document.title = fullTitle;

        upsertMeta('name', 'description', description);
        if (keywords) upsertMeta('name', 'keywords', keywords);
        upsertMeta('name', 'robots', robots);
        upsertMeta('name', 'googlebot', robots);

        upsertMeta('property', 'og:site_name', SITE_NAME);
        upsertMeta('property', 'og:locale', 'es_AR');
        upsertMeta('property', 'og:type', type);
        upsertMeta('property', 'og:title', fullTitle);
        upsertMeta('property', 'og:description', description);
        upsertMeta('property', 'og:url', url);
        upsertMeta('property', 'og:image', imageUrl);
        upsertMeta('property', 'og:image:alt', fullTitle);

        upsertMeta('name', 'twitter:card', 'summary_large_image');
        upsertMeta('name', 'twitter:title', fullTitle);
        upsertMeta('name', 'twitter:description', description);
        upsertMeta('name', 'twitter:image', imageUrl);

        upsertLink('canonical', url);

        // JSON-LD específico de la página (se reemplaza en cada navegación)
        document.querySelectorAll(`#${PAGE_SCRIPT_ID}`).forEach(node => node.remove());
        if (jsonLdString) {
            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.id = PAGE_SCRIPT_ID;
            script.textContent = jsonLdString;
            document.head.appendChild(script);
        }

        return () => {
            document.querySelectorAll(`#${PAGE_SCRIPT_ID}`).forEach(node => node.remove());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [title, description, keywords, path, image, type, robots, jsonLdString]);

    return null;
};

export { DEFAULT_SITE_URL };
export default Seo;

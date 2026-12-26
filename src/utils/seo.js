import { CONTACT } from './contact';

export const SITE_NAME = 'Natural Pet S.R.L.';
export const DEFAULT_SITE_URL = 'https://cliente-natural-pets.netlify.app';
export const DEFAULT_OG_IMAGE = '/og-image.jpg';
export const DEFAULT_DESCRIPTION =
    'Natural Pet S.R.L., distribuidora mayorista de alimentos y accesorios para mascotas en zona sur: Glew, Burzaco, Longchamps, Adrogué, Guernica, A. Korn, San Vicente y Domselaar. Comprá por bolsa cerrada, por mayor o suelto por kilo.';
export const DEFAULT_KEYWORDS =
    'distribuidora mayorista mascotas, alimento para perros, alimento para gatos, accesorios para mascotas, pet shop zona sur, alimento por kilo, alimento por mayor, Natural Pet';

/**
 * URL pública del sitio.
 * Prioridad: VITE_SITE_URL → origen real en producción → dominio por defecto.
 * En localhost siempre usamos el dominio de producción para no generar canónicas a localhost.
 */
export const getSiteUrl = () => {
    const configured = String(import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
    if (configured) return configured;

    if (typeof window !== 'undefined' && window.location?.origin) {
        const origin = window.location.origin;
        if (!/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(origin)) {
            return origin.replace(/\/+$/, '');
        }
    }
    return DEFAULT_SITE_URL;
};

export const absoluteUrl = (path = '/') => {
    if (!path) return getSiteUrl();
    if (/^https?:\/\//i.test(path)) return path;
    const site = getSiteUrl();
    return `${site}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const buildBreadcrumbs = (items = []) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        ...(item.path ? { item: absoluteUrl(item.path) } : {})
    }))
});

export const buildProductSchema = (product) => {
    if (!product) return null;

    const url = absoluteUrl(`/producto/${product.slug}`);
    const price = Number(product.precioMenor) > 0 ? Number(product.precioMenor) : (Number(product.precio) || 0);
    const rawImages = Array.isArray(product.imagenes)
        ? product.imagenes
        : (typeof product.imagenes === 'string' ? [product.imagenes] : []);
    const images = rawImages
        .filter(img => typeof img === 'string' && img.trim() !== '')
        .map(img => (/^https?:\/\//i.test(img) ? img : absoluteUrl(img)));

    const description = (product.descripcion || '').trim() ||
        `${product.nombre} disponible en Natural Pet S.R.L. Precio por bolsa cerrada y opciones de compra mayorista. Envíos sin cargo en zona sur.`;

    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.nombre,
        description,
        sku: product.sku,
        category: product.categoria || 'Alimentos y accesorios para mascotas',
        url,
        image: images.length > 0 ? images : [absoluteUrl(DEFAULT_OG_IMAGE)],
        offers: {
            '@type': 'Offer',
            url,
            priceCurrency: 'ARS',
            price,
            availability: Number(product.stock) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: {
                '@type': 'Organization',
                name: SITE_NAME,
                url: getSiteUrl()
            }
        }
    };
};

export const buildItemListSchema = (items = [], name = 'Catálogo Natural Pet') => ({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: item.url
    }))
});

export const SITE_CONTACT = CONTACT;

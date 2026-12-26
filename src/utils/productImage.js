import categoryImages from './categoryImages';

/** Devuelve la primera imagen válida del producto o una imagen de marca por categoría */
export const getProductImage = (product) => {
    if (!product) return null;
    const imgs = product.imagenes;
    if (Array.isArray(imgs)) {
        const first = imgs.find(img => typeof img === 'string' && img.trim() !== '');
        if (first) return first.trim();
    } else if (typeof imgs === 'string' && imgs.trim() !== '') {
        return imgs.trim();
    }
    const cat = (product.categoria || '').toString().toUpperCase();
    return categoryImages[cat] || null;
};

/** Normaliza la categoría a uno de los grupos visuales del rediseño */
export const getCategoryTheme = (categoria = '') => {
    const cat = categoria.toString().toUpperCase();
    if (cat.includes('GATO')) return 'cat';
    if (cat.includes('ACCESORIO') || cat.includes('JUGUETE') || cat.includes('OTRO')) return 'accessory';
    if (cat.includes('PERRO') || cat.includes('ALIMENTO')) return 'dog';
    return 'default';
};

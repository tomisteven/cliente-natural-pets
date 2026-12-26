import React from 'react';
import { FaDog, FaCat, FaBone, FaPaw } from 'react-icons/fa';
import { getProductImage, getCategoryTheme } from '../../utils/productImage';
import styles from './ProductThumb.module.css';

const ICONS = {
    dog: FaDog,
    cat: FaCat,
    accessory: FaBone,
    default: FaPaw
};

const LABELS = {
    dog: 'Alimento para perro',
    cat: 'Alimento para gatos',
    accessory: 'Accesorios',
    default: 'Natural Pet'
};

/**
 * Miniatura de producto con fallback ilustrado por categoría.
 * Evita imágenes rotas cuando el producto no tiene foto cargada.
 */
const ProductThumb = ({ product, categoria, alt, className = '', imgClassName = '' }) => {
    const cat = categoria || product?.categoria || '';
    const image = getProductImage(product);
    const theme = getCategoryTheme(cat);
    const Icon = ICONS[theme] || FaPaw;

    if (image) {
        return (
            <div className={`${styles.thumb} ${className}`}>
                <img src={image} alt={alt || product?.nombre || 'Producto'} className={`${styles.image} ${imgClassName}`} loading="lazy" />
            </div>
        );
    }

    return (
        <div className={`${styles.thumb} ${styles.fallback} ${styles[theme]} ${className}`} role="img" aria-label={alt || product?.nombre || LABELS[theme]}>
            <span className={styles.glow} aria-hidden="true" />
            <Icon className={styles.icon} aria-hidden="true" />
            <span className={styles.label}>{LABELS[theme]}</span>
        </div>
    );
};

export default ProductThumb;

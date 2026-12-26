import React, { useState, useEffect } from 'react';
import { FiShoppingBag, FiPackage, FiChevronLeft, FiChevronRight, FiCheck } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/currencyFormatter';
import ProductThumb from '../ProductThumb/ProductThumb';
import styles from './ComboCard.module.css';

const ComboCard = ({ combo }) => {
    const { addToCart } = useCart();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const items = (combo.products || []).map(item => ({
        product: item.product,
        quantity: item.quantity || 1
    })).filter(item => item.product);

    const totalSlides = items.length;

    useEffect(() => {
        if (isPaused || totalSlides <= 1) return undefined;
        const interval = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % totalSlides);
        }, 3500);
        return () => clearInterval(interval);
    }, [isPaused, totalSlides]);

    useEffect(() => {
        if (currentIndex >= totalSlides) setCurrentIndex(0);
    }, [totalSlides, currentIndex]);

    const goPrev = (e) => {
        e.stopPropagation();
        setCurrentIndex(prev => (prev - 1 + totalSlides) % totalSlides);
    };
    const goNext = (e) => {
        e.stopPropagation();
        setCurrentIndex(prev => (prev + 1) % totalSlides);
    };

    const savings = Math.max(0, (Number(combo.basePrice) || 0) - (Number(combo.finalPrice) || 0));
    const savingsPercentage = Number(combo.discountPercentage) || (combo.basePrice > 0 ? Math.round((savings / combo.basePrice) * 100) : 0);
    const current = items[currentIndex];

    return (
        <article
            className={styles.card}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            <div className={styles.media}>
                {current ? (
                    <ProductThumb product={current.product} className={styles.slideMedia} />
                ) : (
                    <div className={styles.placeholder}><FiPackage /></div>
                )}

                <div className={styles.badgesTop}>
                    <span className={styles.comboBadge}><FiPackage /> Combo</span>
                    {savingsPercentage > 0 && <span className={styles.discountBadge}>-{savingsPercentage}%</span>}
                </div>

                {current && Number(current.quantity) > 1 && (
                    <span className={styles.qtyBadge}>x{current.quantity}</span>
                )}

                {totalSlides > 1 && (
                    <>
                        <button type="button" className={`${styles.arrow} ${styles.arrowLeft}`} onClick={goPrev} aria-label="Producto anterior">
                            <FiChevronLeft />
                        </button>
                        <button type="button" className={`${styles.arrow} ${styles.arrowRight}`} onClick={goNext} aria-label="Producto siguiente">
                            <FiChevronRight />
                        </button>
                        <div className={styles.dots}>
                            {items.map((_, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    aria-label={`Ver producto ${i + 1}`}
                                    className={`${styles.dot} ${i === currentIndex ? styles.dotActive : ''}`}
                                    onClick={(e) => { e.stopPropagation(); setCurrentIndex(i); }}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>

            <div className={styles.content}>
                <h3 className={styles.name}>{combo.name}</h3>
                {combo.description && <p className={styles.description}>{combo.description}</p>}

                <ul className={styles.itemsList}>
                    {items.map(item => (
                        <li key={item.product._id}>
                            <FiCheck />
                            <span>{item.quantity}x {item.product.nombre}</span>
                        </li>
                    ))}
                </ul>

                <div className={styles.priceBlock}>
                    <div className={styles.prices}>
                        <strong className={styles.finalPrice}>{formatCurrency(combo.finalPrice)}</strong>
                        {Number(combo.basePrice) > Number(combo.finalPrice) && (
                            <span className={styles.originalPrice}>{formatCurrency(combo.basePrice)}</span>
                        )}
                    </div>
                    {savings > 0 && (
                        <span className={styles.savings}>Ahorrás {formatCurrency(savings)}</span>
                    )}
                </div>

                <button
                    type="button"
                    className={styles.addBtn}
                    onClick={() => addToCart(combo, 'combo')}
                >
                    <FiShoppingBag /> Agregar combo al carrito
                </button>
            </div>
        </article>
    );
};

export default ComboCard;

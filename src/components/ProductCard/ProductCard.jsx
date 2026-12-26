import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    FiShoppingCart, FiMinus, FiPlus, FiTrendingUp, FiPackage, FiCheckCircle, FiEye
} from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { formatCurrency } from '../../utils/currencyFormatter';
import { getProductImage } from '../../utils/productImage';
import {
    getBagPrice,
    getKiloPrice,
    canSellByKilo,
    hasWholesalePrice
} from '../../utils/pricing';
import ProductThumb from '../ProductThumb/ProductThumb';
import styles from './ProductCard.module.css';

const ProductCard = ({ product, viewMode = 'grid' }) => {
    const { addToCart } = useCart();
    const { wholesaleMinQuantity } = useCurrency();

    const kiloAvailable = canSellByKilo(product);
    const wholesaleAvailable = hasWholesalePrice(product) && Number(product.precioMayor) < Number(product.precioMenor || product.precio || Infinity);
    const hasPhoto = Boolean(getProductImage(product));

    const [mode, setMode] = useState('bag');
    const [qty, setQty] = useState(1);

    // Si el producto cambia (paginación / filtros) reiniciar selección
    useEffect(() => {
        setMode('bag');
        setQty(1);
    }, [product._id]);

    const isOutOfStock = Number(product.stock) <= 0;
    const isList = viewMode === 'list';
    const detailPath = `/producto/${product.slug}`;

    const bagPrice = getBagPrice(product, qty, wholesaleMinQuantity);
    const kiloPrice = getKiloPrice(product);
    const unitPrice = mode === 'kilo' ? kiloPrice : bagPrice;
    const lineTotal = unitPrice * qty;

    const reachesWholesale = mode === 'bag' && wholesaleMinQuantity > 0 && qty >= wholesaleMinQuantity;
    const bagsToWholesale = Math.max(0, wholesaleMinQuantity - qty);
    const maxQty = mode === 'kilo'
        ? Math.max(1, Math.floor((Number(product.stock) || 0) * (Number(product.kilos) || 1)))
        : Math.max(1, Number(product.stock) || 1);

    const changeMode = (nextMode) => {
        setMode(nextMode);
        setQty(1);
    };

    const decreaseQty = () => setQty(prev => Math.max(1, prev - 1));
    const increaseQty = () => setQty(prev => Math.min(maxQty, prev + 1));
    const handleQtyInput = (e) => {
        const value = Math.floor(Number(e.target.value));
        if (!Number.isFinite(value)) return setQty(1);
        setQty(Math.min(maxQty, Math.max(1, value)));
    };

    const handleAdd = () => {
        if (isOutOfStock) return;
        addToCart(product, 'product', { purchaseMode: mode, quantity: qty });
        setQty(1);
    };

    const showBagTiers = mode === 'bag' && (wholesaleAvailable || kiloAvailable);
    const showKiloTier = mode === 'kilo' && Number(product.precioMenor) > 0;

    return (
        <article className={`${styles.card} ${isList ? styles.listCard : ''} ${isOutOfStock ? styles.soldOut : ''}`}>
            <div className={styles.media}>
                <Link
                    to={detailPath}
                    className={styles.mediaLink}
                    aria-label={`Ver detalle de ${product.nombre}`}
                    tabIndex={-1}
                >
                    <ProductThumb product={product} className={styles.thumb} />
                </Link>
                <div className={styles.mediaShade} aria-hidden="true" />
                <span className={styles.viewDetail} aria-hidden="true"><FiEye /> Ver detalle</span>

                {!isOutOfStock && wholesaleAvailable && (
                    <div className={styles.badges}>
                        <span className={styles.wholesaleBadge} title={`Precio mayorista desde ${wholesaleMinQuantity} bolsas`}>
                            <FiTrendingUp /> Mayorista
                        </span>
                    </div>
                )}
                {isOutOfStock && (
                    <div className={styles.badges}>
                        <span className={styles.stockBadge}>Sin stock</span>
                    </div>
                )}

                {hasPhoto && (
                    <span className={styles.categoryChip}>{product.categoria || 'General'}</span>
                )}
            </div>

            <div className={styles.content}>
                <div className={styles.titleRow}>
                    <h3 className={styles.name} title={product.nombre}>
                        <Link to={detailPath} className={styles.nameLink}>{product.nombre}</Link>
                    </h3>
                    <span className={styles.sku}>#{product.sku}</span>
                </div>

                <div className={styles.priceBox}>
                    <div className={styles.priceTop}>
                        <div>
                            <span className={styles.priceLabel}>
                                {mode === 'kilo' ? 'Precio por kilo' : reachesWholesale ? 'Precio mayorista' : 'Bolsa cerrada'}
                            </span>
                            <div className={styles.priceMain}>
                                <strong>{formatCurrency(unitPrice)}</strong>
                                <span>{mode === 'kilo' ? '/ kg' : '/ bolsa'}</span>
                            </div>
                        </div>
                        {mode === 'bag' && product.kilos > 0 && (
                            <span className={styles.weightChip}><FiPackage /> {product.kilos} kg</span>
                        )}
                    </div>

                    {(showBagTiers || showKiloTier) && (
                        <div className={styles.tiers}>
                            {showBagTiers && wholesaleAvailable && (
                                <div className={`${styles.tierRow} ${reachesWholesale ? styles.tierRowActive : ''}`}>
                                    <span className={styles.tierName}>Por mayor</span>
                                    <strong>{formatCurrency(product.precioMayor)}</strong>
                                    <em>desde {wholesaleMinQuantity}</em>
                                </div>
                            )}
                            {showBagTiers && kiloAvailable && (
                                <div className={styles.tierRow}>
                                    <span className={styles.tierName}>Suelto x kg</span>
                                    <strong>{formatCurrency(kiloPrice)}</strong>
                                </div>
                            )}
                            {showKiloTier && (
                                <div className={styles.tierRow}>
                                    <span className={styles.tierName}>Bolsa cerrada</span>
                                    <strong>{formatCurrency(getBagPrice(product, 1, wholesaleMinQuantity))}</strong>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {mode === 'bag' && wholesaleAvailable && !isOutOfStock && (
                    reachesWholesale ? (
                        <p className={`${styles.hint} ${styles.hintActive}`}>
                            <FiCheckCircle /> ¡Precio mayorista aplicado!
                        </p>
                    ) : (
                        <p className={styles.hint}>
                            <FiTrendingUp /> Sumá {bagsToWholesale} más y pagá {formatCurrency(product.precioMayor)} c/u
                        </p>
                    )
                )}

                {kiloAvailable && (
                    <div className={styles.modeSwitch} role="tablist" aria-label="Forma de venta">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'bag'}
                            className={`${styles.modeBtn} ${mode === 'bag' ? styles.modeBtnActive : ''}`}
                            onClick={() => changeMode('bag')}
                        >
                            Bolsa cerrada
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'kilo'}
                            className={`${styles.modeBtn} ${mode === 'kilo' ? styles.modeBtnActive : ''}`}
                            onClick={() => changeMode('kilo')}
                        >
                            Por kilo
                        </button>
                    </div>
                )}

                <div className={styles.buyRow}>
                    <div className={styles.qtyControl}>
                        <button type="button" onClick={decreaseQty} disabled={qty <= 1 || isOutOfStock} aria-label="Restar cantidad">
                            <FiMinus />
                        </button>
                        <input
                            type="number"
                            inputMode="numeric"
                            min="1"
                            max={maxQty}
                            value={qty}
                            onChange={handleQtyInput}
                            aria-label={mode === 'kilo' ? 'Kilos' : 'Cantidad de bolsas'}
                            disabled={isOutOfStock}
                        />
                        <button type="button" onClick={increaseQty} disabled={qty >= maxQty || isOutOfStock} aria-label="Sumar cantidad">
                            <FiPlus />
                        </button>
                    </div>
                    <div className={styles.lineTotal}>
                        <span>Total</span>
                        <strong>{formatCurrency(lineTotal)}</strong>
                    </div>
                </div>

                <button type="button" className={styles.addBtn} onClick={handleAdd} disabled={isOutOfStock}>
                    <FiShoppingCart />
                    <span>{isOutOfStock ? 'Producto agotado' : 'Agregar al carrito'}</span>
                </button>
            </div>
        </article>
    );
};

export default ProductCard;

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    FiChevronRight, FiMinus, FiPlus, FiShoppingCart, FiTrendingUp, FiPackage,
    FiCheckCircle, FiTruck, FiShield, FiAward, FiLock, FiArrowLeft, FiAlertCircle, FiZap
} from 'react-icons/fi';
import { getProductBySlug, getProducts } from '../../api/product.api';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/currencyFormatter';
import { getBagPrice, getKiloPrice, canSellByKilo, hasWholesalePrice } from '../../utils/pricing';
import ProductThumb from '../../components/ProductThumb/ProductThumb';
import ProductCard from '../../components/ProductCard/ProductCard';
import Seo from '../../components/Seo/Seo';
import { buildProductSchema, buildBreadcrumbs, absoluteUrl, DEFAULT_OG_IMAGE } from '../../utils/seo';
import styles from './ProductDetail.module.css';

const clip = (text, max = 160) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

const ProductDetail = () => {
    const { slug } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { wholesaleMinQuantity } = useCurrency();
    const { isAuthenticated } = useAuth();

    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [mode, setMode] = useState('bag');
    const [qty, setQty] = useState(1);
    const [activeImage, setActiveImage] = useState(0);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        setProduct(null);
        setRelated([]);
        setMode('bag');
        setQty(1);
        setActiveImage(0);

        const load = async () => {
            try {
                const data = await getProductBySlug(slug);
                if (!active) return;
                setProduct(data);

                // Productos relacionados de la misma categoría
                try {
                    const rel = await getProducts({ categoria: data.categoria, limit: 6 });
                    if (active) {
                        setRelated((rel.products || []).filter(p => p._id !== data._id).slice(0, 4));
                    }
                } catch (relError) {
                    console.warn('No se pudieron cargar los relacionados:', relError);
                }
            } catch (err) {
                if (active) setError(err.response?.data?.message || 'No encontramos este producto');
            } finally {
                if (active) setLoading(false);
            }
        };

        load();
        return () => { active = false; };
    }, [slug]);

    if (loading) {
        return (
            <div className={styles.page}>
                <Seo
                    title="Cargando producto... | Natural Pet S.R.L."
                    description="Cargando el detalle del producto en Natural Pet S.R.L."
                    path={`/producto/${slug}`}
                    robots="noindex, follow"
                />
                <div className="container">
                    <div className="loader">Cargando producto...</div>
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className={styles.page}>
                <Seo
                    title="Producto no encontrado | Natural Pet S.R.L."
                    description="El producto que buscás no está disponible en el catálogo de Natural Pet S.R.L."
                    path={`/producto/${slug}`}
                    robots="noindex, nofollow"
                />
                <div className="container">
                    <div className={styles.stateCard}>
                        <FiAlertCircle />
                        <h1>Producto no encontrado</h1>
                        <p>{error || 'Es posible que ya no esté disponible en el catálogo.'}</p>
                        <Link to="/productos" className="premium-btn">Volver al catálogo</Link>
                    </div>
                </div>
            </div>
        );
    }

    const kiloAvailable = canSellByKilo(product);
    const effectiveMode = mode === 'kilo' && kiloAvailable ? 'kilo' : 'bag';

    const wholesaleAvailable = hasWholesalePrice(product) && Number(product.precioMayor) < Number(product.precioMenor || product.precio || Infinity);
    const bagUnitSingle = getBagPrice(product, 1, wholesaleMinQuantity);
    const bagUnitPrice = getBagPrice(product, qty, wholesaleMinQuantity);
    const kiloPrice = getKiloPrice(product);
    const unitPrice = effectiveMode === 'kilo' ? kiloPrice : bagUnitPrice;
    const lineTotal = unitPrice * qty;

    const reachesWholesale = effectiveMode === 'bag' && wholesaleMinQuantity > 0 && qty >= wholesaleMinQuantity;
    const bagsToWholesale = Math.max(0, wholesaleMinQuantity - qty);

    const stock = Number(product.stock) || 0;
    const isOutOfStock = stock <= 0;
    const maxQty = effectiveMode === 'kilo'
        ? Math.max(1, Math.floor(stock * (Number(product.kilos) || 1)))
        : Math.max(1, stock);

    const requiresLogin = Boolean(product.isExclusive) && !isAuthenticated;
    const canBuy = !isOutOfStock && !requiresLogin;

    const images = Array.isArray(product.imagenes)
        ? product.imagenes.filter(img => typeof img === 'string' && img.trim() !== '')
        : (typeof product.imagenes === 'string' && product.imagenes.trim() !== '' ? [product.imagenes] : []);
    const currentImage = images[Math.min(activeImage, Math.max(images.length - 1, 0))];

    const priceRows = [
        {
            key: 'menor',
            label: 'Por menor · bolsa cerrada',
            note: 'precio unitario',
            value: bagUnitSingle,
            active: effectiveMode === 'bag' && !reachesWholesale
        },
        wholesaleAvailable && {
            key: 'mayor',
            label: 'Por mayor',
            note: `desde ${wholesaleMinQuantity} bolsas`,
            value: product.precioMayor,
            active: effectiveMode === 'bag' && reachesWholesale
        },
        Number(product.precioLista) > 0 && {
            key: 'lista',
            label: 'Precio de lista',
            note: 'referencia',
            value: product.precioLista,
            active: false
        },
        kiloAvailable && {
            key: 'kilo',
            label: 'Suelto por kilo',
            note: 'por kg',
            value: kiloPrice,
            active: effectiveMode === 'kilo'
        },
        Number(product.precioCard) > 0 && {
            key: 'card',
            label: 'Precio con tarjeta',
            note: 'referencia',
            value: product.precioCard,
            active: false
        },
        product.isExclusive && Number(product.precioExclusivo) > 0 && {
            key: 'exclusivo',
            label: 'Precio exclusivo mayorista',
            note: 'Zona VIP',
            value: product.precioExclusivo,
            active: false
        }
    ].filter(Boolean);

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

    const handleBuy = (goToCheckout = false) => {
        if (!canBuy) return;
        addToCart(product, 'product', { purchaseMode: effectiveMode, quantity: qty });
        setQty(1);
        if (goToCheckout) navigate('/checkout');
    };

    const stockMessage = isOutOfStock
        ? 'Sin stock por el momento'
        : stock <= 10
            ? `¡Últimas ${stock} unidades disponibles!`
            : `Stock disponible: ${stock} unidades`;

    // ---------- SEO ----------
    const basePrice = Number(product.precioMenor) > 0 ? Number(product.precioMenor) : (Number(product.precio) || 0);
    const autoDescription = `${product.nombre} en Natural Pet S.R.L.${basePrice > 0 ? ` desde ${formatCurrency(basePrice)}` : ''}. ${kiloAvailable ? 'Venta por bolsa cerrada o suelto por kilo. ' : ''}Stock permanente y envíos sin cargo en zona sur.`;
    const seoDescription = clip(product.descripcion ? `${product.nombre}: ${product.descripcion}` : autoDescription, 160);
    const seoImage = currentImage
        ? (/^https?:\/\//i.test(currentImage) ? currentImage : absoluteUrl(currentImage))
        : absoluteUrl(DEFAULT_OG_IMAGE);
    const productJsonLd = [
        buildProductSchema(product),
        buildBreadcrumbs([
            { name: 'Inicio', path: '/' },
            { name: 'Catálogo', path: '/productos' },
            ...(product.categoria ? [{ name: product.categoria, path: `/productos?categoria=${encodeURIComponent(product.categoria)}` }] : []),
            { name: product.nombre, path: `/producto/${product.slug}` }
        ])
    ];

    return (
        <div className={styles.page}>
            <Seo
                title={`${product.nombre} | Natural Pet S.R.L.`}
                description={seoDescription}
                keywords={`${product.nombre}, ${product.categoria || 'alimento para mascotas'}, precio mayorista, Natural Pet`}
                path={`/producto/${product.slug}`}
                image={seoImage}
                type="product"
                jsonLd={productJsonLd}
            />
            <div className="container">
                <nav className={styles.breadcrumbs} aria-label="Ruta de navegación">
                    <Link to="/">Inicio</Link>
                    <FiChevronRight aria-hidden="true" />
                    <Link to="/productos">Catálogo</Link>
                    <FiChevronRight aria-hidden="true" />
                    <span className={styles.crumbCategory}>{product.categoria || 'General'}</span>
                    <FiChevronRight aria-hidden="true" />
                    <span className={styles.crumbCurrent} aria-current="page">{product.nombre}</span>
                </nav>

                <div className={styles.layout}>
                    {/* Galería */}
                    <div className={styles.gallery}>
                        <div className={styles.mainImage}>
                            {currentImage ? (
                                <img src={currentImage} alt={product.nombre} className={styles.photo} />
                            ) : (
                                <ProductThumb product={product} className={styles.art} />
                            )}

                            <div className={styles.imageBadges}>
                                {product.isExclusive && (
                                    <span className={styles.vipBadge}><FiLock /> Zona VIP</span>
                                )}
                                {isOutOfStock ? (
                                    <span className={styles.stockOutBadge}>Sin stock</span>
                                ) : wholesaleAvailable ? (
                                    <span className={styles.wholesaleBadge}><FiTrendingUp /> Precio mayorista</span>
                                ) : null}
                            </div>
                        </div>

                        {images.length > 1 && (
                            <div className={styles.thumbs}>
                                {images.map((img, index) => (
                                    <button
                                        key={`${img}-${index}`}
                                        type="button"
                                        className={`${styles.thumbBtn} ${index === activeImage ? styles.thumbActive : ''}`}
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Ver imagen ${index + 1} de ${images.length}`}
                                    >
                                        <img src={img} alt="" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Información y compra */}
                    <div className={styles.info}>
                        <div className={styles.metaRow}>
                            <span className={styles.category}>{product.categoria || 'General'}</span>
                            <span className={styles.sku}>SKU {product.sku}</span>
                        </div>

                        <h1 className={styles.title}>{product.nombre}</h1>

                        <p className={styles.description}>
                            {product.descripcion
                                ? product.descripcion
                                : 'Producto disponible en el catálogo mayorista de Natural Pet. Consultanos por WhatsApp si necesitás asesoramiento para tu negocio.'}
                        </p>

                        <div className={styles.buyCard}>
                            {kiloAvailable && (
                                <div className={styles.modeSwitch} role="tablist" aria-label="Forma de venta">
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={effectiveMode === 'bag'}
                                        className={`${styles.modeBtn} ${effectiveMode === 'bag' ? styles.modeBtnActive : ''}`}
                                        onClick={() => changeMode('bag')}
                                    >
                                        Bolsa cerrada
                                    </button>
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={effectiveMode === 'kilo'}
                                        className={`${styles.modeBtn} ${effectiveMode === 'kilo' ? styles.modeBtnActive : ''}`}
                                        onClick={() => changeMode('kilo')}
                                    >
                                        Por kilo suelto
                                    </button>
                                </div>
                            )}

                            <div className={styles.priceHead}>
                                <div>
                                    <span className={styles.priceLabel}>
                                        {effectiveMode === 'kilo'
                                            ? 'Precio por kilo suelto'
                                            : reachesWholesale
                                                ? 'Precio mayorista aplicado'
                                                : 'Precio por bolsa cerrada'}
                                    </span>
                                    <div className={styles.priceMain}>
                                        <strong>{formatCurrency(unitPrice)}</strong>
                                        <span>{effectiveMode === 'kilo' ? '/ kg' : '/ bolsa'}</span>
                                    </div>
                                </div>
                                {effectiveMode === 'bag' && Number(product.kilos) > 0 && (
                                    <span className={styles.weightChip}><FiPackage /> {product.kilos} kg</span>
                                )}
                            </div>

                            <div className={styles.priceList} aria-label="Detalle de precios">
                                {priceRows.map(row => (
                                    <div key={row.key} className={`${styles.priceRow} ${row.active ? styles.priceRowActive : ''}`}>
                                        <span className={styles.priceRowLabel}>
                                            {row.label}
                                            {row.note && <em> · {row.note}</em>}
                                        </span>
                                        <strong>{formatCurrency(row.value)}</strong>
                                    </div>
                                ))}
                            </div>

                            {effectiveMode === 'bag' && wholesaleAvailable && !isOutOfStock && (
                                reachesWholesale ? (
                                    <p className={`${styles.hint} ${styles.hintActive}`}>
                                        <FiCheckCircle /> ¡Estás pagando precio mayorista!
                                    </p>
                                ) : (
                                    <p className={styles.hint}>
                                        <FiTrendingUp /> Sumá {bagsToWholesale} bolsa{bagsToWholesale !== 1 ? 's' : ''} más y pagá {formatCurrency(product.precioMayor)} c/u
                                    </p>
                                )
                            )}

                            {requiresLogin && (
                                <div className={styles.vipNotice}>
                                    <FiLock />
                                    <div>
                                        <strong>Producto exclusivo para clientes registrados</strong>
                                        <span>Ingresá a tu cuenta para acceder a este beneficio y comprarlo.</span>
                                    </div>
                                    <Link to="/?openLogin=true" className={styles.vipLoginBtn}>Iniciar sesión</Link>
                                </div>
                            )}

                            <div className={styles.buyRow}>
                                <div className={styles.qtyWrap}>
                                    <label htmlFor="detail-qty">
                                        Cantidad {effectiveMode === 'kilo' ? '(kg)' : '(bolsas)'}
                                    </label>
                                    <div className={styles.qtyControl}>
                                        <button
                                            type="button"
                                            onClick={decreaseQty}
                                            disabled={qty <= 1 || !canBuy}
                                            aria-label="Restar cantidad"
                                        >
                                            <FiMinus />
                                        </button>
                                        <input
                                            id="detail-qty"
                                            type="number"
                                            inputMode="numeric"
                                            min="1"
                                            max={maxQty}
                                            value={qty}
                                            onChange={handleQtyInput}
                                            disabled={!canBuy}
                                            aria-label={effectiveMode === 'kilo' ? 'Kilos' : 'Cantidad de bolsas'}
                                        />
                                        <button
                                            type="button"
                                            onClick={increaseQty}
                                            disabled={qty >= maxQty || !canBuy}
                                            aria-label="Sumar cantidad"
                                        >
                                            <FiPlus />
                                        </button>
                                    </div>
                                </div>

                                <div className={styles.totalBox}>
                                    <span>Total</span>
                                    <strong>{formatCurrency(lineTotal)}</strong>
                                </div>
                            </div>

                            <div className={styles.actions}>
                                <button
                                    type="button"
                                    className={`premium-btn ${styles.addBtn}`}
                                    onClick={() => handleBuy(false)}
                                    disabled={!canBuy}
                                >
                                    <FiShoppingCart />
                                    {isOutOfStock ? 'Producto agotado' : 'Agregar al carrito'}
                                </button>
                                <button
                                    type="button"
                                    className={styles.buyNowBtn}
                                    onClick={() => handleBuy(true)}
                                    disabled={!canBuy}
                                >
                                    <FiZap /> Comprar ahora
                                </button>
                            </div>

                            <p className={styles.stockLine}>
                                <span className={isOutOfStock ? styles.stockOutText : stock <= 10 ? styles.stockLowText : ''}>
                                    {stockMessage}
                                </span>
                                {' · '}
                                El precio mayorista se aplica automáticamente al alcanzar {wholesaleMinQuantity} bolsas.
                            </p>
                        </div>

                        <div className={styles.detailsCard}>
                            <h2>Detalles del producto</h2>
                            <dl className={styles.detailsGrid}>
                                <div>
                                    <dt>SKU / Código</dt>
                                    <dd>{product.sku}</dd>
                                </div>
                                <div>
                                    <dt>Categoría</dt>
                                    <dd>{product.categoria || 'General'}</dd>
                                </div>
                                <div>
                                    <dt>Peso de la bolsa</dt>
                                    <dd>{Number(product.kilos) > 0 ? `${product.kilos} kg` : 'No aplica'}</dd>
                                </div>
                                <div>
                                    <dt>Stock disponible</dt>
                                    <dd>{isOutOfStock ? 'Sin stock' : `${stock} unidades`}</dd>
                                </div>
                                <div>
                                    <dt>Formas de venta</dt>
                                    <dd>{kiloAvailable ? 'Bolsa cerrada y suelto por kilo' : 'Bolsa cerrada'}</dd>
                                </div>
                                <div>
                                    <dt>Compra mayorista</dt>
                                    <dd>{wholesaleAvailable ? `Desde ${wholesaleMinQuantity} bolsas` : 'No disponible'}</dd>
                                </div>
                                <div>
                                    <dt>Exclusividad</dt>
                                    <dd>{product.isExclusive ? 'Zona VIP · clientes registrados' : 'Catálogo general'}</dd>
                                </div>
                                <div>
                                    <dt>Estado</dt>
                                    <dd>{product.isActive === false ? 'Inactivo' : 'Activo'}</dd>
                                </div>
                            </dl>
                        </div>

                        <div className={styles.benefits}>
                            <span><FiTruck /> Envíos sin cargo en zona sur</span>
                            <span><FiShield /> Stock permanente</span>
                            <span><FiAward /> Asesoramiento mayorista</span>
                        </div>
                    </div>
                </div>

                <div className={styles.backRow}>
                    <Link to="/productos" className={styles.backLink}>
                        <FiArrowLeft /> Volver al catálogo
                    </Link>
                </div>

                {related.length > 0 && (
                    <section className={styles.related} aria-label="Productos relacionados">
                        <div className={styles.relatedHead}>
                            <div>
                                <span className={styles.eyebrow}>Seguí explorando</span>
                                <h2 className={styles.relatedTitle}>Productos relacionados</h2>
                            </div>
                            <Link to="/productos" className={styles.relatedAll}>
                                Ver todo el catálogo <FiChevronRight />
                            </Link>
                        </div>
                        <div className={styles.relatedGrid}>
                            {related.map(item => (
                                <ProductCard key={item._id} product={item} viewMode="grid" />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};

export default ProductDetail;

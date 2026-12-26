import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiX, FiMinus, FiPlus, FiTrash2, FiShoppingBag, FiTag, FiCheck, FiAlertCircle, FiArrowRight
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatModeLabel } from '../../utils/pricing';
import discountApi from '../../api/discount.api';
import ProductThumb from '../ProductThumb/ProductThumb';
import styles from './CartDrawer.module.css';

const CartDrawer = ({ isOpen, onClose }) => {
    const {
        cart, removeFromCart, updateQuantity, cartTotal,
        getItemPrice, getItemSubtotal, appliedDiscount, applyDiscount,
        removeDiscount, getDiscountedTotal, hasOnlyLooseKilos, meetsMinimumPurchase,
        MIN_LOOSE_KILOS_PURCHASE, wholesaleMinQuantity
    } = useCart();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [couponCode, setCouponCode] = useState('');
    const [status, setStatus] = useState('idle'); // idle | loading
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKeyDown);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = prevOverflow;
        };
    }, [isOpen, onClose]);

    const handleApplyCoupon = async (e) => {
        e?.preventDefault();
        const code = couponCode.trim();
        if (!code) return;
        setStatus('loading');
        setErrorMessage('');
        try {
            const response = await discountApi.validate(code, cartTotal, isAuthenticated);
            if (response.success) {
                applyDiscount(response.data);
                setCouponCode('');
                toast.success(`Cupón ${response.data.code} aplicado`);
            }
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Cupón inválido');
        } finally {
            setStatus('idle');
        }
    };

    const handleCheckout = () => {
        onClose();
        navigate('/checkout');
    };

    const handleGoCatalog = () => {
        onClose();
        navigate('/productos');
    };

    const discountedTotal = getDiscountedTotal();
    const belowMinimum = hasOnlyLooseKilos() && !meetsMinimumPurchase(discountedTotal);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        className={styles.overlay}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />
                    <motion.aside
                        className={styles.drawer}
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                        aria-label="Carrito de compras"
                    >
                        <div className={styles.header}>
                            <div className={styles.headerTitle}>
                                <FiShoppingBag />
                                <h2>Tu carrito</h2>
                                {cart.length > 0 && <span className={styles.countPill}>{cart.length}</span>}
                            </div>
                            <button onClick={onClose} className={styles.closeBtn} aria-label="Cerrar carrito">
                                <FiX />
                            </button>
                        </div>

                        <div className={styles.itemsList}>
                            {cart.length === 0 ? (
                                <div className={styles.emptyCart}>
                                    <div className={styles.emptyIcon}><FiShoppingBag /></div>
                                    <h3>Tu carrito está vacío</h3>
                                    <p>Agregá productos del catálogo para armar tu pedido.</p>
                                    <button onClick={handleGoCatalog} className="premium-btn">
                                        Ver catálogo
                                    </button>
                                </div>
                            ) : (
                                cart.map((item) => {
                                    const nombre = item.nombre || item.name;
                                    const isCombo = item.type === 'combo';
                                    const mode = isCombo ? 'combo' : (item.purchaseMode === 'kilo' ? 'kilo' : 'bag');
                                    const unit = getItemPrice(item);
                                    const lineTotal = getItemSubtotal(item);
                                    const unitShort = mode === 'kilo' ? '/kg' : (mode === 'combo' ? '' : '/bolsa');
                                    const qtyUnit = mode === 'kilo' ? 'kg' : 'u.';

                                    return (
                                        <div key={`${item._id}-${item.type}-${item.purchaseMode}`} className={styles.cartItem}>
                                            <div className={styles.itemImage}>
                                                <ProductThumb product={item} />
                                            </div>
                                            <div className={styles.itemInfo}>
                                                <div className={styles.itemTop}>
                                                    <h4 className={styles.itemName}>{nombre}</h4>
                                                    <button
                                                        type="button"
                                                        className={styles.removeBtn}
                                                        onClick={() => removeFromCart(item._id, item.type || 'product', item.purchaseMode)}
                                                        aria-label={`Quitar ${nombre}`}
                                                    >
                                                        <FiTrash2 />
                                                    </button>
                                                </div>
                                                <span className={`${styles.modeChip} ${mode === 'kilo' ? styles.modeKilo : mode === 'combo' ? styles.modeCombo : ''}`}>
                                                    {isCombo ? 'Combo' : formatModeLabel(mode)}
                                                </span>
                                                <p className={styles.itemPrice}>
                                                    {formatCurrency(unit)} {unitShort}
                                                    {mode === 'bag' && item.quantity >= wholesaleMinQuantity && Number(item.precioMayor) > 0 && (
                                                        <span className={styles.wholesaleTag}>mayorista</span>
                                                    )}
                                                </p>
                                                <div className={styles.itemActions}>
                                                    <div className={styles.qtyBtn}>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateQuantity(item._id, item.type || 'product', item.purchaseMode, item.quantity - 1)}
                                                            aria-label="Restar"
                                                        >
                                                            <FiMinus />
                                                        </button>
                                                        <span>{item.quantity} {mode === 'kilo' ? 'kg' : ''}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateQuantity(item._id, item.type || 'product', item.purchaseMode, item.quantity + 1)}
                                                            aria-label="Sumar"
                                                        >
                                                            <FiPlus />
                                                        </button>
                                                    </div>
                                                    <strong className={styles.lineTotal}>{formatCurrency(lineTotal)}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {cart.length > 0 && (
                            <div className={styles.footer}>
                                <div className={styles.discountSection}>
                                    {!appliedDiscount ? (
                                        <form className={styles.couponInput} onSubmit={handleApplyCoupon}>
                                            <input
                                                type="text"
                                                placeholder="Código de cupón"
                                                value={couponCode}
                                                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                                aria-label="Código de cupón"
                                            />
                                            <button type="submit" disabled={status === 'loading' || !couponCode.trim()}>
                                                {status === 'loading' ? '...' : <><FiTag /> Aplicar</>}
                                            </button>
                                        </form>
                                    ) : (
                                        <div className={styles.appliedCoupon}>
                                            <div className={styles.couponLabel}>
                                                <FiCheck />
                                                <span>{appliedDiscount.code} aplicado</span>
                                            </div>
                                            <button type="button" onClick={removeDiscount} className={styles.removeDiscount}>
                                                Quitar
                                            </button>
                                        </div>
                                    )}
                                    {errorMessage && <p className={styles.errorText}><FiAlertCircle /> {errorMessage}</p>}
                                </div>

                                <div className={styles.summary}>
                                    <div className={styles.totalRow}>
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(cartTotal)}</span>
                                    </div>

                                    {appliedDiscount && (
                                        <div className={`${styles.totalRow} ${styles.discountRow}`}>
                                            <span>Descuento ({appliedDiscount.code})</span>
                                            <span>-{formatCurrency(cartTotal - discountedTotal)}</span>
                                        </div>
                                    )}

                                    <div className={`${styles.totalRow} ${styles.finalTotal}`}>
                                        <span>Total</span>
                                        <span>{formatCurrency(discountedTotal)}</span>
                                    </div>
                                </div>

                                {belowMinimum && (
                                    <p className={styles.minWarning}>
                                        <FiAlertCircle />
                                        <span>
                                            La compra mínima en kilos sueltos es {formatCurrency(MIN_LOOSE_KILOS_PURCHASE)}.
                                            Te faltan {formatCurrency(MIN_LOOSE_KILOS_PURCHASE - discountedTotal)}.
                                        </span>
                                    </p>
                                )}

                                <button
                                    type="button"
                                    className={styles.checkoutBtn}
                                    onClick={handleCheckout}
                                    disabled={belowMinimum}
                                >
                                    Finalizar pedido <FiArrowRight />
                                </button>

                                {!isAuthenticated && (
                                    <p className={styles.loyaltyTip}>
                                        <FiAlertCircle /> <span>Ingresá a tu cuenta para sumar puntos con tu compra.</span>
                                    </p>
                                )}
                            </div>
                        )}
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
};

export default CartDrawer;

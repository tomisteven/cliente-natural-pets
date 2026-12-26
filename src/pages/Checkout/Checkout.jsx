import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    FiUser, FiMapPin, FiMail, FiPhone, FiCreditCard, FiMessageSquare,
    FiCheckCircle, FiMessageCircle, FiArrowLeft, FiShoppingBag, FiAlertTriangle, FiEdit3
} from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/currencyFormatter';
import { getSurchargePercentage, formatModeLabel } from '../../utils/pricing';
import { buildWhatsAppMessage } from '../../utils/whatsappMessageBuilder';
import orderApi from '../../api/order.api';
import Seo from '../../components/Seo/Seo';
import styles from './Checkout.module.css';

const PAYMENT_OPTIONS = [
    {
        value: 'Efectivo',
        title: 'Efectivo',
        description: 'Pagás al recibir el pedido. Sin recargo.'
    },
    {
        value: 'Transferencia (+3.5%)',
        title: 'Transferencia bancaria',
        description: 'Recargo del 3,5% por transferencia.'
    }
];

const Checkout = () => {
    const {
        cart, cartTotal, getItemPrice, getItemSubtotal, appliedDiscount,
        getDiscountedTotal, hasOnlyLooseKilos, meetsMinimumPurchase,
        MIN_LOOSE_KILOS_PURCHASE, clearCart
    } = useCart();
    const { user, isAuthenticated, refreshUser } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: user?.nombre || '',
        address: '',
        city: '',
        phone: '',
        email: user?.email || '',
        paymentMethod: 'Efectivo',
        observations: ''
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [placedOrder, setPlacedOrder] = useState(null);

    const discountedTotal = getDiscountedTotal();
    const surchargePct = getSurchargePercentage(formData.paymentMethod);
    const surcharge = Math.round((discountedTotal * surchargePct) / 100);
    const finalTotal = discountedTotal + surcharge;
    const belowMinimum = hasOnlyLooseKilos() && !meetsMinimumPurchase(discountedTotal);

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = 'Ingresá tu nombre';
        if (!formData.address.trim()) newErrors.address = 'Ingresá la dirección de entrega';
        if (!formData.city.trim()) newErrors.city = 'Ingresá tu localidad';
        const phoneDigits = formData.phone.replace(/\D/g, '');
        if (!formData.phone.trim()) newErrors.phone = 'Ingresá un teléfono de contacto';
        else if (phoneDigits.length < 6) newErrors.phone = 'El teléfono no parece válido';
        if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'El email no es válido';
        return newErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleSubmit = async (e) => {
        e?.preventDefault();
        if (belowMinimum || submitting) return;

        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            toast.error('Revisá los campos marcados');
            return;
        }

        const orderData = {
            items: cart.map(item => ({
                product: item._id,
                nombre: item.nombre || item.name,
                precio: getItemPrice(item),
                quantity: item.quantity,
                type: item.type || 'product',
                purchaseMode: item.type === 'combo' ? 'bag' : (item.purchaseMode || 'bag'),
                extraKilos: 0
            })),
            subtotal: cartTotal,
            discountCode: appliedDiscount?.code,
            paymentMethod: formData.paymentMethod,
            observations: formData.observations.trim(),
            shippingData: {
                name: formData.name.trim(),
                address: formData.address.trim(),
                city: formData.city.trim(),
                phone: formData.phone.trim(),
                email: formData.email.trim()
            }
        };

        setSubmitting(true);
        try {
            const response = isAuthenticated
                ? await orderApi.create(orderData)
                : await orderApi.createGuestOrder(orderData);

            const order = response?.data;
            if (!order) throw new Error('No se pudo registrar el pedido');

            setPlacedOrder(order);
            clearCart();
            if (isAuthenticated) refreshUser();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            const msg = error.response?.data?.message || error.message || 'No se pudo registrar el pedido';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const noindexSeo = (
        <Seo
            title="Finalizar compra | Natural Pet S.R.L."
            description="Completá tus datos de contacto y envío para confirmar tu pedido mayorista en Natural Pet S.R.L."
            path="/checkout"
            robots="noindex, nofollow"
        />
    );

    // ---------- Pedido confirmado ----------
    if (placedOrder) {
        const waUrl = buildWhatsAppMessage(placedOrder);
        const itemCount = (placedOrder.items || []).reduce((acc, item) => acc + item.quantity, 0);
        return (
            <div className={styles.page}>
                {noindexSeo}
                <div className="container">
                    <div className={styles.successCard}>
                        <span className={styles.successIcon}><FiCheckCircle /></span>
                        <span className={styles.successEyebrow}>Pedido registrado</span>
                        <h1 className={styles.successTitle}>¡Gracias por tu pedido!</h1>
                        <p className={styles.successText}>
                            Guardamos tu pedido <strong>#{String(placedOrder._id).slice(-6).toUpperCase()}</strong>. Ahora envianos el detalle por WhatsApp para coordinar la entrega y el pago.
                        </p>

                        <div className={styles.successSummary}>
                            <div>
                                <span>Productos</span>
                                <strong>{itemCount}</strong>
                            </div>
                            <div>
                                <span>Forma de pago</span>
                                <strong>{String(placedOrder.paymentMethod).split(' (')[0]}</strong>
                            </div>
                            <div>
                                <span>Total</span>
                                <strong className={styles.successTotal}>{formatCurrency(placedOrder.total)}</strong>
                            </div>
                        </div>

                        <div className={styles.successActions}>
                            <a href={waUrl} target="_blank" rel="noreferrer" className={styles.waBtn}>
                                <FiMessageCircle /> Enviar pedido por WhatsApp
                            </a>
                            {isAuthenticated ? (
                                <Link to="/perfil" className="outline-btn">Ver mis pedidos</Link>
                            ) : (
                                <Link to="/productos" className="outline-btn">Seguir comprando</Link>
                            )}
                        </div>
                        <Link to="/productos" className={styles.successLink}>Volver al catálogo</Link>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- Carrito vacío ----------
    if (cart.length === 0) {
        return (
            <div className={styles.page}>
                {noindexSeo}
                <div className="container">
                    <div className={styles.emptyState}>
                        <span className={styles.emptyIcon}><FiShoppingBag /></span>
                        <h1>Tu carrito está vacío</h1>
                        <p>Agregá productos del catálogo para poder finalizar tu compra.</p>
                        <Link to="/productos" className="premium-btn">Ver catálogo</Link>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- Checkout ----------
    return (
        <div className={styles.page}>
            {noindexSeo}
            <div className="container">
                <button type="button" onClick={() => navigate(-1)} className={styles.backLink}>
                    <FiArrowLeft /> Volver
                </button>

                <header className={styles.header}>
                    <span className={styles.eyebrow}>Último paso</span>
                    <h1 className={styles.title}>Finalizar compra</h1>
                    <p className={styles.subtitle}>Completá tus datos y revisá el resumen antes de confirmar el pedido.</p>
                </header>

                <div className={styles.layout}>
                    <form className={styles.form} onSubmit={handleSubmit} noValidate>
                        <section className={styles.card}>
                            <div className={styles.cardHead}>
                                <span className={styles.cardIcon}><FiUser /></span>
                                <div>
                                    <h2>Datos de contacto y entrega</h2>
                                    <p>Los usamos para coordinar el envío de tu pedido.</p>
                                </div>
                            </div>

                            <div className={styles.gridTwo}>
                                <div className={styles.field}>
                                    <label htmlFor="name">Nombre y apellido *</label>
                                    <div className={`${styles.inputWrap} ${errors.name ? styles.hasError : ''}`}>
                                        <FiUser />
                                        <input id="name" name="name" type="text" value={formData.name} onChange={handleChange} placeholder="Juan Pérez" autoComplete="name" />
                                    </div>
                                    {errors.name && <span className={styles.error}>{errors.name}</span>}
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="phone">Teléfono / WhatsApp *</label>
                                    <div className={`${styles.inputWrap} ${errors.phone ? styles.hasError : ''}`}>
                                        <FiPhone />
                                        <input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} placeholder="11 5555-4444" autoComplete="tel" />
                                    </div>
                                    {errors.phone && <span className={styles.error}>{errors.phone}</span>}
                                </div>

                                <div className={`${styles.field} ${styles.fullWidth}`}>
                                    <label htmlFor="address">Dirección de entrega *</label>
                                    <div className={`${styles.inputWrap} ${errors.address ? styles.hasError : ''}`}>
                                        <FiMapPin />
                                        <input id="address" name="address" type="text" value={formData.address} onChange={handleChange} placeholder="Av. Principal 123" autoComplete="street-address" />
                                    </div>
                                    {errors.address && <span className={styles.error}>{errors.address}</span>}
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="city">Localidad *</label>
                                    <div className={`${styles.inputWrap} ${errors.city ? styles.hasError : ''}`}>
                                        <FiMapPin />
                                        <input id="city" name="city" type="text" value={formData.city} onChange={handleChange} placeholder="Glew, Burzaco, Adrogué..." autoComplete="address-level2" />
                                    </div>
                                    {errors.city && <span className={styles.error}>{errors.city}</span>}
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="email">Email (opcional)</label>
                                    <div className={`${styles.inputWrap} ${errors.email ? styles.hasError : ''}`}>
                                        <FiMail />
                                        <input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="juan@ejemplo.com" autoComplete="email" />
                                    </div>
                                    {errors.email && <span className={styles.error}>{errors.email}</span>}
                                </div>
                            </div>
                        </section>

                        <section className={styles.card}>
                            <div className={styles.cardHead}>
                                <span className={styles.cardIcon}><FiCreditCard /></span>
                                <div>
                                    <h2>Forma de pago</h2>
                                    <p>Elegí cómo querés abonar tu pedido.</p>
                                </div>
                            </div>

                            <div className={styles.paymentOptions}>
                                {PAYMENT_OPTIONS.map(option => (
                                    <label
                                        key={option.value}
                                        className={`${styles.paymentOption} ${formData.paymentMethod === option.value ? styles.paymentActive : ''}`}
                                    >
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value={option.value}
                                            checked={formData.paymentMethod === option.value}
                                            onChange={handleChange}
                                        />
                                        <span className={styles.radioDot} />
                                        <span className={styles.paymentText}>
                                            <strong>{option.title}</strong>
                                            <small>{option.description}</small>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </section>

                        <section className={styles.card}>
                            <div className={styles.cardHead}>
                                <span className={styles.cardIcon}><FiEdit3 /></span>
                                <div>
                                    <h2>Observaciones</h2>
                                    <p>Opcional: indicaciones especiales para la entrega.</p>
                                </div>
                            </div>
                            <textarea
                                name="observations"
                                value={formData.observations}
                                onChange={handleChange}
                                className={styles.textarea}
                                rows="3"
                                placeholder="Ej: Entregar por la tarde, avisar antes de llegar..."
                            />
                        </section>

                        <button type="submit" className={`premium-btn ${styles.mobileSubmit}`} disabled={submitting || belowMinimum}>
                            {submitting ? 'Confirmando pedido...' : 'Confirmar pedido'}
                        </button>
                    </form>

                    <aside className={styles.summary}>
                        <div className={styles.summaryCard}>
                            <h2>Resumen del pedido</h2>

                            <div className={styles.summaryItems}>
                                {cart.map(item => {
                                    const isCombo = item.type === 'combo';
                                    const mode = isCombo ? 'Combo' : formatModeLabel(item.purchaseMode);
                                    const name = item.nombre || item.name;
                                    return (
                                        <div key={`${item._id}-${item.type}-${item.purchaseMode}`} className={styles.summaryItem}>
                                            <div>
                                                <strong>{name}</strong>
                                                <span>{mode} · {item.quantity} {item.purchaseMode === 'kilo' && !isCombo ? 'kg' : 'u.'}</span>
                                            </div>
                                            <span className={styles.summaryItemTotal}>{formatCurrency(getItemSubtotal(item))}</span>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className={styles.summaryTotals}>
                                <div className={styles.summaryRow}>
                                    <span>Subtotal</span>
                                    <span>{formatCurrency(cartTotal)}</span>
                                </div>
                                {appliedDiscount && (
                                    <div className={`${styles.summaryRow} ${styles.discountRow}`}>
                                        <span>Descuento ({appliedDiscount.code})</span>
                                        <span>-{formatCurrency(cartTotal - discountedTotal)}</span>
                                    </div>
                                )}
                                {surcharge > 0 && (
                                    <div className={`${styles.summaryRow} ${styles.surchargeRow}`}>
                                        <span>Recargo por transferencia ({surchargePct}%)</span>
                                        <span>+{formatCurrency(surcharge)}</span>
                                    </div>
                                )}
                                <div className={`${styles.summaryRow} ${styles.finalRow}`}>
                                    <span>Total</span>
                                    <span>{formatCurrency(finalTotal)}</span>
                                </div>
                            </div>

                            {belowMinimum && (
                                <div className={styles.minimumWarning}>
                                    <FiAlertTriangle />
                                    <span>
                                        La compra mínima en kilos sueltos es {formatCurrency(MIN_LOOSE_KILOS_PURCHASE)}.
                                        Te faltan {formatCurrency(MIN_LOOSE_KILOS_PURCHASE - discountedTotal)}.
                                    </span>
                                </div>
                            )}

                            <button
                                type="button"
                                className={`premium-btn ${styles.submitBtn}`}
                                onClick={handleSubmit}
                                disabled={submitting || belowMinimum}
                            >
                                {submitting ? 'Confirmando pedido...' : <><FiMessageSquare /> Confirmar pedido</>}
                            </button>

                            <p className={styles.summaryNote}>
                                Al confirmar, registramos tu pedido y te damos el link para enviarlo por WhatsApp.
                            </p>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default Checkout;

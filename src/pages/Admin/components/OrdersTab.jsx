import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiPrinter, FiMessageCircle, FiChevronDown, FiChevronUp, FiShoppingBag,
    FiMapPin, FiPhone, FiCreditCard, FiClock
} from 'react-icons/fi';
import { formatCurrency } from '../../../utils/currencyFormatter';
import { formatModeLabel } from '../../../utils/pricing';
import { CONTACT } from '../../../utils/contact';
import styles from '../AdminDashboard.module.css';

const STATUS_OPTIONS = [
    { value: 'pendiente', label: 'Pendiente' },
    { value: 'procesando', label: 'Procesando' },
    { value: 'enviado', label: 'Enviado' },
    { value: 'entregado', label: 'Entregado' },
    { value: 'cancelado', label: 'Cancelado' }
];

const OrdersTab = () => {
    const { orders, loading, onUpdateStatus, onPrintTicket } = useOutletContext();
    const [expandedOrder, setExpandedOrder] = useState(null);

    if (loading) {
        return <div className="loader">Cargando pedidos...</div>;
    }

    const activeOrders = orders.filter(o => o.status !== 'cancelado');
    const billedTotal = activeOrders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);
    const pendingCount = orders.filter(o => ['pendiente', 'procesando'].includes(o.status)).length;

    return (
        <div className={styles.tabContent}>
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconBlue}`}><FiShoppingBag /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{orders.length}</span>
                        <span className={styles.statLabel}>Pedidos totales</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconAmber}`}><FiClock /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{pendingCount}</span>
                        <span className={styles.statLabel}>Pendientes / en proceso</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconGreen}`}><FiCreditCard /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{formatCurrency(billedTotal)}</span>
                        <span className={styles.statLabel}>Facturado (sin cancelados)</span>
                    </div>
                </div>
            </div>

            {orders.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiShoppingBag />
                    <h3>Todavía no hay pedidos</h3>
                    <p>Cuando un cliente confirme una compra, la vas a ver acá.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Pedido</th>
                                <th>Cliente</th>
                                <th>Total</th>
                                <th>Estado</th>
                                <th className={styles.actionsCol}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => {
                                const isOpen = expandedOrder === order._id;
                                const phoneDigits = (order.shippingData?.phone || '').replace(/\D/g, '');
                                const hasPhone = phoneDigits.length >= 6;
                                const waLink = hasPhone
                                    ? `https://wa.me/${phoneDigits.startsWith('54') ? phoneDigits : `549${phoneDigits}`}?text=${encodeURIComponent(`Hola ${order.shippingData?.name || ''}, te escribimos de Natural Pet por tu pedido #${order._id.slice(-6).toUpperCase()}.`)}`
                                    : null;

                                return (
                                    <React.Fragment key={order._id}>
                                        <tr
                                            className={`${styles.clickableRow} ${isOpen ? styles.rowExpanded : ''}`}
                                            onClick={() => setExpandedOrder(isOpen ? null : order._id)}
                                        >
                                            <td>
                                                <div className={styles.orderIdCell}>
                                                    <span className={styles.orderIdBadge}>#{order._id.slice(-6).toUpperCase()}</span>
                                                    <span className={styles.subText}>{new Date(order.createdAt).toLocaleDateString('es-AR')}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className={styles.customerCell}>
                                                    <strong>{order.shippingData?.name || 'Sin nombre'}</strong>
                                                    <span>{order.shippingData?.city || 'Sin localidad'}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className={styles.totalCell}>
                                                    <strong>{formatCurrency(order.total)}</strong>
                                                    <span className={styles.paymentBadge}>{String(order.paymentMethod || 'Efectivo').split(' (')[0]}</span>
                                                </div>
                                            </td>
                                            <td onClick={(e) => e.stopPropagation()}>
                                                <select
                                                    className={styles.statusSelect}
                                                    data-status={order.status}
                                                    value={order.status}
                                                    onChange={(e) => onUpdateStatus(order._id, e.target.value)}
                                                    aria-label={`Estado del pedido ${order._id.slice(-6)}`}
                                                >
                                                    {STATUS_OPTIONS.map(opt => (
                                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className={styles.actionsCol} onClick={(e) => e.stopPropagation()}>
                                                <div className={styles.rowActions}>
                                                    <button
                                                        type="button"
                                                        className={`${styles.iconAction} ${styles.iconActionBlue}`}
                                                        onClick={() => onPrintTicket(order)}
                                                        title="Ver / imprimir ticket"
                                                    >
                                                        <FiPrinter />
                                                    </button>
                                                    {waLink ? (
                                                        <a
                                                            href={waLink}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className={`${styles.iconAction} ${styles.iconActionGreen}`}
                                                            title="Contactar por WhatsApp"
                                                        >
                                                            <FiMessageCircle />
                                                        </a>
                                                    ) : (
                                                        <span className={`${styles.iconAction} ${styles.iconActionDisabled}`} title="El pedido no tiene teléfono">
                                                            <FiMessageCircle />
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>

                                        <AnimatePresence initial={false}>
                                            {isOpen && (
                                                <tr className={styles.detailRow}>
                                                    <td colSpan="5">
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            style={{ overflow: 'hidden' }}
                                                        >
                                                            <div className={styles.orderDetails}>
                                                                <div className={styles.detailCard}>
                                                                    <h4>Productos</h4>
                                                                    <div className={styles.orderItems}>
                                                                        {order.items.map((item, idx) => (
                                                                            <div key={idx} className={styles.orderItemRow}>
                                                                                <span className={styles.itemQty}>{item.quantity}×</span>
                                                                                <div className={styles.itemMain}>
                                                                                    <span className={styles.itemName}>{item.nombre}</span>
                                                                                    <span className={styles.itemMode}>
                                                                                        {item.type === 'combo' ? 'Combo' : formatModeLabel(item.purchaseMode)} · {formatCurrency(item.precio)} c/u
                                                                                    </span>
                                                                                </div>
                                                                                <strong className={styles.itemTotal}>{formatCurrency(item.precio * item.quantity)}</strong>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>

                                                                <div className={styles.detailCard}>
                                                                    <h4>Envío y cliente</h4>
                                                                    <ul className={styles.infoList}>
                                                                        <li><strong>Nombre:</strong> {order.shippingData?.name || '-'}</li>
                                                                        <li><FiPhone /> {order.shippingData?.phone || 'Sin teléfono'}</li>
                                                                        <li><FiMapPin /> {order.shippingData?.address || '-'}, {order.shippingData?.city || '-'}</li>
                                                                        <li>Email: {order.shippingData?.email || 'No proporcionado'}</li>
                                                                        {order.observations && <li className={styles.obsNote}><strong>Notas:</strong> {order.observations}</li>}
                                                                    </ul>
                                                                </div>

                                                                <div className={styles.detailCard}>
                                                                    <h4>Pago</h4>
                                                                    <p className={styles.paymentMethodText}><FiCreditCard /> {order.paymentMethod || 'Efectivo'}</p>
                                                                    <div className={styles.financials}>
                                                                        <div className={styles.finRow}>
                                                                            <span>Subtotal</span>
                                                                            <span>{formatCurrency(order.subtotal)}</span>
                                                                        </div>
                                                                        {order.discountValue > 0 && (
                                                                            <div className={`${styles.finRow} ${styles.finDiscount}`}>
                                                                                <span>Descuento{order.discountCode ? ` (${order.discountCode})` : ''}</span>
                                                                                <span>-{formatCurrency(order.discountValue)}</span>
                                                                            </div>
                                                                        )}
                                                                        {order.surcharge > 0 && (
                                                                            <div className={`${styles.finRow} ${styles.finSurcharge}`}>
                                                                                <span>Recargo por pago</span>
                                                                                <span>+{formatCurrency(order.surcharge)}</span>
                                                                            </div>
                                                                        )}
                                                                        <div className={`${styles.finRow} ${styles.finTotal}`}>
                                                                            <span>Total</span>
                                                                            <span>{formatCurrency(order.total)}</span>
                                                                        </div>
                                                                    </div>
                                                                    {order.isGuestOrder && <span className={styles.guestTag}>Pedido de invitado</span>}
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    </td>
                                                </tr>
                                            )}
                                        </AnimatePresence>
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            <p className={styles.tableHint}>
                <FiChevronDown /> Hacé clic en un pedido para ver el detalle completo. WhatsApp de la tienda: {CONTACT.phones[1]}.
            </p>
        </div>
    );
};

export default OrdersTab;

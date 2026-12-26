import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
    FiUser, FiAward, FiShoppingBag, FiLogOut, FiChevronDown, FiChevronUp,
    FiClock, FiEdit3, FiCheck, FiX, FiPackage, FiMapPin, FiPhone, FiCreditCard
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import authApi from '../../api/auth.api';
import orderApi from '../../api/order.api';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatModeLabel } from '../../utils/pricing';
import Seo from '../../components/Seo/Seo';
import styles from './Profile.module.css';

const STATUS_LABELS = {
    pendiente: 'Pendiente',
    procesando: 'Procesando',
    enviado: 'Enviado',
    entregado: 'Entregado',
    cancelado: 'Cancelado'
};

const Profile = () => {
    const { user, logout, refreshUser } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [expandedOrder, setExpandedOrder] = useState(null);

    const [editingName, setEditingName] = useState(false);
    const [nameValue, setNameValue] = useState(user?.nombre || '');
    const [savingName, setSavingName] = useState(false);

    const fetchOrders = useCallback(async () => {
        setLoadingOrders(true);
        try {
            const response = await orderApi.getMyOrders();
            if (response.success) setOrders(response.data || []);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoadingOrders(false);
        }
    }, []);

    useEffect(() => {
        if (activeTab === 'orders') fetchOrders();
    }, [activeTab, fetchOrders]);

    useEffect(() => {
        setNameValue(user?.nombre || '');
    }, [user?.nombre]);

    if (!user) return null;

    const handleSaveName = async () => {
        const trimmed = nameValue.trim();
        if (trimmed.length < 2) {
            toast.error('Ingresá un nombre válido');
            return;
        }
        setSavingName(true);
        try {
            await authApi.updateProfile({ nombre: trimmed });
            await refreshUser();
            toast.success('Perfil actualizado');
            setEditingName(false);
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo actualizar el perfil');
        } finally {
            setSavingName(false);
        }
    };

    return (
        <div className={styles.page}>
            <Seo
                title="Mi cuenta | Natural Pet S.R.L."
                description="Accedé a tu perfil, tus puntos acumulados y el historial de pedidos en Natural Pet S.R.L."
                path="/perfil"
                robots="noindex, nofollow"
            />
            <div className="container">
                <header className={styles.pageHeader}>
                    <span className={styles.eyebrow}>Mi cuenta</span>
                    <h1 className={styles.pageTitle}>Hola, {user.nombre?.split(' ')[0]}</h1>
                    <p className={styles.pageSubtitle}>Gestioná tus datos, tus puntos y el historial de tus pedidos.</p>
                </header>

                <div className={styles.layout}>
                    <aside className={styles.sidebar}>
                        <div className={styles.userCard}>
                            <div className={styles.avatar}>{user.nombre?.charAt(0)?.toUpperCase()}</div>
                            <h2 className={styles.userName}>{user.nombre}</h2>
                            <p className={styles.userEmail}>{user.email}</p>
                            <span className={styles.roleBadge}>
                                {user.role === 'admin' ? 'Administrador' : 'Cliente registrado'}
                            </span>
                        </div>

                        <nav className={styles.nav}>
                            <button
                                type="button"
                                className={`${styles.navItem} ${activeTab === 'profile' ? styles.navActive : ''}`}
                                onClick={() => setActiveTab('profile')}
                            >
                                <FiUser /> Mi perfil
                            </button>
                            <button
                                type="button"
                                className={`${styles.navItem} ${activeTab === 'orders' ? styles.navActive : ''}`}
                                onClick={() => setActiveTab('orders')}
                            >
                                <FiShoppingBag /> Mis compras
                            </button>
                            {user.role === 'admin' && (
                                <Link to="/admin" className={styles.navItem}>
                                    <FiPackage /> Panel de administración
                                </Link>
                            )}
                        </nav>

                        <button type="button" className={styles.logoutBtn} onClick={logout}>
                            <FiLogOut /> Cerrar sesión
                        </button>
                    </aside>

                    <main className={styles.content}>
                        {activeTab === 'profile' && (
                            <motion.div
                                className={styles.profileTab}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                            >
                                <div className={styles.pointsCard}>
                                    <div className={styles.pointsIcon}><FiAward /></div>
                                    <div className={styles.pointsInfo}>
                                        <span className={styles.pointsLabel}>Tus puntos Natural Pet</span>
                                        <strong className={styles.pointsValue}>{user.points || 0}</strong>
                                        <p>Sumás 1 punto por cada $100 de compra. Los puntos quedan acreditados en tu cuenta al confirmar cada pedido.</p>
                                    </div>
                                </div>

                                <div className={styles.infoCard}>
                                    <div className={styles.cardHead}>
                                        <div>
                                            <h3>Información de la cuenta</h3>
                                            <p>Tus datos personales y de contacto.</p>
                                        </div>
                                    </div>

                                    <div className={styles.infoGrid}>
                                        <div className={styles.infoItem}>
                                            <span className={styles.infoLabel}>Nombre completo</span>
                                            {editingName ? (
                                                <div className={styles.editRow}>
                                                    <input
                                                        type="text"
                                                        value={nameValue}
                                                        onChange={(e) => setNameValue(e.target.value)}
                                                        className={styles.editInput}
                                                        autoFocus
                                                    />
                                                    <button
                                                        type="button"
                                                        className={styles.saveBtn}
                                                        onClick={handleSaveName}
                                                        disabled={savingName}
                                                        aria-label="Guardar nombre"
                                                    >
                                                        <FiCheck />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={styles.cancelBtn}
                                                        onClick={() => { setEditingName(false); setNameValue(user.nombre); }}
                                                        aria-label="Cancelar"
                                                    >
                                                        <FiX />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className={styles.valueRow}>
                                                    <p>{user.nombre}</p>
                                                    <button type="button" className={styles.editLink} onClick={() => setEditingName(true)}>
                                                        <FiEdit3 /> Editar
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <div className={styles.infoItem}>
                                            <span className={styles.infoLabel}>Email</span>
                                            <p>{user.email}</p>
                                        </div>

                                        <div className={styles.infoItem}>
                                            <span className={styles.infoLabel}>Miembro desde</span>
                                            <p>{user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-AR') : '-'}</p>
                                        </div>

                                        <div className={styles.infoItem}>
                                            <span className={styles.infoLabel}>Tipo de cuenta</span>
                                            <p>{user.role === 'admin' ? 'Administrador' : 'Mayorista / minorista'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.benefitsCard}>
                                    <h3>Beneficios de tu cuenta</h3>
                                    <ul>
                                        <li><FiCheck /> Acceso a ofertas exclusivas y productos VIP.</li>
                                        <li><FiCheck /> Historial completo de tus pedidos.</li>
                                        <li><FiCheck /> Puntos canjeables por beneficios en tus próximas compras.</li>
                                    </ul>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'orders' && (
                            <div className={styles.ordersTab}>
                                <div className={styles.cardHead}>
                                    <div>
                                        <h3>Historial de pedidos</h3>
                                        <p>Revisá el estado y el detalle de cada compra.</p>
                                    </div>
                                </div>

                                {loadingOrders ? (
                                    <div className="loader">Cargando pedidos...</div>
                                ) : orders.length === 0 ? (
                                    <div className={styles.emptyOrders}>
                                        <FiShoppingBag />
                                        <h4>Todavía no tenés pedidos</h4>
                                        <p>Cuando hagas tu primera compra la vas a ver acá.</p>
                                        <Link to="/productos" className="premium-btn">Ver catálogo</Link>
                                    </div>
                                ) : (
                                    <div className={styles.ordersList}>
                                        {orders.map(order => {
                                            const isOpen = expandedOrder === order._id;
                                            return (
                                                <div key={order._id} className={`${styles.orderCard} ${isOpen ? styles.orderOpen : ''}`}>
                                                    <button
                                                        type="button"
                                                        className={styles.orderHeader}
                                                        onClick={() => setExpandedOrder(isOpen ? null : order._id)}
                                                    >
                                                        <div className={styles.orderMain}>
                                                            <span className={styles.orderIcon}><FiClock /></span>
                                                            <div>
                                                                <strong>Pedido #{order._id.slice(-6).toUpperCase()}</strong>
                                                                <span>{new Date(order.createdAt).toLocaleDateString('es-AR')}</span>
                                                            </div>
                                                        </div>
                                                        <div className={styles.orderRight}>
                                                            <span className={styles.statusBadge} data-status={order.status}>
                                                                {STATUS_LABELS[order.status] || order.status}
                                                            </span>
                                                            <strong className={styles.orderTotal}>{formatCurrency(order.total)}</strong>
                                                            {isOpen ? <FiChevronUp /> : <FiChevronDown />}
                                                        </div>
                                                    </button>

                                                    <AnimatePresence>
                                                        {isOpen && (
                                                            <motion.div
                                                                className={styles.orderDetails}
                                                                initial={{ height: 0, opacity: 0 }}
                                                                animate={{ height: 'auto', opacity: 1 }}
                                                                exit={{ height: 0, opacity: 0 }}
                                                                style={{ overflow: 'hidden' }}
                                                            >
                                                                <div className={styles.orderDetailsInner}>
                                                                    <div className={styles.itemsList}>
                                                                        {order.items.map((item, idx) => (
                                                                            <div key={idx} className={styles.orderItem}>
                                                                                <div>
                                                                                    <span>{item.nombre}</span>
                                                                                    <small>
                                                                                        {item.type === 'combo' ? 'Combo' : formatModeLabel(item.purchaseMode)} · {item.quantity} {item.purchaseMode === 'kilo' && item.type !== 'combo' ? 'kg' : 'u.'} × {formatCurrency(item.precio)}
                                                                                    </small>
                                                                                </div>
                                                                                <strong>{formatCurrency(item.precio * item.quantity)}</strong>
                                                                            </div>
                                                                        ))}
                                                                    </div>

                                                                    <div className={styles.orderMeta}>
                                                                        <div className={styles.metaBlock}>
                                                                            <h5>Entrega</h5>
                                                                            <p><FiMapPin /> {order.shippingData?.address}, {order.shippingData?.city}</p>
                                                                            {order.shippingData?.phone && <p><FiPhone /> {order.shippingData.phone}</p>}
                                                                        </div>
                                                                        <div className={styles.metaBlock}>
                                                                            <h5>Pago</h5>
                                                                            <p><FiCreditCard /> {order.paymentMethod}</p>
                                                                            <div className={styles.totalsMini}>
                                                                                <span>Subtotal: {formatCurrency(order.subtotal)}</span>
                                                                                {order.discountValue > 0 && <span className={styles.discount}>Descuento: -{formatCurrency(order.discountValue)}</span>}
                                                                                {order.surcharge > 0 && <span className={styles.surcharge}>Recargo: +{formatCurrency(order.surcharge)}</span>}
                                                                                <strong>Total: {formatCurrency(order.total)}</strong>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
};

export default Profile;

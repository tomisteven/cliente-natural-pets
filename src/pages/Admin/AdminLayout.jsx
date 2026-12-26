import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    FiPlus, FiBox, FiLayers, FiUsers, FiShoppingBag, FiMail, FiTag, FiSettings,
    FiMenu, FiX, FiExternalLink, FiLogOut, FiFolder
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import {
    getProducts, deleteProduct, updateProductsCategory, toggleProductStatus,
    reorderProducts, moveProductToTop
} from '../../api/product.api';
import { getCombos, deleteCombo } from '../../api/combo.api';
import authApi from '../../api/auth.api';
import orderApi from '../../api/order.api';
import discountApi from '../../api/discount.api';
import emailApi from '../../api/email.api';
import { getCategories } from '../../api/category.api';
import styles from './AdminDashboard.module.css';
import logo from '../../assets/logosrl.png';
import TicketPreviewModal from '../../components/admin/TicketPreviewModal';
import Seo from '../../components/Seo/Seo';

const ADMIN_PRODUCT_LIMIT = 50;

const PAGE_META = {
    '/admin/productos': { title: 'Productos', subtitle: 'Gestioná el catálogo, los precios, el stock y el orden en la home' },
    '/admin/categorias': { title: 'Categorías', subtitle: 'Ordená y administrá las categorías que se ven en la tienda' },
    '/admin/combos': { title: 'Combos', subtitle: 'Armá packs con descuento y controlá su estado' },
    '/admin/usuarios': { title: 'Usuarios', subtitle: 'Administrá clientes y administradores' },
    '/admin/pedidos': { title: 'Pedidos', subtitle: 'Seguí el estado de cada venta y emití tickets' },
    '/admin/emails': { title: 'Suscriptores', subtitle: 'Emails captados desde el sitio' },
    '/admin/cupones': { title: 'Cupones', subtitle: 'Creá y controlá descuentos y promociones' },
    '/admin/configuracion': { title: 'Configuración', subtitle: 'Reglas de precios y preferencias del sistema' }
};

const AdminLayout = () => {
    const [products, setProducts] = useState([]);
    const [combos, setCombos] = useState([]);
    const [users, setUsers] = useState([]);
    const [orders, setOrders] = useState([]);
    const [subscribers, setSubscribers] = useState([]);
    const [discounts, setDiscounts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [printingOrder, setPrintingOrder] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [searchParams, setSearchParams] = useSearchParams();
    const [adminProductPage, setAdminProductPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1));
    const [adminSearch, setAdminSearch] = useState(searchParams.get('search') || '');
    const [adminTotalPages, setAdminTotalPages] = useState(1);
    const [adminTotalResults, setAdminTotalResults] = useState(0);

    const { isAdmin: authIsAdmin, loading: authLoading, user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const meta = PAGE_META[location.pathname] || { title: 'Panel de administración', subtitle: 'Gestión de Natural Pet' };

    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    const fetchProducts = async (page = 1, search = '') => {
        try {
            const data = await getProducts({ limit: ADMIN_PRODUCT_LIMIT, page, search: search.trim(), isAdmin: true });
            setProducts(data.products || []);
            setAdminTotalPages(data.totalPages || 1);
            setAdminTotalResults(data.totalResults || 0);
        } catch (error) {
            console.warn('Error fetching products (admin):', error);
            throw error;
        }
    };

    const fetchData = async () => {
        if (!authIsAdmin || authLoading) return;
        setLoading(true);
        const results = await Promise.allSettled([
            fetchProducts(adminProductPage, adminSearch),
            getCombos(),
            authApi.getUsers(),
            orderApi.getAll(),
            emailApi.getAll(),
            discountApi.getAll(),
            getCategories()
        ]);

        if (results[1].status === 'fulfilled') setCombos(results[1].value || []);
        if (results[2].status === 'fulfilled') setUsers(results[2].value.data || []);
        if (results[3].status === 'fulfilled') setOrders(results[3].value.data || []);
        if (results[4].status === 'fulfilled') setSubscribers(results[4].value.data || []);
        if (results[5].status === 'fulfilled') setDiscounts(results[5].value.data || []);
        if (results[6].status === 'fulfilled') setCategories(results[6].value || []);

        results.forEach((res, i) => {
            if (res.status === 'rejected') console.warn(`Admin Fetch Error [${i}]:`, res.reason);
        });
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authIsAdmin, authLoading]);

    const updateUrlParams = (page, search) => {
        const next = new URLSearchParams(searchParams);
        if (page > 1) next.set('page', page); else next.delete('page');
        if (search) next.set('search', search); else next.delete('search');
        setSearchParams(next, { replace: true });
    };

    const handlePageChange = (newPage) => {
        const page = Math.min(Math.max(1, newPage), adminTotalPages || 1);
        setAdminProductPage(page);
        updateUrlParams(page, adminSearch);
        fetchProducts(page, adminSearch);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSearchSubmit = (term) => {
        const clean = (term || '').trim();
        setAdminSearch(clean);
        setAdminProductPage(1);
        updateUrlParams(1, clean);
        fetchProducts(1, clean);
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm('¿Eliminar este producto del catálogo?')) return;
        try {
            await deleteProduct(id);
            toast.success('Producto eliminado');
            fetchProducts(adminProductPage, adminSearch);
            getCategories().then(setCategories).catch(() => {});
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al eliminar producto');
        }
    };

    const handleToggleProductStatus = async (id) => {
        try {
            await toggleProductStatus(id);
            toast.success('Estado actualizado');
            fetchProducts(adminProductPage, adminSearch);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al cambiar el estado');
        }
    };

    const handleReorderProducts = async (orderedIds) => {
        try {
            await reorderProducts(orderedIds);
            toast.success('Orden del catálogo actualizado');
            await fetchProducts(adminProductPage, adminSearch);
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo guardar el orden');
        }
    };

    const handleMoveProductTop = async (id) => {
        try {
            await moveProductToTop(id);
            toast.success('Producto fijado al inicio del catálogo');
            await fetchProducts(adminProductPage, adminSearch);
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo mover el producto');
        }
    };

    const handleBulkCategoryUpdate = async (productIds, category) => {
        try {
            const { modifiedCount } = await updateProductsCategory(productIds, category);
            toast.success(`${modifiedCount} producto${modifiedCount !== 1 ? 's' : ''} actualizado${modifiedCount !== 1 ? 's' : ''}`);
            fetchProducts(adminProductPage, adminSearch);
            getCategories().then(setCategories).catch(() => {});
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al actualizar las categorías');
        }
    };

    const handleDeleteCombo = async (id) => {
        if (!window.confirm('¿Eliminar este combo?')) return;
        try {
            await deleteCombo(id);
            toast.success('Combo eliminado');
            refreshCombos();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al eliminar combo');
        }
    };

    const refreshCombos = async () => {
        try {
            const data = await getCombos();
            setCombos(data || []);
        } catch (error) {
            console.warn(error);
        }
    };

    const handleUpdateStatus = async (orderId, status) => {
        try {
            await orderApi.updateStatus(orderId, status);
            toast.success('Estado del pedido actualizado');
            const data = await orderApi.getAll();
            setOrders(data?.data || []);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al actualizar el estado');
        }
    };

    const handleDeleteDiscount = async (id) => {
        if (!window.confirm('¿Eliminar este cupón?')) return;
        try {
            await discountApi.delete(id);
            toast.success('Cupón eliminado');
            const data = await discountApi.getAll();
            setDiscounts(data?.data || []);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al eliminar el cupón');
        }
    };

    const handlePrintTicket = (order) => setPrintingOrder(order);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const navGroups = [
        {
            label: 'Operación',
            items: [
                { to: '/admin/productos', label: 'Productos', icon: FiBox, count: adminTotalResults },
                { to: '/admin/categorias', label: 'Categorías', icon: FiFolder, count: categories.length },
                { to: '/admin/combos', label: 'Combos', icon: FiLayers, count: combos.length },
                { to: '/admin/pedidos', label: 'Pedidos', icon: FiShoppingBag, count: orders.length }
            ]
        },
        {
            label: 'Marketing',
            items: [
                { to: '/admin/cupones', label: 'Cupones', icon: FiTag, count: discounts.length },
                { to: '/admin/emails', label: 'Suscriptores', icon: FiMail, count: subscribers.length }
            ]
        },
        {
            label: 'Sistema',
            items: [
                { to: '/admin/usuarios', label: 'Usuarios', icon: FiUsers, count: users.length },
                { to: '/admin/configuracion', label: 'Configuración', icon: FiSettings }
            ]
        }
    ];

    return (
        <div className={styles.admin}>
            <Seo
                title={`${meta.title} | Panel de administración — Natural Pet`}
                description={meta.subtitle || 'Panel de administración de Natural Pet S.R.L.'}
                path={location.pathname}
                robots="noindex, nofollow"
            />
            {sidebarOpen && <div className={styles.sidebarOverlay} onClick={() => setSidebarOpen(false)} />}

            <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
                <div className={styles.sidebarBrand}>
                    <img src={logo} alt="Natural Pet" className={styles.brandLogo} />
                    <span className={styles.brandCaption}>Panel de gestión</span>
                    <button type="button" className={styles.sidebarClose} onClick={() => setSidebarOpen(false)} aria-label="Cerrar menú">
                        <FiX />
                    </button>
                </div>

                <nav className={styles.sidebarNav}>
                    {navGroups.map(group => (
                        <div key={group.label} className={styles.navGroup}>
                            <span className={styles.navGroupLabel}>{group.label}</span>
                            {group.items.map(item => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                                    >
                                        <Icon className={styles.navIcon} />
                                        <span className={styles.navLabel}>{item.label}</span>
                                        {item.count !== undefined && <span className={styles.navCount}>{item.count}</span>}
                                    </NavLink>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className={styles.sidebarFooter}>
                    <Link to="/" className={styles.viewStore}>
                        <FiExternalLink /> Ver tienda online
                    </Link>
                    <div className={styles.sidebarUser}>
                        <span className={styles.userAvatar}>{user?.nombre?.charAt(0)?.toUpperCase() || 'A'}</span>
                        <div className={styles.userMeta}>
                            <strong>{user?.nombre || 'Administrador'}</strong>
                            <small>Administrador</small>
                        </div>
                    </div>
                    <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
                        <FiLogOut /> Cerrar sesión
                    </button>
                </div>
            </aside>

            <div className={styles.main}>
                <header className={styles.topbar}>
                    <div className={styles.topbarLeft}>
                        <button type="button" className={styles.menuBtn} onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
                            <FiMenu />
                        </button>
                        <div>
                            <h1 className={styles.pageTitle}>{meta.title}</h1>
                            <p className={styles.pageSubtitle}>{meta.subtitle}</p>
                        </div>
                    </div>
                    <div className={styles.topbarActions}>
                        <Link to="/admin/crear-combo" className="outline-btn">
                            <FiPlus /> Combo
                        </Link>
                        <Link to="/admin/crear-producto" className="premium-btn">
                            <FiPlus /> Producto
                        </Link>
                    </div>
                </header>

                <main className={styles.content}>
                    <Outlet context={{
                        products,
                        combos,
                        users,
                        orders,
                        subscribers,
                        discounts,
                        categories,
                        loading,
                        onDeleteProduct: handleDeleteProduct,
                        onToggleProductStatus: handleToggleProductStatus,
                        onReorderProducts: handleReorderProducts,
                        onMoveProductTop: handleMoveProductTop,
                        onBulkCategoryUpdate: handleBulkCategoryUpdate,
                        onDeleteCombo: handleDeleteCombo,
                        onUpdateStatus: handleUpdateStatus,
                        onDeleteDiscount: handleDeleteDiscount,
                        onPrintTicket: handlePrintTicket,
                        refreshData: fetchData,
                        refreshCombos,
                        adminProductPage,
                        adminTotalPages,
                        adminTotalResults,
                        setAdminProductPage: handlePageChange,
                        adminSearch,
                        onSearchSubmit: handleSearchSubmit
                    }} />
                </main>
            </div>

            <TicketPreviewModal order={printingOrder} onClose={() => setPrintingOrder(null)} />
        </div>
    );
};

export default AdminLayout;

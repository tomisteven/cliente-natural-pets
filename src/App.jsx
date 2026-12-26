import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { Toaster } from 'react-hot-toast';

// Components
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import CartDrawer from './components/CartDrawer/CartDrawer';
import DiscountPopup from './components/DiscountPopup/DiscountPopup';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import Seo from './components/Seo/Seo';

// Pages
import Home from './pages/Home/Home';
import Products from './pages/Products/Products';
import Combos from './pages/Combos/Combos';
import ProductDetail from './pages/ProductDetail/ProductDetail';
import Checkout from './pages/Checkout/Checkout';
import Profile from './pages/Profile/Profile';
import AdminLayout from './pages/Admin/AdminLayout';
import ProductForm from './pages/Admin/ProductForm';
import ComboForm from './pages/Admin/ComboForm';

// Admin Tabs
import ProductsTab from './pages/Admin/components/ProductsTab';
import CombosTab from './pages/Admin/components/CombosTab';
import UsersTab from './pages/Admin/components/UsersTab';
import OrdersTab from './pages/Admin/components/OrdersTab';
import EmailsTab from './pages/Admin/components/EmailsTab';
import DiscountsTab from './pages/Admin/components/DiscountsTab';
import SettingsTab from './pages/Admin/components/SettingsTab';
import CategoriesTab from './pages/Admin/components/CategoriesTab';

const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);
    return null;
};

const NotFound = () => {
    const location = useLocation();
    return (
        <>
            <Seo
                title="Página no encontrada | Natural Pet S.R.L."
                description="La página que buscás no existe o fue movida. Volvé al catálogo mayorista de Natural Pet S.R.L."
                path={location.pathname}
                robots="noindex, nofollow"
            />
            <div style={{ padding: '140px 20px', textAlign: 'center' }}>
                <p style={{ color: 'var(--secondary-color)', fontWeight: 800, letterSpacing: '0.2em', fontSize: '0.8rem' }}>ERROR 404</p>
                <h1 style={{ fontSize: '3rem', margin: '0.6rem 0' }}>Página no encontrada</h1>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>El enlace que seguiste no existe o fue movido.</p>
                <Link to="/" className="premium-btn">Volver al inicio</Link>
            </div>
        </>
    );
};

const AppShell = () => {
    const [isCartOpen, setIsCartOpen] = useState(false);
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');

    return (
        <div className="app">
            <ScrollToTop />
            {!isAdminRoute && <Header toggleCart={() => setIsCartOpen(true)} />}

            <main style={{ minHeight: isAdminRoute ? '100vh' : '70vh' }}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/productos" element={<Products />} />
                    <Route path="/combos" element={<Combos />} />
                    <Route path="/producto/:slug" element={<ProductDetail />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/perfil" element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    } />

                    {/* Admin Routes - Nested */}
                    <Route path="/admin" element={
                        <ProtectedRoute adminOnly>
                            <AdminLayout />
                        </ProtectedRoute>
                    }>
                        <Route index element={<Navigate to="/admin/productos" replace />} />
                        <Route path="productos" element={<ProductsTab />} />
                        <Route path="categorias" element={<CategoriesTab />} />
                        <Route path="combos" element={<CombosTab />} />
                        <Route path="usuarios" element={<UsersTab />} />
                        <Route path="pedidos" element={<OrdersTab />} />
                        <Route path="emails" element={<EmailsTab />} />
                        <Route path="cupones" element={<DiscountsTab />} />
                        <Route path="configuracion" element={<SettingsTab />} />
                    </Route>

                    {/* Admin Forms - Standalone */}
                    <Route path="/admin/crear-producto" element={
                        <ProtectedRoute adminOnly>
                            <ProductForm />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/editar-producto/:id" element={
                        <ProtectedRoute adminOnly>
                            <ProductForm />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/crear-combo" element={
                        <ProtectedRoute adminOnly>
                            <ComboForm />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/editar-combo/:id" element={
                        <ProtectedRoute adminOnly>
                            <ComboForm />
                        </ProtectedRoute>
                    } />

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </main>

            {!isAdminRoute && (
                <>
                    <Footer />
                    <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
                    <DiscountPopup />
                </>
            )}

            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        background: 'var(--surface)',
                        color: 'var(--text-primary)',
                        borderRadius: '14px',
                        border: '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-lg)',
                        padding: '14px 16px',
                        fontSize: '14px',
                        fontWeight: '600'
                    },
                    success: {
                        iconTheme: {
                            primary: 'var(--accent-color)',
                            secondary: '#fff',
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: 'var(--danger)',
                            secondary: '#fff',
                        },
                    },
                }}
            />
        </div>
    );
};

function App() {
    return (
        <AuthProvider>
            <CurrencyProvider>
                <ThemeProvider>
                    <CartProvider>
                        <Router>
                            <AppShell />
                        </Router>
                    </CartProvider>
                </ThemeProvider>
            </CurrencyProvider>
        </AuthProvider>
    );
}

export default App;

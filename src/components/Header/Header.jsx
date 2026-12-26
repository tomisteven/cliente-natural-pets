import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiShoppingBag, FiMenu, FiX, FiSun, FiMoon, FiUser, FiLogOut,
    FiAward, FiGrid, FiChevronDown, FiMessageCircle, FiTruck
} from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import AuthModal from '../Auth/AuthModal';
import styles from './Header.module.css';
import logo from '../../assets/logosrl.png';
import { CONTACT, buildWhatsAppUrl } from '../../utils/contact';

const Header = ({ toggleCart }) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const { cartCount } = useCart();
    const { theme, toggleTheme } = useTheme();
    const { user, logout, isAuthenticated } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const userMenuRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Abrir login si viene por redirect de ProtectedRoute
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (params.get('openLogin') === 'true' && !isAuthenticated) {
            setIsAuthModalOpen(true);
        }
    }, [location.search, isAuthenticated]);

    // Cerrar menús al cambiar de ruta
    useEffect(() => {
        setIsMenuOpen(false);
        setIsUserMenuOpen(false);
    }, [location.pathname]);

    // Cerrar menú de usuario al hacer clic afuera
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setIsUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleCloseAuth = () => {
        setIsAuthModalOpen(false);
        if (new URLSearchParams(location.search).get('openLogin') === 'true') {
            navigate(location.pathname, { replace: true });
        }
    };

    const navLinks = [
        { name: 'Inicio', path: '/' },
        { name: 'Catálogo', path: '/productos' },
        { name: 'Combos Oferta', path: '/combos' },
        ...(user?.role === 'admin' ? [{ name: 'Panel Admin', path: '/admin' }] : []),
    ];

    const isActive = (path) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path));

    const handleLogout = () => {
        logout();
        setIsUserMenuOpen(false);
        setIsMenuOpen(false);
        navigate('/');
    };

    return (
        <header className={`${styles.header} ${isScrolled ? styles.scrolled : ''}`}>
            {/* Barra superior de confianza */}
            <div className={styles.topbar}>
                <div className={`container ${styles.topbarInner}`}>
                    <span className={styles.topbarItem}><FiTruck /> Envíos sin cargo en zona sur</span>
                    <div className={styles.topbarLinks}>
                        <span className={styles.topbarItem}>Atención mayorista y minorista</span>
                        <a
                            href={buildWhatsAppUrl(CONTACT.whatsapp, 'Hola Natural Pet, quisiera hacer una consulta.')}
                            target="_blank"
                            rel="noreferrer"
                            className={styles.topbarWhatsapp}
                        >
                            <FiMessageCircle /> {CONTACT.phones[1]}
                        </a>
                    </div>
                </div>
            </div>

            <div className={`container ${styles.inner}`}>
                <Link to="/" className={styles.logo} aria-label="Natural Pet - Inicio">
                    <img src={logo} alt="Distribuidora Natural Pet S.R.L." className={styles.logoImage} />
                </Link>

                <nav className={styles.nav} aria-label="Navegación principal">
                    {navLinks.map((link) => (
                        <Link
                            key={link.path}
                            to={link.path}
                            className={`${styles.navLink} ${isActive(link.path) ? styles.navLinkActive : ''}`}
                        >
                            {link.name}
                        </Link>
                    ))}
                </nav>

                <div className={styles.actions}>
                    <button
                        className={styles.iconBtn}
                        onClick={toggleTheme}
                        aria-label="Cambiar tema"
                        title="Cambiar tema"
                    >
                        {theme === 'dark' ? <FiSun /> : <FiMoon />}
                    </button>

                    <div className={styles.userSection} ref={userMenuRef}>
                        {isAuthenticated ? (
                            <>
                                <button
                                    className={styles.userTrigger}
                                    onClick={() => setIsUserMenuOpen(prev => !prev)}
                                    aria-expanded={isUserMenuOpen}
                                >
                                    <span className={styles.avatar}>{user.nombre?.charAt(0)?.toUpperCase()}</span>
                                    <span className={styles.userName}>{user.nombre?.split(' ')[0]}</span>
                                    <FiChevronDown className={`${styles.chevron} ${isUserMenuOpen ? styles.chevronOpen : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {isUserMenuOpen && (
                                        <motion.div
                                            className={styles.userDropdown}
                                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                            transition={{ duration: 0.15 }}
                                        >
                                            <div className={styles.userCard}>
                                                <span className={styles.avatarLarge}>{user.nombre?.charAt(0)?.toUpperCase()}</span>
                                                <div>
                                                    <strong>{user.nombre}</strong>
                                                    <span>{user.email}</span>
                                                </div>
                                            </div>
                                            <div className={styles.pointsBadge}>
                                                <FiAward />
                                                <span>{user.points || 0} puntos acumulados</span>
                                            </div>
                                            <div className={styles.dropdownDivider} />
                                            <Link to="/perfil" className={styles.dropdownItem} onClick={() => setIsUserMenuOpen(false)}>
                                                <FiUser /> Mi perfil
                                            </Link>
                                            {user.role === 'admin' && (
                                                <Link to="/admin" className={styles.dropdownItem} onClick={() => setIsUserMenuOpen(false)}>
                                                    <FiGrid /> Panel de administración
                                                </Link>
                                            )}
                                            <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={handleLogout}>
                                                <FiLogOut /> Cerrar sesión
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </>
                        ) : (
                            <button className={styles.loginBtn} onClick={() => setIsAuthModalOpen(true)}>
                                <FiUser />
                                <span>Ingresar</span>
                            </button>
                        )}
                    </div>

                    <button className={styles.cartBtn} onClick={toggleCart} aria-label="Abrir carrito">
                        <FiShoppingBag />
                        <span className={styles.cartLabel}>Carrito</span>
                        {cartCount > 0 && (
                            <motion.span
                                key={cartCount}
                                initial={{ scale: 0.4 }}
                                animate={{ scale: 1 }}
                                className={styles.badge}
                            >
                                {cartCount}
                            </motion.span>
                        )}
                    </button>

                    <button
                        className={styles.mobileMenuBtn}
                        onClick={() => setIsMenuOpen(prev => !prev)}
                        aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                        aria-expanded={isMenuOpen}
                    >
                        {isMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        className={styles.mobileMenu}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                    >
                        <div className={`container ${styles.mobileMenuInner}`}>
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`${styles.mobileNavLink} ${isActive(link.path) ? styles.mobileNavLinkActive : ''}`}
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    {link.name}
                                </Link>
                            ))}
                            {isAuthenticated ? (
                                <>
                                    <Link to="/perfil" className={styles.mobileNavLink} onClick={() => setIsMenuOpen(false)}>
                                        Mi perfil ({user.points || 0} pts)
                                    </Link>
                                    <button className={styles.mobileLogout} onClick={handleLogout}>
                                        <FiLogOut /> Cerrar sesión
                                    </button>
                                </>
                            ) : (
                                <button
                                    className={styles.mobileLogin}
                                    onClick={() => { setIsMenuOpen(false); setIsAuthModalOpen(true); }}
                                >
                                    <FiUser /> Ingresar / Registrarme
                                </button>
                            )}
                            <a
                                href={buildWhatsAppUrl(CONTACT.whatsapp, 'Hola Natural Pet, quisiera hacer una consulta.')}
                                target="_blank"
                                rel="noreferrer"
                                className={styles.mobileWhatsapp}
                            >
                                <FiMessageCircle /> WhatsApp {CONTACT.phones[1]}
                            </a>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AuthModal isOpen={isAuthModalOpen} onClose={handleCloseAuth} />
        </header>
    );
};

export default Header;

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiMail, FiLock, FiUser, FiArrowRight, FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import styles from './AuthModal.module.css';

const AuthModal = ({ isOpen, onClose }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({ nombre: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, register } = useAuth();

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (isOpen) {
            setError('');
            setFormData({ nombre: '', email: '', password: '' });
            setIsLogin(true);
            setShowPassword(false);
        }
    }, [isOpen]);

    // Bloquea el scroll de la página mientras el modal está abierto
    useEffect(() => {
        if (!isOpen) return undefined;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const switchMode = () => {
        setIsLogin(prev => !prev);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            let result;
            if (isLogin) {
                result = await login({ email: formData.email.trim(), password: formData.password });
            } else {
                result = await register({
                    nombre: formData.nombre.trim(),
                    email: formData.email.trim(),
                    password: formData.password
                });
            }

            if (result.success) {
                onClose();
            } else {
                setError(result.message || 'No se pudo completar la operación');
            }
        } catch (err) {
            setError('Ocurrió un error inesperado. Intentá nuevamente.');
        } finally {
            setLoading(false);
        }
    };

    // Se monta en <body>: el header tiene backdrop-filter y sticky, lo que
    // convertía al header en el contenedor del position:fixed y cortaba el modal.
    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className={styles.overlay}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                >
                    <motion.div
                        className={styles.modal}
                        onClick={e => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.94, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: 18 }}
                        transition={{ duration: 0.2 }}
                        role="dialog"
                        aria-modal="true"
                        aria-label={isLogin ? 'Iniciar sesión' : 'Crear cuenta'}
                    >
                        <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar">
                            <FiX />
                        </button>

                        <div className={styles.head}>
                            <span className={styles.badge}>{isLogin ? 'Bienvenido de nuevo' : 'Nueva cuenta'}</span>
                            <h2 className={styles.title}>
                                {isLogin ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}
                            </h2>
                            <p className={styles.subtitle}>
                                {isLogin
                                    ? 'Gestioná tus pedidos, tus puntos y tus beneficios mayoristas.'
                                    : 'Sumá puntos en cada compra y accedé a ofertas exclusivas.'}
                            </p>
                        </div>

                        {error && (
                            <div className={styles.error}>
                                <FiAlertCircle /> <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className={styles.form}>
                            {!isLogin && (
                                <div className={styles.inputGroup}>
                                    <FiUser className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        name="nombre"
                                        placeholder="Nombre y apellido"
                                        value={formData.nombre}
                                        onChange={handleChange}
                                        autoComplete="name"
                                        required
                                    />
                                </div>
                            )}

                            <div className={styles.inputGroup}>
                                <FiMail className={styles.inputIcon} />
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Correo electrónico"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <FiLock className={styles.inputIcon} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    placeholder="Contraseña"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={6}
                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                    required
                                />
                                <button
                                    type="button"
                                    className={styles.eyeBtn}
                                    onClick={() => setShowPassword(prev => !prev)}
                                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                >
                                    {showPassword ? <FiEyeOff /> : <FiEye />}
                                </button>
                            </div>

                            <button type="submit" className={styles.submitBtn} disabled={loading}>
                                {loading ? (
                                    <span className={styles.spinner} aria-label="Cargando" />
                                ) : (
                                    <>
                                        {isLogin ? 'Iniciar sesión' : 'Crear cuenta'}
                                        <FiArrowRight />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className={styles.footer}>
                            <span>{isLogin ? '¿No tenés cuenta?' : '¿Ya tenés cuenta?'}</span>
                            <button type="button" className={styles.toggleBtn} onClick={switchMode}>
                                {isLogin ? 'Registrate acá' : 'Iniciá sesión'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default AuthModal;

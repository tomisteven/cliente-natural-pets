import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { FiX, FiMail, FiSend, FiCheckCircle, FiGift } from 'react-icons/fi';
import emailApi from '../../api/email.api';
import popupImage from '../../assets/popup_dog_food.png';
import styles from './DiscountPopup.module.css';

const AUTO_OPEN_DELAY = 14000;

const DiscountPopup = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle | loading | success | error
    const [message, setMessage] = useState('');
    const location = useLocation();

    useEffect(() => {
        const handleOpen = () => setIsVisible(true);
        window.addEventListener('openDiscountPopup', handleOpen);
        return () => window.removeEventListener('openDiscountPopup', handleOpen);
    }, []);

    useEffect(() => {
        // Solo auto-abrir en la home, una vez por sesión
        if (location.pathname !== '/') return undefined;
        let hasSeen = false;
        try { hasSeen = sessionStorage.getItem('hasSeenDiscountPopup') === 'true'; } catch (e) { /* noop */ }
        if (hasSeen) return undefined;

        const timer = setTimeout(() => setIsVisible(true), AUTO_OPEN_DELAY);
        return () => clearTimeout(timer);
    }, [location.pathname]);

    const handleClose = () => {
        setIsVisible(false);
        try { sessionStorage.setItem('hasSeenDiscountPopup', 'true'); } catch (e) { /* noop */ }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('loading');
        setMessage('');

        try {
            const response = await emailApi.subscribe({ email: email.trim(), source: 'popup' });
            if (response.success) {
                setStatus('success');
                setTimeout(handleClose, 2600);
            }
        } catch (err) {
            setStatus('error');
            setMessage(err.response?.data?.message || 'No pudimos suscribirte. Intentá nuevamente.');
        }
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    className={styles.overlay}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={handleClose}
                >
                    <motion.div
                        className={styles.modal}
                        initial={{ opacity: 0, scale: 0.94, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: 16 }}
                        transition={{ duration: 0.22 }}
                        onClick={e => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Novedades y ofertas"
                    >
                        <button className={styles.closeBtn} onClick={handleClose} aria-label="Cerrar">
                            <FiX />
                        </button>

                        <div className={styles.imageSection} style={{ backgroundImage: `url(${popupImage})` }}>
                            <span className={styles.imageBadge}><FiGift /> Círculo Natural Pet</span>
                        </div>

                        <div className={styles.content}>
                            <span className={styles.tag}>Beneficio exclusivo</span>
                            <h2 className={styles.title}>Ofertas y novedades en tu correo</h2>
                            <p className={styles.description}>
                                Sumate al Círculo Natural Pet y recibí primero las promociones mayoristas, combos y novedades pensadas para tu negocio.
                            </p>

                            {status === 'success' ? (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={styles.success}
                                >
                                    <FiCheckCircle /> ¡Listo! Ya estás suscripto.
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} className={styles.form}>
                                    {status === 'error' && <div className={styles.errorMessage}>{message}</div>}
                                    <div className={styles.inputWrapper}>
                                        <FiMail className={styles.mailIcon} />
                                        <input
                                            type="email"
                                            placeholder="Tu mejor email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className={styles.input}
                                            aria-label="Email"
                                        />
                                    </div>
                                    <button type="submit" className={styles.submitBtn} disabled={status === 'loading'}>
                                        {status === 'loading' ? 'Enviando...' : <><FiSend /> Quiero recibir ofertas</>}
                                    </button>
                                </form>
                            )}

                            <p className={styles.footerText}>Solo ofertas relevantes. Podés darte de baja cuando quieras.</p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default DiscountPopup;

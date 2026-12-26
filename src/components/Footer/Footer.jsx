import React from 'react';
import { Link } from 'react-router-dom';
import { FiInstagram, FiFacebook, FiMessageCircle, FiMapPin, FiMail, FiPhone } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/logosrl.png';
import { CONTACT, buildWhatsAppUrl } from '../../utils/contact';
import styles from './Footer.module.css';

const Footer = () => {
    const { user } = useAuth();

    return (
        <footer className={styles.footer}>
            <div className={`container ${styles.grid}`}>
                <div className={styles.brand}>
                    <Link to="/" className={styles.logoBox} aria-label="Natural Pet - Inicio">
                        <img src={logo} alt="Distribuidora Natural Pet S.R.L." className={styles.logoImage} />
                    </Link>
                    <p className={styles.desc}>
                        Distribuidora mayorista de alimentos para mascotas y cereales. Más de 15 años abasteciendo pet shops, veterinarias y comercios de la zona sur.
                    </p>
                    <div className={styles.social}>
                        <a href="#" aria-label="Instagram"><FiInstagram /></a>
                        <a href="#" aria-label="Facebook"><FiFacebook /></a>
                        <a href={buildWhatsAppUrl(CONTACT.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp"><FiMessageCircle /></a>
                    </div>
                </div>

                <div className={styles.column}>
                    <h3>Navegación</h3>
                    <ul>
                        <li><Link to="/">Inicio</Link></li>
                        <li><Link to="/productos">Catálogo</Link></li>
                        <li><Link to="/combos">Combos y ofertas</Link></li>
                        <li><Link to="/perfil">Mi cuenta</Link></li>
                        {user?.role === 'admin' && <li><Link to="/admin">Panel de administración</Link></li>}
                    </ul>
                </div>

                <div className={styles.column}>
                    <h3>Sucursales</h3>
                    <ul className={styles.contactList}>
                        {CONTACT.branches.map((branch) => (
                            <li key={branch}>
                                <FiMapPin className={styles.icon} />
                                <span>{branch}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className={styles.column}>
                    <h3>Contacto</h3>
                    <ul className={styles.contactList}>
                        <li>
                            <FiMail className={styles.icon} />
                            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                        </li>
                        {CONTACT.phones.map((phone, index) => (
                            <li key={phone}>
                                {index === 0 ? <FiPhone className={styles.icon} /> : <FiMessageCircle className={styles.icon} />}
                                <a
                                    href={buildWhatsAppUrl(`549${phone.replace(/\D/g, '')}`)}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    {phone}
                                </a>
                            </li>
                        ))}
                    </ul>
                    <p className={styles.shippingNote}>
                        Envíos sin cargo en {CONTACT.zones.join(', ')}.
                    </p>
                </div>
            </div>

            <div className={`container ${styles.bottom}`}>
                <p>&copy; {new Date().getFullYear()} {CONTACT.brand} — Todos los derechos reservados.</p>
                <span className={styles.legal}>Precios expresados en pesos argentinos (ARS)</span>
            </div>
        </footer>
    );
};

export default Footer;

import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiMail, FiCopy, FiCheckCircle, FiSlash } from 'react-icons/fi';
import styles from '../AdminDashboard.module.css';

const EmailsTab = () => {
    const { subscribers, loading } = useOutletContext();
    const [copied, setCopied] = useState(false);

    if (loading) {
        return <div className="loader">Cargando emails...</div>;
    }

    const activeCount = subscribers.filter(s => s.isActive).length;

    const handleCopyAll = async () => {
        const emails = subscribers.filter(s => s.isActive).map(s => s.email).join(', ');
        if (!emails) {
            toast.error('No hay emails activos para copiar');
            return;
        }
        try {
            await navigator.clipboard.writeText(emails);
            setCopied(true);
            toast.success('Emails copiados al portapapeles');
            setTimeout(() => setCopied(false), 2500);
        } catch (error) {
            toast.error('No se pudo copiar al portapapeles');
        }
    };

    return (
        <div className={styles.tabContent}>
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconBlue}`}><FiMail /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{subscribers.length}</span>
                        <span className={styles.statLabel}>Suscriptores totales</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconGreen}`}><FiCheckCircle /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{activeCount}</span>
                        <span className={styles.statLabel}>Suscripciones activas</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconAmber}`}><FiSlash /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{subscribers.length - activeCount}</span>
                        <span className={styles.statLabel}>Dados de baja</span>
                    </div>
                </div>
            </div>

            <div className={styles.toolbar}>
                <p className={styles.toolbarText}>Emails captados desde el popup de novedades del sitio.</p>
                <button type="button" className="outline-btn" onClick={handleCopyAll} disabled={subscribers.length === 0}>
                    {copied ? <><FiCheckCircle /> Copiado</> : <><FiCopy /> Copiar emails activos</>}
                </button>
            </div>

            {subscribers.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiMail />
                    <h3>Todavía no hay suscriptores</h3>
                    <p>Cuando los clientes se suscriban desde el popup, aparecerán acá.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Email</th>
                                <th>Origen</th>
                                <th>Fecha de suscripción</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {subscribers.map(sub => (
                                <tr key={sub._id}>
                                    <td><strong>{sub.email}</strong></td>
                                    <td>
                                        <span className={`${styles.audienceBadge} ${styles.roleNeutral}`}>
                                            {sub.source === 'popup' ? 'Popup del sitio' : sub.source || 'Sitio'}
                                        </span>
                                    </td>
                                    <td><span className={styles.subText}>{new Date(sub.createdAt).toLocaleDateString('es-AR')}</span></td>
                                    <td>
                                        <span className={`${styles.statusPill} ${sub.isActive ? styles.statusPillOn : styles.statusPillOff}`}>
                                            {sub.isActive ? 'Suscrito' : 'Desuscrito'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default EmailsTab;

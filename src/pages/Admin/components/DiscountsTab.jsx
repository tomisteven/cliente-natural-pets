import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiX, FiTag, FiUsers, FiUser, FiPercent, FiGift } from 'react-icons/fi';
import { createDiscount } from '../../../api/discount.api';
import { formatCurrency } from '../../../utils/currencyFormatter';
import styles from '../AdminDashboard.module.css';

const EMPTY_FORM = {
    code: '',
    type: 'percentage',
    value: '',
    minPurchase: 0,
    usageLimit: '',
    targetAudience: 'all'
};

const AUDIENCE_LABELS = {
    all: 'Todos',
    mayorista: 'Mayorista',
    minorista: 'Minorista'
};

const TYPE_LABELS = {
    percentage: 'Porcentaje',
    fixed: 'Monto fijo',
    shipping: 'Envío gratis'
};

const DiscountsTab = () => {
    const { discounts, loading, onDeleteDiscount, refreshData } = useOutletContext();
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    const closeModal = () => {
        setShowModal(false);
        setFormData(EMPTY_FORM);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        if (formData.type !== 'shipping' && !(Number(formData.value) > 0)) {
            toast.error('Ingresá un valor de descuento válido');
            return;
        }
        setIsSubmitting(true);
        try {
            await createDiscount({
                ...formData,
                code: formData.code.trim().toUpperCase(),
                value: formData.type === 'shipping' ? 0 : Number(formData.value),
                minPurchase: Number(formData.minPurchase) || 0,
                usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null
            });
            toast.success('Cupón creado correctamente');
            closeModal();
            refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al crear el cupón');
        } finally {
            setIsSubmitting(false);
        }
    };

    const activeCount = discounts.filter(d => d.isActive).length;
    const mayoristaCount = discounts.filter(d => d.targetAudience === 'mayorista').length;

    return (
        <div className={styles.tabContent}>
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconBlue}`}><FiTag /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{discounts.length}</span>
                        <span className={styles.statLabel}>Cupones totales</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconGreen}`}><FiPercent /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{activeCount}</span>
                        <span className={styles.statLabel}>Cupones activos</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconAmber}`}><FiUsers /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{mayoristaCount}</span>
                        <span className={styles.statLabel}>Solo mayoristas</span>
                    </div>
                </div>
            </div>

            <div className={styles.toolbar}>
                <p className={styles.toolbarText}>Los cupones se validan al instante en el carrito y se descuentan del total del pedido.</p>
                <button type="button" className="premium-btn" onClick={() => setShowModal(true)}>
                    <FiPlus /> Nuevo cupón
                </button>
            </div>

            {loading ? (
                <div className="loader">Cargando cupones...</div>
            ) : discounts.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiGift />
                    <h3>No hay cupones creados</h3>
                    <p>Creá tu primer cupón para atraer ventas o premiar a tus clientes mayoristas.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Audiencia</th>
                                <th>Tipo</th>
                                <th>Valor</th>
                                <th>Mín. compra</th>
                                <th>Usos</th>
                                <th>Estado</th>
                                <th className={styles.actionsCol}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {discounts.map(discount => (
                                <tr key={discount._id}>
                                    <td><span className={styles.codeChip}>{discount.code}</span></td>
                                    <td>
                                        <span className={`${styles.audienceBadge} ${discount.targetAudience === 'mayorista' ? styles.roleAdmin : discount.targetAudience === 'minorista' ? styles.roleUser : styles.roleNeutral}`}>
                                            {discount.targetAudience === 'mayorista' && <FiUsers />}
                                            {discount.targetAudience === 'minorista' && <FiUser />}
                                            {AUDIENCE_LABELS[discount.targetAudience] || 'Todos'}
                                        </span>
                                    </td>
                                    <td>{TYPE_LABELS[discount.type] || discount.type}</td>
                                    <td>
                                        {discount.type === 'percentage' && `${discount.value}%`}
                                        {discount.type === 'fixed' && formatCurrency(discount.value)}
                                        {discount.type === 'shipping' && '—'}
                                    </td>
                                    <td>{discount.minPurchase > 0 ? formatCurrency(discount.minPurchase) : 'Sin mínimo'}</td>
                                    <td>{discount.usageCount || 0} / {discount.usageLimit || '∞'}</td>
                                    <td>
                                        <span className={`${styles.statusPill} ${discount.isActive ? styles.statusPillOn : styles.statusPillOff}`}>
                                            {discount.isActive ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className={styles.actionsCol}>
                                        <div className={styles.rowActions}>
                                            <button type="button" className={styles.deleteBtn} onClick={() => onDeleteDiscount(discount._id)} title="Eliminar cupón">
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <div className={styles.modalOverlay} onClick={closeModal}>
                    <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
                        <div className={styles.modalHeader}>
                            <div>
                                <h3>Crear nuevo cupón</h3>
                                <p>Definí el código, el beneficio y a quién está dirigido.</p>
                            </div>
                            <button type="button" className={styles.modalClose} onClick={closeModal} aria-label="Cerrar">
                                <FiX />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.modalForm}>
                            <div className={styles.formGroup}>
                                <label><FiTag /> Código del cupón</label>
                                <input
                                    type="text"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                    required
                                    placeholder="Ej: MAYO20"
                                    style={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label>Audiencia del cupón</label>
                                <select
                                    value={formData.targetAudience}
                                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                                >
                                    <option value="all">Todos (clientes e invitados)</option>
                                    <option value="mayorista">Solo clientes registrados</option>
                                    <option value="minorista">Solo invitados (sin cuenta)</option>
                                </select>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.formGroup}>
                                    <label>Tipo de descuento</label>
                                    <select
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    >
                                        <option value="percentage">Porcentaje (%)</option>
                                        <option value="fixed">Monto fijo ($)</option>
                                        <option value="shipping">Envío gratis</option>
                                    </select>
                                </div>
                                <div className={styles.formGroup}>
                                    <label>Valor</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.value}
                                        onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                                        required={formData.type !== 'shipping'}
                                        disabled={formData.type === 'shipping'}
                                        placeholder={formData.type === 'percentage' ? 'Ej: 15' : 'Ej: 5000'}
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.formGroup}>
                                    <label>Compra mínima (ARS)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.minPurchase}
                                        onChange={(e) => setFormData({ ...formData, minPurchase: e.target.value })}
                                        placeholder="0"
                                    />
                                </div>
                                <div className={styles.formGroup}>
                                    <label>Límite de usos</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.usageLimit}
                                        onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                                        placeholder="Ilimitado"
                                    />
                                </div>
                            </div>

                            <div className={styles.modalActions}>
                                <button type="button" className="outline-btn" onClick={closeModal}>Cancelar</button>
                                <button type="submit" className="premium-btn" disabled={isSubmitting}>
                                    {isSubmitting ? 'Creando...' : 'Crear cupón'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DiscountsTab;

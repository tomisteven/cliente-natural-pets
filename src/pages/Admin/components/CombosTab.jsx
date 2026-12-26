import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { FiEdit, FiTrash2, FiLayers, FiPlus } from 'react-icons/fi';
import { formatCurrency } from '../../../utils/currencyFormatter';
import styles from '../AdminDashboard.module.css';

const CombosTab = () => {
    const { combos, loading, onDeleteCombo } = useOutletContext();

    if (loading) {
        return <div className="loader">Cargando combos...</div>;
    }

    return (
        <div className={styles.tabContent}>
            <div className={styles.toolbar}>
                <p className={styles.toolbarText}>Los combos activos se muestran en la tienda con su descuento ya calculado.</p>
                <Link to="/admin/crear-combo" className="premium-btn">
                    <FiPlus /> Nuevo combo
                </Link>
            </div>

            {combos.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiLayers />
                    <h3>No hay combos creados</h3>
                    <p>Armá packs con descuento para aumentar el ticket promedio de tus clientes.</p>
                    <Link to="/admin/crear-combo" className="premium-btn"><FiPlus /> Crear primer combo</Link>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Combo</th>
                                <th>Productos</th>
                                <th>Precio base</th>
                                <th>Precio final</th>
                                <th>Descuento</th>
                                <th>Estado</th>
                                <th className={styles.actionsCol}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {combos.map(combo => (
                                <tr key={combo._id}>
                                    <td>
                                        <div className={styles.productText}>
                                            <strong>{combo.name}</strong>
                                            {combo.description && <span>{combo.description}</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={styles.countChip}>{(combo.products || []).length} producto{(combo.products || []).length !== 1 ? 's' : ''}</span>
                                    </td>
                                    <td>{formatCurrency(combo.basePrice)}</td>
                                    <td><strong className={styles.accentText}>{formatCurrency(combo.finalPrice)}</strong></td>
                                    <td>
                                        <span className={styles.discountChip}>-{combo.discountPercentage || 0}%</span>
                                    </td>
                                    <td>
                                        <span className={`${styles.statusPill} ${combo.isActive ? styles.statusPillOn : styles.statusPillOff}`}>
                                            {combo.isActive ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className={styles.actionsCol}>
                                        <div className={styles.rowActions}>
                                            <Link to={`/admin/editar-combo/${combo._id}`} className={styles.editBtn} title="Editar combo">
                                                <FiEdit />
                                            </Link>
                                            <button type="button" onClick={() => onDeleteCombo(combo._id)} className={styles.deleteBtn} title="Eliminar combo">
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
        </div>
    );
};

export default CombosTab;

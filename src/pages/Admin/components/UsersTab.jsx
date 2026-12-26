import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    FiPlus, FiEdit2, FiTrash2, FiX, FiUser, FiMail, FiShield, FiSearch,
    FiCheckCircle, FiSlash, FiUsers, FiAward, FiLock
} from 'react-icons/fi';
import authApi from '../../../api/auth.api';
import styles from '../AdminDashboard.module.css';

const EMPTY_FORM = { nombre: '', email: '', password: '', role: 'user' };

const UsersTab = () => {
    const { users, loading, refreshData } = useOutletContext();
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    const openCreateModal = () => {
        setEditingUser(null);
        setFormData(EMPTY_FORM);
        setShowModal(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        setFormData({ nombre: user.nombre || '', email: user.email || '', password: '', role: user.role || 'user' });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingUser(null);
        setFormData(EMPTY_FORM);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        if (!editingUser && formData.password.length < 6) {
            toast.error('La contraseña debe tener al menos 6 caracteres');
            return;
        }
        if (editingUser && formData.password && formData.password.length < 6) {
            toast.error('La nueva contraseña debe tener al menos 6 caracteres');
            return;
        }
        setSaving(true);
        try {
            if (editingUser) {
                const payload = {
                    nombre: formData.nombre.trim(),
                    email: formData.email.trim(),
                    role: formData.role
                };
                if (formData.password) payload.password = formData.password;
                await authApi.updateUser(editingUser._id, payload);
                toast.success('Usuario actualizado');
            } else {
                await authApi.createUser({
                    nombre: formData.nombre.trim(),
                    email: formData.email.trim(),
                    password: formData.password,
                    role: formData.role
                });
                toast.success('Usuario creado');
            }
            await refreshData();
            closeModal();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al guardar el usuario');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (userId) => {
        if (!window.confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) return;
        try {
            await authApi.deleteUser(userId);
            toast.success('Usuario eliminado');
            refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al eliminar usuario');
        }
    };

    const handleToggleStatus = async (userId) => {
        try {
            await authApi.toggleUserStatus(userId);
            toast.success('Estado actualizado');
            refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al cambiar el estado');
        }
    };

    const filteredUsers = users.filter(user =>
        (user.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.email || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const activeCount = users.filter(u => u.isActive).length;
    const adminCount = users.filter(u => u.role === 'admin').length;

    return (
        <div className={styles.tabContent}>
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconBlue}`}><FiUsers /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{users.length}</span>
                        <span className={styles.statLabel}>Usuarios totales</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconGreen}`}><FiCheckCircle /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{activeCount}</span>
                        <span className={styles.statLabel}>Cuentas activas</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconAmber}`}><FiShield /></span>
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{adminCount}</span>
                        <span className={styles.statLabel}>Administradores</span>
                    </div>
                </div>
            </div>

            <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                    <FiSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Buscar por nombre o email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={styles.searchInput}
                        aria-label="Buscar usuarios"
                    />
                    {searchTerm && (
                        <button type="button" className={styles.clearSearch} onClick={() => setSearchTerm('')} aria-label="Limpiar">
                            <FiX />
                        </button>
                    )}
                </div>
                <button type="button" className="premium-btn" onClick={openCreateModal}>
                    <FiPlus /> Nuevo usuario
                </button>
            </div>

            {loading ? (
                <div className="loader">Cargando usuarios...</div>
            ) : filteredUsers.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiUser />
                    <h3>No se encontraron usuarios</h3>
                    <p>Probá con otra búsqueda o creá un usuario nuevo.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Usuario</th>
                                <th>Email</th>
                                <th>Rol</th>
                                <th>Puntos</th>
                                <th>Estado</th>
                                <th>Registro</th>
                                <th className={styles.actionsCol}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map(user => (
                                <tr key={user._id}>
                                    <td>
                                        <div className={styles.userCell}>
                                            <span className={styles.userAvatarSmall}>{user.nombre?.charAt(0)?.toUpperCase()}</span>
                                            <strong>{user.nombre}</strong>
                                        </div>
                                    </td>
                                    <td><span className={styles.subText}>{user.email}</span></td>
                                    <td>
                                        <span className={`${styles.roleBadge} ${user.role === 'admin' ? styles.roleAdmin : styles.roleUser}`}>
                                            {user.role === 'admin' ? 'Admin' : 'Cliente'}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={styles.pointsChip}><FiAward /> {user.points || 0}</span>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className={`${styles.statusToggle} ${user.isActive ? styles.statusOn : styles.statusOff}`}
                                            onClick={() => handleToggleStatus(user._id)}
                                            title={user.isActive ? 'Desactivar cuenta' : 'Activar cuenta'}
                                        >
                                            {user.isActive ? <FiCheckCircle /> : <FiSlash />}
                                            {user.isActive ? 'Activo' : 'Inactivo'}
                                        </button>
                                    </td>
                                    <td><span className={styles.subText}>{new Date(user.createdAt).toLocaleDateString('es-AR')}</span></td>
                                    <td className={styles.actionsCol}>
                                        <div className={styles.rowActions}>
                                            <button type="button" className={styles.editBtn} onClick={() => openEditModal(user)} title="Editar usuario">
                                                <FiEdit2 />
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.deleteBtn}
                                                onClick={() => handleDelete(user._id)}
                                                title="Eliminar usuario"
                                                disabled={user.role === 'admin'}
                                            >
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
                                <h3>{editingUser ? 'Editar usuario' : 'Nuevo usuario'}</h3>
                                <p>{editingUser ? 'Actualizá los datos o la contraseña del usuario.' : 'Creá una cuenta para un cliente o administrador.'}</p>
                            </div>
                            <button type="button" className={styles.modalClose} onClick={closeModal} aria-label="Cerrar">
                                <FiX />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.modalForm}>
                            <div className={styles.formGroup}>
                                <label><FiUser /> Nombre completo</label>
                                <input
                                    type="text"
                                    value={formData.nombre}
                                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                    required
                                    placeholder="Ej: Juan Pérez"
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label><FiMail /> Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                    placeholder="ejemplo@email.com"
                                />
                            </div>

                            <div className={styles.row}>
                                <div className={styles.formGroup}>
                                    <label><FiLock /> {editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        required={!editingUser}
                                        placeholder={editingUser ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}
                                        minLength={editingUser && !formData.password ? undefined : 6}
                                    />
                                </div>
                                <div className={styles.formGroup}>
                                    <label><FiShield /> Rol</label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                    >
                                        <option value="user">Cliente</option>
                                        <option value="admin">Administrador</option>
                                    </select>
                                </div>
                            </div>

                            <div className={styles.modalActions}>
                                <button type="button" className="outline-btn" onClick={closeModal}>Cancelar</button>
                                <button type="submit" className="premium-btn" disabled={saving}>
                                    {saving ? 'Guardando...' : editingUser ? 'Guardar cambios' : 'Crear usuario'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersTab;

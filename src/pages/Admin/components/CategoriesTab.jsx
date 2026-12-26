import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    FiFolder, FiPlus, FiTrash2, FiArrowUp, FiArrowDown, FiMoreVertical, FiTag, FiPackage, FiInfo
} from 'react-icons/fi';
import { createCategory, deleteCategory, reorderCategories } from '../../../api/category.api';
import styles from '../AdminDashboard.module.css';

const CategoriesTab = () => {
    const { categories, loading, refreshData } = useOutletContext();
    const [newName, setNewName] = useState('');
    const [creating, setCreating] = useState(false);
    const [savingOrder, setSavingOrder] = useState(false);
    const [dragIndex, setDragIndex] = useState(null);
    const [overIndex, setOverIndex] = useState(null);

    useEffect(() => {
        setDragIndex(null);
        setOverIndex(null);
    }, [categories]);

    const applyOrder = async (nextCategories) => {
        if (savingOrder || nextCategories.length < 2) return;
        setSavingOrder(true);
        try {
            await reorderCategories(nextCategories.map(c => c._id));
            toast.success('Orden de categorías actualizado');
            await refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo guardar el orden');
        } finally {
            setSavingOrder(false);
        }
    };

    const moveBy = (index, delta) => {
        const target = index + delta;
        if (target < 0 || target >= categories.length || savingOrder) return;
        const next = [...categories];
        [next[index], next[target]] = [next[target], next[index]];
        applyOrder(next);
    };

    const handleDragStart = (e, index) => {
        if (savingOrder) {
            e.preventDefault();
            return;
        }
        setDragIndex(index);
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', String(index)); } catch (err) { /* noop */ }
    };

    const handleDragOver = (e, index) => {
        if (dragIndex === null) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (overIndex !== index) setOverIndex(index);
    };

    const handleDrop = (e, index) => {
        e.preventDefault();
        const raw = e.dataTransfer.getData('text/plain');
        const from = dragIndex !== null ? dragIndex : Number(raw);
        setDragIndex(null);
        setOverIndex(null);
        if (!Number.isInteger(from) || from < 0 || from >= categories.length || from === index) return;
        const next = [...categories];
        const [moved] = next.splice(from, 1);
        next.splice(index, 0, moved);
        applyOrder(next);
    };

    const handleDragEnd = () => {
        setDragIndex(null);
        setOverIndex(null);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) {
            toast.error('Ingresá el nombre de la categoría');
            return;
        }
        if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
            toast.error('Esa categoría ya existe');
            return;
        }
        setCreating(true);
        try {
            await createCategory({ name });
            toast.success('Categoría creada');
            setNewName('');
            await refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo crear la categoría');
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (category) => {
        if (category.productCount > 0) {
            toast.error(`“${category.name}” tiene ${category.productCount} productos. Reasignalos antes de eliminarla.`);
            return;
        }
        if (!window.confirm(`¿Eliminar la categoría “${category.name}”?`)) return;
        try {
            await deleteCategory(category._id);
            toast.success('Categoría eliminada');
            await refreshData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'No se pudo eliminar la categoría');
        }
    };

    if (loading) {
        return <div className="loader">Cargando categorías...</div>;
    }

    return (
        <div className={styles.tabContent}>
            <p className={styles.reorderHint}>
                <FiInfo />
                <span>
                    El orden de esta lista define cómo aparecen las categorías en la <strong>home</strong>, en el catálogo y en los filtros.
                    Arrastrá desde <strong>⋮</strong> o usá las flechas. Para eliminar una categoría primero reasigná sus productos
                    (Productos → seleccionar → <strong>Aplicar categoría</strong>).
                </span>
            </p>

            <form className={styles.categoryForm} onSubmit={handleCreate}>
                <div className={styles.searchBox}>
                    <FiTag className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Nueva categoría (ej: ALIMENTO PARA GATOS)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className={styles.searchInput}
                        aria-label="Nombre de la nueva categoría"
                    />
                </div>
                <button type="submit" className="premium-btn" disabled={creating}>
                    <FiPlus /> {creating ? 'Creando...' : 'Agregar categoría'}
                </button>
            </form>

            {categories.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiFolder />
                    <h3>No hay categorías activas</h3>
                    <p>Creá la primera categoría para organizar tu catálogo.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.dragCol} title="Arrastrá para ordenar">Orden</th>
                                <th style={{ width: '64px' }}>#</th>
                                <th>Categoría</th>
                                <th>Productos</th>
                                <th className={styles.actionsCol}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.map((category, index) => {
                                const isDragging = dragIndex === index;
                                const isOver = overIndex === index && dragIndex !== null && dragIndex !== index;
                                const rowClass = [
                                    isDragging ? styles.rowDragging : '',
                                    isOver ? styles.dragOverRow : ''
                                ].filter(Boolean).join(' ');

                                return (
                                    <tr
                                        key={category._id}
                                        className={rowClass}
                                        onDragOver={(e) => handleDragOver(e, index)}
                                        onDrop={(e) => handleDrop(e, index)}
                                    >
                                        <td className={styles.dragCol}>
                                            <span
                                                className={styles.dragHandle}
                                                draggable={!savingOrder}
                                                onDragStart={(e) => handleDragStart(e, index)}
                                                onDragEnd={handleDragEnd}
                                                title="Arrastrá para cambiar el orden"
                                                role="button"
                                                aria-label={`Arrastrar categoría ${category.name} para reordenar`}
                                            >
                                                <FiMoreVertical />
                                            </span>
                                        </td>
                                        <td>
                                            <span className={styles.orderIndex}>{index + 1}</span>
                                        </td>
                                        <td>
                                            <div className={styles.categoryNameCell}>
                                                <span className={`${styles.statIcon} ${styles.statIconBlue}`} style={{ width: 36, height: 36, borderRadius: 10, fontSize: '0.95rem' }}>
                                                    <FiFolder />
                                                </span>
                                                <strong>{category.name}</strong>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={styles.categoryCount}>
                                                <FiPackage /> {category.productCount || 0} producto{category.productCount !== 1 ? 's' : ''}
                                            </span>
                                        </td>
                                        <td className={styles.actionsCol}>
                                            <div className={styles.rowActions}>
                                                <button
                                                    type="button"
                                                    onClick={() => moveBy(index, -1)}
                                                    className={styles.orderBtn}
                                                    title="Subir"
                                                    disabled={index === 0 || savingOrder}
                                                >
                                                    <FiArrowUp />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => moveBy(index, 1)}
                                                    className={styles.orderBtn}
                                                    title="Bajar"
                                                    disabled={index === categories.length - 1 || savingOrder}
                                                >
                                                    <FiArrowDown />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(category)}
                                                    className={styles.deleteBtn}
                                                    title={category.productCount > 0 ? 'Tiene productos asignados: reasignalos antes de eliminar' : 'Eliminar categoría'}
                                                    disabled={category.productCount > 0}
                                                >
                                                    <FiTrash2 />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default CategoriesTab;

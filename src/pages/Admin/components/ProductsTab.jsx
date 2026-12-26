import React, { useState, useEffect, useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
    FiEdit, FiTrash2, FiSearch, FiX, FiPackage, FiChevronLeft, FiChevronRight,
    FiToggleLeft, FiToggleRight, FiMoreVertical, FiArrowUp, FiArrowDown, FiChevronsUp, FiMove
} from 'react-icons/fi';
import { formatCurrency } from '../../../utils/currencyFormatter';
import { canSellByKilo, getKiloPrice } from '../../../utils/pricing';
import ProductThumb from '../../../components/ProductThumb/ProductThumb';
import styles from '../AdminDashboard.module.css';

const ProductsTab = () => {
    const {
        products,
        categories,
        loading,
        onDeleteProduct,
        onToggleProductStatus,
        onReorderProducts,
        onMoveProductTop,
        onBulkCategoryUpdate,
        adminProductPage,
        adminTotalPages,
        adminTotalResults,
        setAdminProductPage,
        adminSearch,
        onSearchSubmit
    } = useOutletContext();

    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [searchInput, setSearchInput] = useState(adminSearch || '');
    const [draggedIndex, setDraggedIndex] = useState(null);
    const [overIndex, setOverIndex] = useState(null);
    const [savingOrder, setSavingOrder] = useState(false);
    const debounceRef = useRef(null);

    useEffect(() => {
        setSearchInput(adminSearch || '');
    }, [adminSearch]);

    // Limpiar selección cuando cambia la página o la búsqueda
    useEffect(() => {
        setSelectedIds([]);
    }, [adminProductPage, adminSearch]);

    useEffect(() => {
        setDraggedIndex(null);
        setOverIndex(null);
    }, [products]);

    useEffect(() => () => clearTimeout(debounceRef.current), []);

    const triggerSearch = (value) => {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => onSearchSubmit(value), 350);
    };

    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearchInput(value);
        triggerSearch(value);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        clearTimeout(debounceRef.current);
        onSearchSubmit(searchInput);
    };

    const handleClearSearch = () => {
        setSearchInput('');
        clearTimeout(debounceRef.current);
        onSearchSubmit('');
    };

    const allSelected = products.length > 0 && products.every(p => selectedIds.includes(p._id));

    const toggleSelectAll = () => {
        setSelectedIds(allSelected ? [] : products.map(p => p._id));
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
    };

    const handleApplyBulkCategory = async () => {
        if (!selectedCategory || selectedIds.length === 0 || isUpdating) return;
        setIsUpdating(true);
        await onBulkCategoryUpdate(selectedIds, selectedCategory);
        setSelectedIds([]);
        setSelectedCategory('');
        setIsUpdating(false);
    };

    // ---------- Orden manual ----------
    const applyOrder = async (nextProducts) => {
        if (savingOrder || nextProducts.length < 2) return;
        setSavingOrder(true);
        try {
            await onReorderProducts(nextProducts.map(p => p._id));
        } finally {
            setSavingOrder(false);
        }
    };

    const moveBy = (index, delta) => {
        const target = index + delta;
        if (target < 0 || target >= products.length || savingOrder) return;
        const next = [...products];
        [next[index], next[target]] = [next[target], next[index]];
        applyOrder(next);
    };

    const handlePinTop = async (id) => {
        if (savingOrder) return;
        setSavingOrder(true);
        try {
            await onMoveProductTop(id);
        } finally {
            setSavingOrder(false);
        }
    };

    const handleDragStart = (e, index) => {
        if (savingOrder) {
            e.preventDefault();
            return;
        }
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', String(index)); } catch (err) { /* noop */ }
    };

    const handleDragOver = (e, index) => {
        if (draggedIndex === null) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (overIndex !== index) setOverIndex(index);
    };

    const handleDrop = (e, index) => {
        e.preventDefault();
        const raw = e.dataTransfer.getData('text/plain');
        const from = draggedIndex !== null ? draggedIndex : Number(raw);
        setDraggedIndex(null);
        setOverIndex(null);
        if (!Number.isInteger(from) || from < 0 || from >= products.length || from === index) return;
        const next = [...products];
        const [moved] = next.splice(from, 1);
        next.splice(index, 0, moved);
        applyOrder(next);
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
        setOverIndex(null);
    };

    const renderPageNumbers = () => {
        const pages = [];
        const pagesToShow = new Set([1, adminTotalPages, adminProductPage - 1, adminProductPage, adminProductPage + 1]);
        const sorted = [...pagesToShow].filter(p => p >= 1 && p <= adminTotalPages).sort((a, b) => a - b);
        let prev = 0;
        sorted.forEach(p => {
            if (prev && p - prev > 1) pages.push(`ellipsis-${p}`);
            pages.push(p);
            prev = p;
        });
        return pages.map(item => (
            typeof item === 'number' ? (
                <button
                    key={item}
                    type="button"
                    className={`${styles.pageBtn} ${item === adminProductPage ? styles.pageBtnActive : ''}`}
                    onClick={() => setAdminProductPage(item)}
                >
                    {item}
                </button>
            ) : (
                <span key={item} className={styles.ellipsis}>…</span>
            )
        ));
    };

    return (
        <div className={styles.tabContent}>
            <div className={styles.toolbar}>
                <form className={styles.searchBox} onSubmit={handleSearchSubmit}>
                    <FiSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Buscar producto por nombre o SKU..."
                        value={searchInput}
                        onChange={handleSearchChange}
                        className={styles.searchInput}
                        aria-label="Buscar productos"
                    />
                    {searchInput && (
                        <button type="button" className={styles.clearSearch} onClick={handleClearSearch} aria-label="Limpiar búsqueda">
                            <FiX />
                        </button>
                    )}
                </form>

                {adminSearch && (
                    <span className={styles.filterChip}>
                        Búsqueda: “{adminSearch}” · {adminTotalResults} resultado{adminTotalResults !== 1 ? 's' : ''}
                    </span>
                )}
            </div>

            {selectedIds.length > 0 && (
                <div className={styles.bulkBar}>
                    <span className={styles.bulkCount}>{selectedIds.length} seleccionado{selectedIds.length !== 1 ? 's' : ''}</span>
                    <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className={styles.select}
                        aria-label="Nueva categoría"
                    >
                        <option value="">Elegir categoría...</option>
                        {categories.map(cat => (
                            <option key={cat._id} value={cat.name}>{cat.name}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="premium-btn"
                        onClick={handleApplyBulkCategory}
                        disabled={isUpdating || !selectedCategory}
                    >
                        {isUpdating ? 'Aplicando...' : 'Aplicar categoría'}
                    </button>
                    <button type="button" className={styles.linkBtn} onClick={() => { setSelectedIds([]); setSelectedCategory(''); }}>
                        Cancelar
                    </button>
                </div>
            )}

            {!loading && products.length > 1 && (
                <p className={styles.reorderHint}>
                    <FiMove />
                    <span>
                        <strong>Orden en la home:</strong> arrastrá las filas desde el ícono <strong>⋮</strong> o usá las flechas <strong>↑ ↓</strong>.
                        Con <FiChevronsUp style={{ display: 'inline', verticalAlign: '-2px' }} /> fijás un producto primero de todo el catálogo, aunque esté en otra página.
                    </span>
                </p>
            )}

            {loading ? (
                <div className="loader">Cargando productos...</div>
            ) : products.length === 0 ? (
                <div className={styles.emptyState}>
                    <FiPackage />
                    <h3>No se encontraron productos</h3>
                    <p>Probá con otra búsqueda o cargá un producto nuevo.</p>
                </div>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.checkCol}>
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={toggleSelectAll}
                                        aria-label="Seleccionar todos"
                                    />
                                </th>
                                <th className={styles.dragCol} title="Arrastrá para ordenar">Orden</th>
                                <th>Producto</th>
                                <th>Categoría</th>
                                <th>Precios</th>
                                <th>Stock</th>
                                <th>Estado</th>
                                <th className={styles.actionsColWide}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((product, index) => {
                                const stock = Number(product.stock) || 0;
                                const selected = selectedIds.includes(product._id);
                                const isDragging = draggedIndex === index;
                                const isOver = overIndex === index && draggedIndex !== null && draggedIndex !== index;
                                const rowClass = [
                                    selected ? styles.rowSelected : '',
                                    isDragging ? styles.rowDragging : '',
                                    isOver ? styles.dragOverRow : ''
                                ].filter(Boolean).join(' ');

                                return (
                                    <tr
                                        key={product._id}
                                        className={rowClass}
                                        onDragOver={(e) => handleDragOver(e, index)}
                                        onDrop={(e) => handleDrop(e, index)}
                                    >
                                        <td className={styles.checkCol}>
                                            <input
                                                type="checkbox"
                                                checked={selected}
                                                onChange={() => toggleSelect(product._id)}
                                                aria-label={`Seleccionar ${product.nombre}`}
                                            />
                                        </td>
                                        <td className={styles.dragCol}>
                                            <span
                                                className={styles.dragHandle}
                                                draggable={!savingOrder}
                                                onDragStart={(e) => handleDragStart(e, index)}
                                                onDragEnd={handleDragEnd}
                                                title="Arrastrá para cambiar el orden"
                                                role="button"
                                                aria-label={`Arrastrar ${product.nombre} para reordenar`}
                                            >
                                                <FiMoreVertical />
                                            </span>
                                        </td>
                                        <td>
                                            <div className={styles.productCell}>
                                                <div className={styles.productThumb}>
                                                    <ProductThumb product={product} />
                                                </div>
                                                <div className={styles.productText}>
                                                    <strong>{product.nombre}</strong>
                                                    <span>SKU {product.sku}{product.kilos > 0 ? ` · ${product.kilos} kg` : ''}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={styles.categoryBadge}>{product.categoria}</span>
                                        </td>
                                        <td>
                                            <div className={styles.priceStack}>
                                                <span><em>Menor</em> {formatCurrency(product.precioMenor > 0 ? product.precioMenor : product.precio)}</span>
                                                {product.precioMayor > 0 && (
                                                    <span><em>Mayor</em> {formatCurrency(product.precioMayor)}</span>
                                                )}
                                                {canSellByKilo(product) && (
                                                    <span className={styles.kiloPrice}><em>Kilo</em> {formatCurrency(getKiloPrice(product))}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`${styles.stockPill} ${stock <= 0 ? styles.stockOut : stock <= 10 ? styles.stockLow : styles.stockOk}`}>
                                                {stock <= 0 ? 'Sin stock' : `${stock} u.`}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className={`${styles.statusToggle} ${product.isActive ? styles.statusOn : styles.statusOff}`}
                                                onClick={() => onToggleProductStatus(product._id)}
                                                title={product.isActive ? 'Desactivar producto' : 'Activar producto'}
                                            >
                                                {product.isActive ? <FiToggleRight /> : <FiToggleLeft />}
                                                {product.isActive ? 'Activo' : 'Inactivo'}
                                            </button>
                                        </td>
                                        <td className={styles.actionsColWide}>
                                            <div className={styles.rowActions}>
                                                <button
                                                    type="button"
                                                    onClick={() => handlePinTop(product._id)}
                                                    className={`${styles.iconAction} ${styles.iconActionAmber}`}
                                                    title="Fijar primero en la home"
                                                    disabled={savingOrder}
                                                >
                                                    <FiChevronsUp />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => moveBy(index, -1)}
                                                    className={styles.orderBtn}
                                                    title="Subir un lugar"
                                                    disabled={index === 0 || savingOrder}
                                                >
                                                    <FiArrowUp />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => moveBy(index, 1)}
                                                    className={styles.orderBtn}
                                                    title="Bajar un lugar"
                                                    disabled={index === products.length - 1 || savingOrder}
                                                >
                                                    <FiArrowDown />
                                                </button>
                                                <Link
                                                    to={`/admin/editar-producto/${product.slug}`}
                                                    className={styles.editBtn}
                                                    title="Editar producto"
                                                >
                                                    <FiEdit />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteProduct(product._id)}
                                                    className={styles.deleteBtn}
                                                    title="Eliminar producto"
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

            {!loading && adminTotalResults > 0 && (
                <div className={styles.paginationBar}>
                    <span className={styles.paginationInfo}>
                        Mostrando <strong>{products.length}</strong> de <strong>{adminTotalResults}</strong> productos
                        {adminTotalPages > 1 && <> · Página <strong>{adminProductPage}</strong> de <strong>{adminTotalPages}</strong></>}
                    </span>

                    {adminTotalPages > 1 && (
                        <div className={styles.pagination}>
                            <button
                                type="button"
                                className={styles.pageNavBtn}
                                onClick={() => setAdminProductPage(adminProductPage - 1)}
                                disabled={adminProductPage <= 1}
                            >
                                <FiChevronLeft /> Anterior
                            </button>
                            <div className={styles.pageNumbers}>{renderPageNumbers()}</div>
                            <button
                                type="button"
                                className={styles.pageNavBtn}
                                onClick={() => setAdminProductPage(adminProductPage + 1)}
                                disabled={adminProductPage >= adminTotalPages}
                            >
                                Siguiente <FiChevronRight />
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProductsTab;

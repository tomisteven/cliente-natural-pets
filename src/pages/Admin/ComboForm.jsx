import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiArrowLeft, FiLayers, FiPackage, FiSave, FiPercent, FiInfo } from 'react-icons/fi';
import { createCombo, updateCombo, getComboById } from '../../api/combo.api';
import { getProducts } from '../../api/product.api';
import { formatCurrency } from '../../utils/currencyFormatter';
import SearchableDropdown from '../../components/SearchableDropdown/SearchableDropdown';
import Seo from '../../components/Seo/Seo';
import styles from '../Admin/ProductForm.module.css';

const ComboForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditing = !!id;

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        products: [],
        discountPercentage: 0,
        isActive: true
    });

    useEffect(() => {
        let active = true;
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const prodData = await getProducts({ limit: 5000 });
                if (!active) return;
                setProducts(prodData.products || []);

                if (isEditing) {
                    const comboData = await getComboById(id);
                    if (!active) return;
                    setFormData({
                        name: comboData.name || '',
                        description: comboData.description || '',
                        discountPercentage: comboData.discountPercentage || 0,
                        isActive: comboData.isActive !== undefined ? comboData.isActive : true,
                        products: (comboData.products || []).map(p => ({
                            product: p.product?._id || p.product,
                            quantity: p.quantity
                        }))
                    });
                }
            } catch (error) {
                console.error('Error fetching combo data:', error);
                toast.error(error.response?.data?.message || 'Error al cargar los datos del combo');
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchInitialData();
        return () => { active = false; };
    }, [id, isEditing]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleProductChange = (index, field, value) => {
        setFormData(prev => {
            const updated = [...prev.products];
            updated[index] = { ...updated[index], [field]: value };
            return { ...prev, products: updated };
        });
    };

    const addProductToCombo = () => {
        setFormData(prev => ({ ...prev, products: [...prev.products, { product: '', quantity: 1 }] }));
    };

    const removeProductFromCombo = (index) => {
        setFormData(prev => ({ ...prev, products: prev.products.filter((_, i) => i !== index) }));
    };

    // Vista previa de precios (el servidor recalcula al guardar)
    const preview = useMemo(() => {
        const productsById = new Map(products.map(p => [p._id, p]));
        let base = 0;
        formData.products.forEach(item => {
            const prod = productsById.get(item.product);
            if (!prod) return;
            const unit = prod.precio > 0 ? prod.precio : (prod.precioMenor || 0);
            const qty = Math.max(0, Number(item.quantity) || 0);
            base += unit * qty;
        });
        const discount = Math.min(100, Math.max(0, Number(formData.discountPercentage) || 0));
        const final = Math.round(base * (1 - discount / 100));
        return { base, discount, final, savings: base - final };
    }, [formData.products, formData.discountPercentage, products]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        const validProducts = formData.products.filter(p => p.product);
        if (!formData.name.trim()) return toast.error('Ingresá un nombre para el combo');
        if (validProducts.length === 0) return toast.error('Agregá al menos un producto al combo');

        setSaving(true);
        try {
            const payload = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                discountPercentage: Math.min(100, Math.max(0, Number(formData.discountPercentage) || 0)),
                isActive: Boolean(formData.isActive),
                products: validProducts.map(p => ({
                    product: p.product,
                    quantity: Math.max(1, Math.round(Number(p.quantity) || 1))
                }))
            };

            if (isEditing) {
                await updateCombo(id, payload);
                toast.success('Combo actualizado');
            } else {
                await createCombo(payload);
                toast.success('Combo creado');
            }
            navigate('/admin/combos');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al guardar el combo');
        } finally {
            setSaving(false);
        }
    };

    const productOptions = products.map(prod => ({
        value: prod._id,
        label: prod.nombre,
        sublabel: `SKU ${prod.sku} · ${formatCurrency(prod.precio > 0 ? prod.precio : prod.precioMenor)} · Stock: ${prod.stock}`
    }));

    return (
        <div className={styles.page}>
            <Seo
                title={`${isEditing ? 'Editar' : 'Crear'} combo | Panel Natural Pet`}
                description="Formulario de combos del panel de administración de Natural Pet S.R.L."
                path={isEditing ? `/admin/editar-combo/${id}` : '/admin/crear-combo'}
                robots="noindex, nofollow"
            />
            <div className={styles.topBar}>
                <div className={`container ${styles.topBarInner}`}>
                    <Link to="/admin/combos" className={styles.backLink}>
                        <FiArrowLeft /> Volver al panel
                    </Link>
                    <div className={styles.topActions}>
                        <span className={styles.topTitle}>{isEditing ? 'Editar combo' : 'Nuevo combo'}</span>
                        <button type="submit" form="combo-form" className="premium-btn" disabled={saving || loading}>
                            <FiSave /> {saving ? 'Guardando...' : 'Guardar combo'}
                        </button>
                    </div>
                </div>
            </div>

            <div className={`container ${styles.container}`}>
                <header className={styles.header}>
                    <span className={styles.eyebrow}>Combos y ofertas</span>
                    <h1 className={styles.title}>{isEditing ? 'Editar combo' : 'Crear nuevo combo'}</h1>
                    <p className={styles.subtitle}>
                        Armá un pack con productos del catálogo y definí el porcentaje de descuento. El precio final se calcula automáticamente.
                    </p>
                </header>

                {loading ? (
                    <div className="loader">Cargando datos del combo...</div>
                ) : (
                    <form id="combo-form" className={styles.form} onSubmit={handleSubmit}>
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiLayers /></span>
                                <div>
                                    <h2>Datos del combo</h2>
                                    <p>Nombre, descripción y beneficio para el cliente.</p>
                                </div>
                            </div>

                            <div className={styles.grid}>
                                <div className={`${styles.formGroup} ${styles.spanTwo}`}>
                                    <label>Nombre del combo *</label>
                                    <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Ej: Combo Royal Canin x2" />
                                </div>

                                <div className={`${styles.formGroup} ${styles.spanTwo}`}>
                                    <label>Descripción</label>
                                    <textarea name="description" value={formData.description} onChange={handleChange} rows="2" placeholder="Contale al cliente por qué le conviene este combo..." />
                                </div>

                                <div className={styles.formGroup}>
                                    <label><FiPercent /> Descuento (%)</label>
                                    <input type="number" name="discountPercentage" min="0" max="100" step="any" value={formData.discountPercentage} onChange={handleChange} />
                                    <small className={styles.helper}>Se aplica sobre la suma de los precios base de los productos.</small>
                                </div>

                                <div className={styles.formGroup} style={{ justifyContent: 'flex-end' }}>
                                    <label className={styles.checkLabel}>
                                        <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />
                                        <span>
                                            <strong>Combo activo</strong>
                                            <small>Si lo desactivás, no se muestra en la tienda.</small>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </section>

                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiPackage /></span>
                                <div>
                                    <h2>Productos incluidos</h2>
                                    <p>Elegí los productos y la cantidad de cada uno.</p>
                                </div>
                                <button type="button" onClick={addProductToCombo} className={styles.addImageBtn}>
                                    <FiPlus /> Agregar producto
                                </button>
                            </div>

                            {formData.products.length === 0 ? (
                                <div className={styles.helper} style={{ padding: '0.8rem', borderRadius: '12px', background: 'var(--surface-2)', border: '1px dashed var(--border-strong)' }}>
                                    Todavía no agregaste productos al combo.
                                </div>
                            ) : (
                                formData.products.map((item, index) => (
                                    <div key={index} className={styles.bulkRow}>
                                        <div className={styles.formGroup} style={{ flex: '1 1 320px' }}>
                                            <label>Producto</label>
                                            <SearchableDropdown
                                                options={productOptions}
                                                value={item.product}
                                                onChange={(val) => handleProductChange(index, 'product', val)}
                                                placeholder="Buscar producto por nombre..."
                                            />
                                        </div>
                                        <div className={styles.formGroup} style={{ flex: '0 0 110px' }}>
                                            <label>Cantidad</label>
                                            <input
                                                type="number"
                                                min="1"
                                                value={item.quantity}
                                                onChange={(e) => handleProductChange(index, 'quantity', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <button type="button" onClick={() => removeProductFromCombo(index)} className={styles.removeImageBtn} title="Quitar producto">
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                ))
                            )}
                        </section>

                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiInfo /></span>
                                <div>
                                    <h2>Resumen de precios</h2>
                                    <p>Vista previa estimada. Al guardar, el servidor recalcula los importes definitivos.</p>
                                </div>
                            </div>
                            <div className={styles.comboSummary}>
                                <div>
                                    <span>Precio base</span>
                                    <strong>{formatCurrency(preview.base)}</strong>
                                </div>
                                <div>
                                    <span>Descuento</span>
                                    <strong className={styles.discountValue}>-{preview.discount}%</strong>
                                </div>
                                <div>
                                    <span>Ahorro del cliente</span>
                                    <strong className={styles.savingsValue}>{formatCurrency(preview.savings)}</strong>
                                </div>
                                <div className={styles.comboSummaryTotal}>
                                    <span>Precio final</span>
                                    <strong>{formatCurrency(preview.final)}</strong>
                                </div>
                            </div>
                        </section>

                        <div className={styles.formFooter}>
                            <Link to="/admin/combos" className="outline-btn">Cancelar</Link>
                            <button type="submit" className="premium-btn" disabled={saving}>
                                <FiSave /> {saving ? 'Guardando...' : isEditing ? 'Actualizar combo' : 'Crear combo'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ComboForm;

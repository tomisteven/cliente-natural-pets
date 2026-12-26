import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    FiPlus, FiTrash2, FiArrowLeft, FiCheck, FiX, FiBox, FiTag, FiSave,
    FiImage, FiLayers, FiPackage, FiPercent
} from 'react-icons/fi';
import { createProduct, updateProduct, getProductBySlug } from '../../api/product.api';
import { getCategories, createCategory } from '../../api/category.api';
import { useCurrency } from '../../context/CurrencyContext';
import Seo from '../../components/Seo/Seo';
import styles from './ProductForm.module.css';

const EMPTY_FORM = {
    _id: '',
    nombre: '',
    sku: '',
    descripcion: '',
    precio: '',
    precioMenor: '',
    precioMayor: '',
    precioLista: '',
    precioCard: '',
    precioXKilo: '',
    kilos: '',
    stock: 0,
    categoria: '',
    esAlimento: true,
    isExclusive: false,
    precioExclusivo: '',
    imagenes: ['']
};

const toNum = (val) => (val === '' || val === null || val === undefined ? 0 : Number(val) || 0);

const ProductForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { wholesaleMinQuantity } = useCurrency();
    const isEditing = !!id;

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [categories, setCategories] = useState([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let active = true;
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const cats = await getCategories();
                if (!active) return;
                setCategories(cats);

                if (isEditing) {
                    const data = await getProductBySlug(id);
                    if (!active) return;
                    setFormData({
                        ...EMPTY_FORM,
                        ...data,
                        precio: data.precio?.toString() || '',
                        precioMenor: data.precioMenor?.toString() || '',
                        precioMayor: data.precioMayor?.toString() || '',
                        precioLista: data.precioLista?.toString() || '',
                        precioCard: data.precioCard?.toString() || '',
                        precioXKilo: data.precioXKilo?.toString() || '',
                        kilos: data.kilos?.toString() || '',
                        stock: data.stock ?? 0,
                        descripcion: data.descripcion || '',
                        esAlimento: data.esAlimento !== undefined ? data.esAlimento : true,
                        isExclusive: data.isExclusive || false,
                        precioExclusivo: data.precioExclusivo?.toString() || '',
                        imagenes: Array.isArray(data.imagenes) && data.imagenes.length > 0 ? data.imagenes : ['']
                    });
                } else {
                    setFormData(prev => ({ ...EMPTY_FORM, categoria: cats.length > 0 ? cats[0].name : 'General' }));
                }
            } catch (error) {
                console.error('Error fetching initial data:', error);
                toast.error(error.response?.data?.message || 'Error al cargar los datos');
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

    const handleImageChange = (index, value) => {
        setFormData(prev => {
            const imagenes = [...prev.imagenes];
            imagenes[index] = value;
            return { ...prev, imagenes };
        });
    };

    const addImageField = () => {
        setFormData(prev => ({ ...prev, imagenes: [...prev.imagenes, ''] }));
    };

    const removeImageField = (index) => {
        setFormData(prev => {
            const imagenes = prev.imagenes.filter((_, i) => i !== index);
            return { ...prev, imagenes: imagenes.length > 0 ? imagenes : [''] };
        });
    };

    const handleCreateCategory = async () => {
        const name = newCategoryName.trim();
        if (!name) return;
        try {
            const newCat = await createCategory({ name });
            setCategories(prev => {
                const list = [...prev, newCat];
                return list.sort((a, b) => a.name.localeCompare(b.name));
            });
            setFormData(prev => ({ ...prev, categoria: newCat.name }));
            setNewCategoryName('');
            setIsAddingCategory(false);
            toast.success('Categoría creada');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al crear la categoría');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        if (!formData.nombre.trim() || !formData.sku.trim() || !formData.categoria) {
            toast.error('Completá nombre, SKU y categoría');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                nombre: formData.nombre.trim(),
                sku: formData.sku.trim(),
                descripcion: formData.descripcion.trim(),
                categoria: formData.categoria,
                precio: toNum(formData.precio),
                precioMenor: toNum(formData.precioMenor),
                precioMayor: toNum(formData.precioMayor),
                precioLista: toNum(formData.precioLista),
                precioCard: toNum(formData.precioCard),
                precioXKilo: formData.esAlimento ? toNum(formData.precioXKilo) : 0,
                kilos: toNum(formData.kilos),
                stock: Math.round(toNum(formData.stock)),
                esAlimento: Boolean(formData.esAlimento),
                isExclusive: Boolean(formData.isExclusive),
                precioExclusivo: formData.isExclusive && formData.precioExclusivo !== '' ? Number(formData.precioExclusivo) : null,
                imagenes: formData.imagenes.map(img => img.trim()).filter(Boolean)
            };

            if (isEditing) {
                await updateProduct(formData._id, payload);
                toast.success('Producto actualizado');
            } else {
                await createProduct(payload);
                toast.success('Producto creado');
            }
            navigate('/admin/productos');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al guardar el producto');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={styles.page}>
            <Seo
                title={`${isEditing ? 'Editar' : 'Crear'} producto | Panel Natural Pet`}
                description="Formulario de productos del panel de administración de Natural Pet S.R.L."
                path={isEditing ? `/admin/editar-producto/${id}` : '/admin/crear-producto'}
                robots="noindex, nofollow"
            />
            <div className={styles.topBar}>
                <div className={`container ${styles.topBarInner}`}>
                    <Link to="/admin/productos" className={styles.backLink}>
                        <FiArrowLeft /> Volver al panel
                    </Link>
                    <div className={styles.topActions}>
                        <span className={styles.topTitle}>{isEditing ? 'Editar producto' : 'Nuevo producto'}</span>
                        <button type="submit" form="product-form" className="premium-btn" disabled={saving || loading}>
                            <FiSave /> {saving ? 'Guardando...' : 'Guardar producto'}
                        </button>
                    </div>
                </div>
            </div>

            <div className={`container ${styles.container}`}>
                <header className={styles.header}>
                    <span className={styles.eyebrow}>Catálogo</span>
                    <h1 className={styles.title}>{isEditing ? 'Editar producto' : 'Crear nuevo producto'}</h1>
                    <p className={styles.subtitle}>
                        Cargá los tres precios de venta —por menor, por mayor y por kilo— para que el sitio calcule todo automáticamente.
                    </p>
                </header>

                {loading ? (
                    <div className="loader">Cargando datos del producto...</div>
                ) : (
                    <form id="product-form" className={styles.form} onSubmit={handleSubmit}>
                        {/* Información básica */}
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiBox /></span>
                                <div>
                                    <h2>Información básica</h2>
                                    <p>Nombre, identificación, categoría y stock.</p>
                                </div>
                            </div>

                            <div className={styles.grid}>
                                <div className={`${styles.formGroup} ${styles.spanTwo}`}>
                                    <label>Nombre del producto *</label>
                                    <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} required placeholder="Ej: Dog Chow Adulto x 20 kg" />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>SKU / Código *</label>
                                    <input type="text" name="sku" value={formData.sku} onChange={handleChange} required placeholder="Ej: 40002" />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Categoría *</label>
                                    {!isAddingCategory ? (
                                        <div className={styles.categoryRow}>
                                            <select name="categoria" value={formData.categoria} onChange={handleChange} required>
                                                {categories.length === 0 && !formData.categoria && <option value="General">General</option>}
                                                {formData.categoria && !categories.some(cat => cat.name === formData.categoria) && (
                                                    <option value={formData.categoria}>{formData.categoria}</option>
                                                )}
                                                {categories.map(cat => (
                                                    <option key={cat._id} value={cat.name}>{cat.name}</option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                className={styles.iconSquareBtn}
                                                onClick={() => setIsAddingCategory(true)}
                                                title="Crear nueva categoría"
                                            >
                                                <FiPlus />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className={styles.categoryRow}>
                                            <input
                                                type="text"
                                                placeholder="Nombre de la nueva categoría"
                                                value={newCategoryName}
                                                onChange={(e) => setNewCategoryName(e.target.value)}
                                                autoFocus
                                            />
                                            <button type="button" className={`${styles.iconSquareBtn} ${styles.iconSave}`} onClick={handleCreateCategory} title="Guardar categoría">
                                                <FiCheck />
                                            </button>
                                            <button type="button" className={styles.iconSquareBtn} onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }} title="Cancelar">
                                                <FiX />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className={`${styles.formGroup} ${styles.spanTwo}`}>
                                    <label>Descripción</label>
                                    <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} rows="3" placeholder="Descripción opcional del producto..." />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Stock (unidades) *</label>
                                    <input type="number" min="0" name="stock" value={formData.stock} onChange={handleChange} required />
                                </div>

                                <div className={styles.formGroup}>
                                    <label><FiPackage /> Peso de la bolsa (kg)</label>
                                    <input type="number" min="0" step="any" name="kilos" value={formData.kilos} onChange={handleChange} placeholder="Ej: 20" />
                                    <small className={styles.helper}>Se usa para la venta suelta y el cálculo del precio por kilo.</small>
                                </div>

                                <div className={`${styles.formGroup} ${styles.spanTwo}`}>
                                    <label className={styles.checkLabel}>
                                        <input type="checkbox" name="esAlimento" checked={formData.esAlimento} onChange={handleChange} />
                                        <span>
                                            <strong>Es alimento</strong>
                                            <small>Habilita la venta suelta por kilo en la tienda.</small>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </section>

                        {/* Precios */}
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiTag /></span>
                                <div>
                                    <h2>Precios de venta</h2>
                                    <p>Cargá cada precio según la forma de venta. Todos se expresan en pesos argentinos (ARS).</p>
                                </div>
                            </div>

                            <div className={styles.infoBanner}>
                                <div><strong>Bolsa cerrada</strong><span>Precio X Menor (o Precio base si está vacío).</span></div>
                                <div><strong>Por mayor</strong><span>Precio X Mayor desde {wholesaleMinQuantity || 10} bolsas del mismo producto.</span></div>
                                <div><strong>Por kilo suelto</strong><span>Precio por kilo manual o Lista ÷ kg.</span></div>
                            </div>

                            <div className={styles.grid}>
                                <div className={styles.formGroup}>
                                    <label>Precio base ($)</label>
                                    <input type="number" min="0" step="any" name="precio" value={formData.precio} onChange={handleChange} />
                                    <small className={styles.helper}>Precio de referencia del producto.</small>
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Precio X Menor — bolsa cerrada ($)</label>
                                    <input type="number" min="0" step="any" name="precioMenor" value={formData.precioMenor} onChange={handleChange} />
                                    <small className={styles.helper}>Es el precio que ve el cliente en la tienda.</small>
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Precio X Mayor ($)</label>
                                    <input type="number" min="0" step="any" name="precioMayor" value={formData.precioMayor} onChange={handleChange} />
                                    <small className={styles.helper}>Se aplica automáticamente desde {wholesaleMinQuantity || 10} bolsas.</small>
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Precio Lista ($)</label>
                                    <input type="number" min="0" step="any" name="precioLista" value={formData.precioLista} onChange={handleChange} />
                                    <small className={styles.helper}>Precio de lista / referencia para calcular el kilo.</small>
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Precio con Tarjeta ($)</label>
                                    <input type="number" min="0" step="any" name="precioCard" value={formData.precioCard} onChange={handleChange} />
                                    <small className={styles.helper}>Opcional, como referencia interna.</small>
                                </div>

                                {formData.esAlimento && (
                                    <div className={styles.formGroup}>
                                        <label><FiPercent /> Precio por kilo suelto ($)</label>
                                        <input type="number" min="0" step="any" name="precioXKilo" value={formData.precioXKilo} onChange={handleChange} placeholder="Ej: 2500" />
                                        <small className={styles.helper}>Si lo dejás vacío, se calcula como Lista ÷ kg.</small>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Exclusividad */}
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiLayers /></span>
                                <div>
                                    <h2>Exclusividad mayorista</h2>
                                    <p>Los productos exclusivos solo son visibles para clientes registrados.</p>
                                </div>
                            </div>

                            <label className={styles.checkLabel}>
                                <input
                                    type="checkbox"
                                    name="isExclusive"
                                    checked={formData.isExclusive}
                                    onChange={(e) => setFormData(prev => ({ ...prev, isExclusive: e.target.checked }))}
                                />
                                <span>
                                    <strong>Marcar como producto exclusivo</strong>
                                    <small>Se muestra en la sección Zona VIP del inicio para usuarios logueados.</small>
                                </span>
                            </label>

                            {formData.isExclusive && (
                                <div className={`${styles.grid} ${styles.topGap}`}>
                                    <div className={styles.formGroup}>
                                        <label>Precio exclusivo mayorista ($)</label>
                                        <input type="number" min="0" step="any" name="precioExclusivo" value={formData.precioExclusivo} onChange={handleChange} placeholder="Precio especial para mayoristas" />
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Imágenes */}
                        <section className={styles.section}>
                            <div className={styles.sectionHead}>
                                <span className={styles.sectionIcon}><FiImage /></span>
                                <div>
                                    <h2>Imágenes</h2>
                                    <p>Opcional: si no cargás imágenes, se muestra una portada ilustrada según la categoría.</p>
                                </div>
                                <button type="button" onClick={addImageField} className={styles.addImageBtn}>
                                    <FiPlus /> Agregar imagen
                                </button>
                            </div>

                            <div className={styles.imagesList}>
                                {formData.imagenes.map((img, index) => (
                                    <div key={index} className={styles.imageRow}>
                                        <input
                                            type="url"
                                            value={img}
                                            onChange={(e) => handleImageChange(index, e.target.value)}
                                            placeholder="https://ejemplo.com/imagen.jpg"
                                        />
                                        <button type="button" onClick={() => removeImageField(index)} className={styles.removeImageBtn} title="Quitar imagen">
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <div className={styles.formFooter}>
                            <Link to="/admin/productos" className="outline-btn">Cancelar</Link>
                            <button type="submit" className="premium-btn" disabled={saving}>
                                <FiSave /> {saving ? 'Guardando...' : isEditing ? 'Actualizar producto' : 'Crear producto'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ProductForm;

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../../api/product.api';
import { getCategories } from '../../api/category.api';
import { useCurrency } from '../../context/CurrencyContext';
import Seo from '../../components/Seo/Seo';
import { buildBreadcrumbs, buildItemListSchema, absoluteUrl } from '../../utils/seo';
import ProductCard from '../../components/ProductCard/ProductCard';
import styles from './Products.module.css';
import { FiSearch, FiGrid, FiList, FiChevronDown, FiX, FiPackage } from 'react-icons/fi';

const LIMIT = 20;

const Products = () => {
    const [searchParams] = useSearchParams();
    const querySearch = searchParams.get('search') || '';
    const queryCategoria = searchParams.get('categoria') || '';

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [search, setSearch] = useState(querySearch);
    const [categoria, setCategoria] = useState(queryCategoria);
    const [viewMode, setViewMode] = useState('grid');
    const [categories, setCategories] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const requestSeq = useRef(0);
    const { gridColumnsDesktop, gridColumnsMobile } = useCurrency();
    const gridStyle = { '--cols-desktop': gridColumnsDesktop, '--cols-mobile': gridColumnsMobile };

    // Permite enlaces directos del tipo /productos?search=royal o /productos?categoria=ACCESORIOS
    useEffect(() => {
        setSearch(prev => (prev === querySearch ? prev : querySearch));
        setCategoria(prev => (prev === queryCategoria ? prev : queryCategoria));
    }, [querySearch, queryCategoria]);

    const fetchProducts = useCallback(async (targetPage = 1, append = false) => {
        const seq = ++requestSeq.current;
        if (append) setLoadingMore(true);
        else setLoading(true);

        try {
            const data = await getProducts({ search: search.trim(), categoria, page: targetPage, limit: LIMIT });
            if (seq !== requestSeq.current) return; // respuesta vieja: ignorar
            const incoming = data.products || [];
            setProducts(prev => (append ? [...prev, ...incoming] : incoming));
            setPage(data.currentPage || targetPage);
            setTotalPages(data.totalPages || 1);
            setTotalResults(data.totalResults || 0);
        } catch (error) {
            console.error('Error fetching products:', error);
            if (seq === requestSeq.current && !append) {
                setProducts([]);
                setTotalResults(0);
            }
        } finally {
            if (seq === requestSeq.current) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }, [search, categoria]);

    useEffect(() => {
        let active = true;
        const fetchCats = async () => {
            try {
                const cats = await getCategories();
                if (active) setCategories(cats.map(c => c.name));
            } catch (error) {
                console.error('Error fetching categories:', error);
            }
        };
        fetchCats();
        return () => { active = false; };
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => fetchProducts(1, false), 400);
        return () => clearTimeout(timer);
    }, [fetchProducts]);

    const handleLoadMore = () => {
        if (loadingMore || page >= totalPages) return;
        fetchProducts(page + 1, true);
    };

    const catalogJsonLd = [
        buildBreadcrumbs([
            { name: 'Inicio', path: '/' },
            { name: 'Catálogo', path: '/productos' }
        ]),
        ...(products.length > 0 ? [
            buildItemListSchema(
                products.slice(0, 20).map(product => ({
                    name: product.nombre,
                    url: absoluteUrl(`/producto/${product.slug}`)
                })),
                'Catálogo mayorista Natural Pet'
            )
        ] : [])
    ];

    return (
        <div className={styles.page}>
            <Seo
                title="Catálogo Mayorista de Alimentos y Accesorios para Mascotas | Natural Pet S.R.L."
                description="Explorá más de 2.000 productos para tu pet shop o veterinaria: alimento para perros y gatos, accesorios y más. Precios por menor, por mayor y sueltos por kilo. Envíos sin cargo en zona sur."
                keywords="catálogo mayorista mascotas, alimento para perros por mayor, alimento para gatos por mayor, accesorios para mascotas, alimento suelto por kilo, pet shop"
                path="/productos"
                jsonLd={catalogJsonLd}
            />
            <div className="container">
                <header className={styles.header}>
                    <span className={styles.eyebrow}>Catálogo mayorista</span>
                    <h1 className={styles.title}>Nuestros productos</h1>
                    <p className={styles.subtitle}>
                        Elegí entre bolsa cerrada, precio por mayor o venta suelta por kilo. Calidad y stock permanente para tu negocio.
                    </p>
                </header>
            </div>

            <section className={styles.controlsSection}>
                <div className="container">
                    <div className={styles.controlsContainer}>
                        <div className={styles.searchWrapper}>
                            <div className={styles.searchBar}>
                                <FiSearch className={styles.searchIcon} />
                                <input
                                    type="text"
                                    placeholder="Buscar por nombre o SKU..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className={styles.searchInput}
                                    aria-label="Buscar productos"
                                />
                                {search && (
                                    <button type="button" className={styles.clearSearch} onClick={() => setSearch('')} aria-label="Limpiar búsqueda">
                                        <FiX />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className={styles.viewToggle} role="group" aria-label="Vista">
                            <button
                                type="button"
                                className={`${styles.toggleBtn} ${viewMode === 'grid' ? styles.active : ''}`}
                                onClick={() => setViewMode('grid')}
                                title="Vista cuadrícula"
                                aria-label="Vista cuadrícula"
                            >
                                <FiGrid />
                            </button>
                            <button
                                type="button"
                                className={`${styles.toggleBtn} ${viewMode === 'list' ? styles.active : ''}`}
                                onClick={() => setViewMode('list')}
                                title="Vista lista"
                                aria-label="Vista lista"
                            >
                                <FiList />
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <div className="container">
                <div className={styles.categoriesSection}>
                    <div className={styles.horizontalCategories}>
                        <button
                            type="button"
                            className={`${styles.catBtn} ${categoria === '' ? styles.catActive : ''}`}
                            onClick={() => setCategoria('')}
                        >
                            Todos
                        </button>
                        {categories.map(cat => (
                            <button
                                type="button"
                                key={cat}
                                className={`${styles.catBtn} ${categoria === cat ? styles.catActive : ''}`}
                                onClick={() => setCategoria(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <main className={styles.mainContent}>
                    {loading ? (
                        <div className="loader">Cargando productos...</div>
                    ) : (
                        <>
                            {totalResults > 0 && (
                                <div className={styles.resultsRow}>
                                    <p className={styles.resultsCount}>
                                        Mostrando <strong>{products.length}</strong> de <strong>{totalResults}</strong> productos
                                    </p>
                                    {categoria && (
                                        <span className={styles.activeFilter}>{categoria}</span>
                                    )}
                                </div>
                            )}

                            {products.length > 0 ? (
                                <div className={viewMode === 'grid' ? styles.grid : styles.list} style={viewMode === 'grid' ? gridStyle : undefined}>
                                    {products.map(product => (
                                        <ProductCard
                                            key={product._id}
                                            product={product}
                                            viewMode={viewMode}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className={styles.noResults}>
                                    <FiPackage />
                                    <h3>No encontramos productos</h3>
                                    <p>Probá con otra búsqueda o categoría distinta.</p>
                                </div>
                            )}

                            {page < totalPages && (
                                <div className={styles.loadMoreContainer}>
                                    <button
                                        type="button"
                                        className={styles.loadMoreBtn}
                                        onClick={handleLoadMore}
                                        disabled={loadingMore}
                                    >
                                        <FiChevronDown />
                                        {loadingMore ? 'Cargando...' : 'Cargar más productos'}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
};

export default Products;

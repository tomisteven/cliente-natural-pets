import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getProducts, getExclusiveProducts } from '../../api/product.api';
import { getCategories } from '../../api/category.api';
import { getCombos } from '../../api/combo.api';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import Seo from '../../components/Seo/Seo';
import ProductCard from '../../components/ProductCard/ProductCard';
import ProductThumb from '../../components/ProductThumb/ProductThumb';
import HeroCarousel from '../../components/HeroCarousel/HeroCarousel';
import catalogStyles from '../Products/Products.module.css';
import homeStyles from './Home.module.css';
import essenceBg from '../../assets/essence_dog.png';
import { CONTACT, buildWhatsAppUrl } from '../../utils/contact';
import {
    FiSearch, FiGrid, FiList, FiChevronDown, FiAward, FiTruck, FiShield,
    FiArrowRight, FiLock, FiPackage, FiMapPin, FiMessageCircle, FiX
} from 'react-icons/fi';

const LIMIT = 20;

const TRUST_ITEMS = [
    { icon: <FiTruck />, title: 'Envíos sin cargo', text: 'Zona sur: Adrogué, Glew, Burzaco y más' },
    { icon: <FiAward />, title: '+30 marcas líderes', text: 'Stock permanente en alimentos y accesorios' },
    { icon: <FiShield />, title: 'Compra a tu medida', text: 'Por bolsa cerrada, por mayor o por kilo' },
    { icon: <FiMessageCircle />, title: 'Atención personalizada', text: 'Asesoramiento para tu pet shop o veterinaria' }
];

const Home = () => {
    const { isAuthenticated } = useAuth();
    const { gridColumnsDesktop, gridColumnsMobile } = useCurrency();
    const gridStyle = { '--cols-desktop': gridColumnsDesktop, '--cols-mobile': gridColumnsMobile };
    const [products, setProducts] = useState([]);
    const [exclusiveProducts, setExclusiveProducts] = useState([]);
    const [combos, setCombos] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [search, setSearch] = useState('');
    const [categoria, setCategoria] = useState('');
    const [viewMode, setViewMode] = useState('grid');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const requestSeq = useRef(0);

    const fetchInitialProducts = useCallback(async () => {
        const seq = ++requestSeq.current;
        setLoading(true);
        try {
            const data = await getProducts({ search: search.trim(), categoria, limit: LIMIT, page: 1 });
            if (seq !== requestSeq.current) return;
            setProducts(data.products || []);
            setPage(data.currentPage || 1);
            setTotalPages(data.totalPages || 1);
            setTotalResults(data.totalResults || 0);
        } catch (error) {
            console.error('Error fetching products:', error);
            if (seq === requestSeq.current) {
                setProducts([]);
                setTotalResults(0);
            }
        } finally {
            if (seq === requestSeq.current) setLoading(false);
        }
    }, [search, categoria]);

    const loadMoreProducts = async () => {
        if (loadingMore || page >= totalPages) return;
        setLoadingMore(true);
        const seq = requestSeq.current;
        try {
            const data = await getProducts({ search: search.trim(), categoria, limit: LIMIT, page: page + 1 });
            if (seq !== requestSeq.current) return;
            setProducts(prev => [...prev, ...(data.products || [])]);
            setPage(data.currentPage || page + 1);
            setTotalPages(data.totalPages || totalPages);
        } catch (error) {
            console.error('Error loading more products:', error);
        } finally {
            setLoadingMore(false);
        }
    };

    // Categorías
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

    // Combos
    useEffect(() => {
        let active = true;
        const fetchCombos = async () => {
            try {
                const data = await getCombos();
                if (active) setCombos(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error('Error fetching combos:', error);
            }
        };
        fetchCombos();
        return () => { active = false; };
    }, []);

    // Productos exclusivos (solo clientes registrados)
    useEffect(() => {
        if (!isAuthenticated) {
            setExclusiveProducts([]);
            return undefined;
        }
        let active = true;
        const fetchExclusive = async () => {
            try {
                const data = await getExclusiveProducts();
                if (active) setExclusiveProducts(data.products || []);
            } catch (error) {
                console.error('Error fetching exclusive products:', error);
            }
        };
        fetchExclusive();
        return () => { active = false; };
    }, [isAuthenticated]);

    // Búsqueda / categoría con debounce
    useEffect(() => {
        const timer = setTimeout(() => fetchInitialProducts(), 400);
        return () => clearTimeout(timer);
    }, [fetchInitialProducts]);

    const getMaxDiscount = () => {
        if (combos.length === 0) return 0;
        return Math.max(...combos.map(c => Number(c.discountPercentage) || 0));
    };
    const maxDiscount = getMaxDiscount();

    const comboPreviewProducts = [];
    const seenProductIds = new Set();
    combos.forEach(combo => {
        (combo.products || []).forEach(item => {
            const prod = item.product;
            if (prod && prod._id && !seenProductIds.has(prod._id) && comboPreviewProducts.length < 3) {
                seenProductIds.add(prod._id);
                comboPreviewProducts.push(prod);
            }
        });
    });

    return (
        <div className={homeStyles.home}>
            <Seo
                title="Natural Pet S.R.L. | Distribuidora Mayorista de Alimentos para Mascotas en Zona Sur"
                description="Comprá alimento y accesorios para mascotas al mejor precio mayorista en Glew, Burzaco, Longchamps, Adrogué, Guernica, A. Korn, San Vicente y Domselaar. Bolsa cerrada, por mayor o suelto por kilo. Envíos sin cargo."
                keywords="distribuidora mayorista mascotas, alimento para perros, alimento para gatos, accesorios para mascotas, pet shop zona sur, alimento por mayor, alimento por kilo, Glew, Burzaco, Longchamps, Adrogué, Natural Pet"
                path="/"
                image="/og-image.jpg"
            />
            <HeroCarousel />

            {/* Franja de confianza */}
            <div className={homeStyles.trustStrip}>
                <div className="container">
                    <div className={homeStyles.trustGrid}>
                        {TRUST_ITEMS.map(item => (
                            <div className={homeStyles.trustItem} key={item.title}>
                                <span className={homeStyles.trustIcon}>{item.icon}</span>
                                <div>
                                    <h3>{item.title}</h3>
                                    <p>{item.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Catálogo */}
            <section id="catalogo" className={homeStyles.catalogSection}>
                <div className="container">
                    <div className={catalogStyles.header}>
                        <span className={catalogStyles.eyebrow}>Catálogo completo</span>
                        <h2 className={catalogStyles.title}>Elegí cómo comprar</h2>
                        <p className={catalogStyles.subtitle}>
                            Por bolsa cerrada, por mayor o suelto por kilo: vos decidís la forma de compra que mejor se adapta a tu negocio.
                        </p>
                    </div>

                    <div className={catalogStyles.controlsSection}>
                        <div className={catalogStyles.controlsContainer}>
                            <div className={catalogStyles.searchWrapper}>
                                <div className={catalogStyles.searchBar}>
                                    <FiSearch className={catalogStyles.searchIcon} />
                                    <input
                                        type="text"
                                        placeholder="¿Qué marca o producto estás buscando?"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className={catalogStyles.searchInput}
                                        aria-label="Buscar productos"
                                    />
                                    {search && (
                                        <button type="button" className={catalogStyles.clearSearch} onClick={() => setSearch('')} aria-label="Limpiar búsqueda">
                                            <FiX />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className={catalogStyles.viewToggle} role="group" aria-label="Vista">
                                <button
                                    type="button"
                                    className={`${catalogStyles.toggleBtn} ${viewMode === 'grid' ? catalogStyles.active : ''}`}
                                    onClick={() => setViewMode('grid')}
                                    title="Vista cuadrícula"
                                    aria-label="Vista cuadrícula"
                                >
                                    <FiGrid />
                                </button>
                                <button
                                    type="button"
                                    className={`${catalogStyles.toggleBtn} ${viewMode === 'list' ? catalogStyles.active : ''}`}
                                    onClick={() => setViewMode('list')}
                                    title="Vista lista"
                                    aria-label="Vista lista"
                                >
                                    <FiList />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className={catalogStyles.categoriesSection}>
                        <div className={catalogStyles.horizontalCategories}>
                            <button
                                type="button"
                                className={`${catalogStyles.catBtn} ${categoria === '' ? catalogStyles.catActive : ''}`}
                                onClick={() => setCategoria('')}
                            >
                                Todo el catálogo
                            </button>
                            {categories.map(cat => (
                                <button
                                    type="button"
                                    key={cat}
                                    className={`${catalogStyles.catBtn} ${categoria === cat ? catalogStyles.catActive : ''}`}
                                    onClick={() => setCategoria(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    <main className={catalogStyles.mainContent}>
                        {loading ? (
                            <div className="loader">Actualizando catálogo...</div>
                        ) : products.length > 0 ? (
                            <>
                                <div className={catalogStyles.resultsRow}>
                                    <p className={catalogStyles.resultsCount}>
                                        Mostrando <strong>{products.length}</strong> de <strong>{totalResults}</strong> productos
                                    </p>
                                    {categoria && <span className={catalogStyles.activeFilter}>{categoria}</span>}
                                </div>

                                <div className={viewMode === 'grid' ? catalogStyles.grid : catalogStyles.list} style={viewMode === 'grid' ? gridStyle : undefined}>
                                    {products.map(product => (
                                        <ProductCard key={product._id} product={product} viewMode={viewMode} />
                                    ))}
                                </div>

                                {page < totalPages && (
                                    <div className={catalogStyles.loadMoreContainer}>
                                        <button
                                            type="button"
                                            className={catalogStyles.loadMoreBtn}
                                            onClick={loadMoreProducts}
                                            disabled={loadingMore}
                                        >
                                            <FiChevronDown />
                                            {loadingMore ? 'Cargando...' : 'Ver más productos'}
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className={catalogStyles.noResults}>
                                <FiPackage />
                                <h3>No encontramos productos</h3>
                                <p>Probá con otra búsqueda o seleccioná otra categoría.</p>
                            </div>
                        )}
                    </main>
                </div>
            </section>

            {/* Zona VIP: productos exclusivos para registrados */}
            {isAuthenticated && exclusiveProducts.length > 0 && (
                <motion.section
                    className={homeStyles.vipSection}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="container">
                        <span className={homeStyles.vipBadge}><FiLock /> Zona VIP · Clientes registrados</span>
                        <h2 className={homeStyles.vipTitle}>Ofertas de liquidación</h2>
                        <p className={homeStyles.vipSubtitle}>
                            Precios de costo por bulto cerrado y pallets. Beneficio exclusivo para clientes con cuenta registrada.
                        </p>
                        <div className={catalogStyles.grid} style={{ ...gridStyle, marginTop: '1.75rem' }}>
                            {exclusiveProducts.slice(0, 4).map(product => (
                                <ProductCard key={product._id} product={product} viewMode="grid" />
                            ))}
                        </div>
                    </div>
                </motion.section>
            )}

            {/* Banner de combos */}
            {combos.length > 0 && (
                <section className={homeStyles.comboBannerWrap}>
                    <div className="container">
                        <motion.div
                            className={homeStyles.comboBanner}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5 }}
                        >
                            <div>
                                <span className={homeStyles.comboTag}><FiPackage /> Promociones del mes</span>
                                <h2 className={homeStyles.comboTitle}>
                                    Combos con hasta <span>-{maxDiscount}%</span> de descuento
                                </h2>
                                <p className={homeStyles.comboText}>
                                    Armamos packs prediseñados con las marcas más vendidas para que stockees tu local al mejor precio. Vas a ver el ahorro antes de comprar.
                                </p>
                                <Link to="/combos" className={homeStyles.comboCta}>
                                    Ver todos los combos <FiArrowRight />
                                </Link>
                            </div>
                            <div className={homeStyles.comboPreview}>
                                {comboPreviewProducts.map(prod => (
                                    <div key={prod._id} className={homeStyles.comboTile}>
                                        <ProductThumb product={prod} />
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </section>
            )}

            {/* Nuestra esencia */}
            <section className={homeStyles.essenceSection}>
                <div className="container">
                    <div className={homeStyles.essenceGrid}>
                        <div>
                            <span className={catalogStyles.eyebrow}>Nuestro compromiso</span>
                            <h2 className={homeStyles.essenceTitle}>Bienestar para cada mascota</h2>
                            <p className={homeStyles.essenceText}>
                                Somos especialistas en nutrición animal y abastecemos a la zona sur con productos de la más alta calidad, logística eficiente y precios que potencian tu negocio.
                            </p>

                            <div className={homeStyles.features}>
                                <div className={homeStyles.featureItem}>
                                    <span className={homeStyles.featureIcon}><FiAward /></span>
                                    <div>
                                        <h3>Gran variedad de marcas y stock</h3>
                                        <p>Más de 30 marcas en stock permanente de alimento y accesorios.</p>
                                    </div>
                                </div>
                                <div className={homeStyles.featureItem}>
                                    <span className={homeStyles.featureIcon}><FiTruck /></span>
                                    <div>
                                        <h3>Envíos sin cargo</h3>
                                        <p>Reparto propio en Adrogué, Burzaco, Longchamps, Glew, Guernica, A. Korn, San Vicente y Domselaar.</p>
                                    </div>
                                </div>
                                <div className={homeStyles.featureItem}>
                                    <span className={homeStyles.featureIcon}><FiShield /></span>
                                    <div>
                                        <h3>Asesoramiento real</h3>
                                        <p>Te ayudamos a elegir el mejor mix de productos para tu punto de venta.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className={homeStyles.essenceImage} style={{ backgroundImage: `url(${essenceBg})` }}>
                            <div className={homeStyles.essenceStat}>
                                <strong>+15 años</strong>
                                <span>abasteciendo pet shops y veterinarias de la zona sur</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Locales */}
            <section className={homeStyles.localesSection}>
                <div className="container">
                    <div className={homeStyles.localesGrid}>
                        <div>
                            <span className={catalogStyles.eyebrow}>Sucursales</span>
                            <h2 className={homeStyles.localesTitle}>Estamos cerca de tu negocio</h2>
                            <p className={homeStyles.localesText}>Visitanos en cualquiera de nuestros locales o hacé tu pedido online y lo coordinamos por WhatsApp.</p>
                            <div className={homeStyles.branchesGrid}>
                                {CONTACT.branches.map(branch => (
                                    <div key={branch} className={homeStyles.branchItem}>
                                        <FiMapPin /> <span>{branch}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className={homeStyles.localesCta}>
                            <FiMessageCircle className={homeStyles.ctaIcon} />
                            <h3>¿Hacemos tu pedido?</h3>
                            <p>Escribinos y te armamos una cotización a medida para tu comercio.</p>
                            <a
                                href={buildWhatsAppUrl(CONTACT.whatsapp, 'Hola Natural Pet, quiero hacer un pedido mayorista.')}
                                target="_blank"
                                rel="noreferrer"
                                className={homeStyles.ctaBtn}
                            >
                                <FiMessageCircle /> {CONTACT.phones[1]}
                            </a>
                            <a href={`mailto:${CONTACT.email}`} className={homeStyles.ctaEmail}>{CONTACT.email}</a>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;

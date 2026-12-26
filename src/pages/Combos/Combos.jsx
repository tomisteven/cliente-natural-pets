import React, { useState, useEffect } from 'react';
import { FiPackage, FiGift } from 'react-icons/fi';
import { getCombos } from '../../api/combo.api';
import ComboCard from '../../components/ComboCard/ComboCard';
import catalogStyles from '../Products/Products.module.css';

const Combos = () => {
    const [combos, setCombos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        const fetchCombos = async () => {
            try {
                const data = await getCombos();
                if (active) setCombos(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error('Error fetching combos:', error);
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchCombos();
        return () => { active = false; };
    }, []);

    return (
        <div className={catalogStyles.page}>
            <div className="container">
                <header className={catalogStyles.header}>
                    <span className={catalogStyles.eyebrow}>Ahorrá comprando en combo</span>
                    <h1 className={catalogStyles.title}>Combos y ofertas</h1>
                    <p className={catalogStyles.subtitle}>
                        Packs armados con los productos más vendidos, con descuento sobre el precio de lista ideal para stockear tu negocio.
                    </p>
                </header>

                {loading ? (
                    <div className="loader">Preparando combos...</div>
                ) : combos.length > 0 ? (
                    <div className={catalogStyles.combosGrid}>
                        {combos.map(combo => (
                            <ComboCard key={combo._id} combo={combo} />
                        ))}
                    </div>
                ) : (
                    <div className={catalogStyles.noResults}>
                        <FiPackage />
                        <h3>No hay combos disponibles por ahora</h3>
                        <p>Estamos preparando nuevas promociones. Mientras tanto, mirá todo el catálogo.</p>
                    </div>
                )}

                {!loading && combos.length > 0 && (
                    <div style={{
                        marginTop: '2.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '1rem 1.25rem',
                        borderRadius: '16px',
                        border: '1px dashed var(--border-strong)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.88rem'
                    }}>
                        <FiGift style={{ color: 'var(--secondary-color)', fontSize: '1.2rem', flexShrink: 0 }} />
                        <span>¿Necesitás un combo especial para tu comercio? Escribinos por WhatsApp y lo armamos a medida.</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Combos;

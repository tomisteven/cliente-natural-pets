import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
    FiSave, FiTag, FiTrendingUp, FiPercent, FiInfo, FiPackage, FiLayout, FiMonitor, FiSmartphone
} from 'react-icons/fi';
import { useCurrency } from '../../../context/CurrencyContext';
import settingsApi from '../../../api/settings.api';
import styles from '../AdminDashboard.module.css';

const DESKTOP_OPTIONS = [3, 4, 5, 6];
const MOBILE_OPTIONS = [1, 2];

const SettingsTab = () => {
    const {
        suggestedPricePercentage, wholesaleMinQuantity,
        gridColumnsDesktop, gridColumnsMobile, refreshSettings
    } = useCurrency();
    const [settingsLoading, setSettingsLoading] = useState(false);
    const [percentage, setPercentage] = useState(suggestedPricePercentage ?? 10);
    const [minWholesale, setMinWholesale] = useState(wholesaleMinQuantity ?? 10);
    const [desktopCols, setDesktopCols] = useState(gridColumnsDesktop ?? 5);
    const [mobileCols, setMobileCols] = useState(gridColumnsMobile ?? 2);

    useEffect(() => {
        setPercentage(suggestedPricePercentage ?? 10);
        setMinWholesale(wholesaleMinQuantity ?? 10);
        setDesktopCols(gridColumnsDesktop ?? 5);
        setMobileCols(gridColumnsMobile ?? 2);
    }, [suggestedPricePercentage, wholesaleMinQuantity, gridColumnsDesktop, gridColumnsMobile]);

    const handleUpdateSettings = async (e) => {
        e.preventDefault();
        const pct = Number(percentage);
        const minQty = Math.round(Number(minWholesale));
        if (Number.isNaN(pct) || pct < 0) return toast.error('El porcentaje debe ser un número mayor o igual a 0');
        if (Number.isNaN(minQty) || minQty < 1) return toast.error('El mínimo mayorista debe ser al menos 1 bolsa');

        setSettingsLoading(true);
        try {
            await settingsApi.update({
                suggestedPricePercentage: pct,
                wholesaleMinQuantity: minQty,
                gridColumnsDesktop: Number(desktopCols),
                gridColumnsMobile: Number(mobileCols)
            });
            await refreshSettings();
            toast.success('Configuración actualizada');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error al actualizar la configuración');
        } finally {
            setSettingsLoading(false);
        }
    };

    return (
        <div className={styles.tabContent}>
            <form onSubmit={handleUpdateSettings} className={styles.settingsStack}>
                <div className={styles.settingsGrid}>
                    {/* Reglas de precios */}
                    <div className={styles.settingsCard}>
                        <div className={styles.settingsCardHead}>
                            <span className={`${styles.statIcon} ${styles.statIconBlue}`}><FiTag /></span>
                            <div>
                                <h3>Reglas de precios</h3>
                                <p>Definí cómo se calculan los precios mayoristas y sugeridos en todo el catálogo.</p>
                            </div>
                        </div>

                        <div className={styles.formGroup}>
                            <label><FiTrendingUp /> Mínimo de bolsas para precio mayorista</label>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                value={minWholesale}
                                onChange={(e) => setMinWholesale(e.target.value)}
                                required
                            />
                            <small className={styles.helperText}>
                                Desde esta cantidad de bolsas cerradas, la tarjeta y el carrito aplican automáticamente el campo «Precio X Mayor» de cada producto (si está cargado).
                            </small>
                        </div>

                        <div className={styles.formGroup}>
                            <label><FiPercent /> Porcentaje de precio sugerido (%)</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={percentage}
                                onChange={(e) => setPercentage(e.target.value)}
                                required
                            />
                            <small className={styles.helperText}>
                                Se usa como referencia de ganancia sugerida: precio base × (1 + porcentaje / 100).
                            </small>
                        </div>
                    </div>

                    {/* Cómo se vende */}
                    <div className={styles.settingsInfo}>
                        <div className={styles.settingsCardHead}>
                            <span className={`${styles.statIcon} ${styles.statIconAmber}`}><FiInfo /></span>
                            <div>
                                <h3>Cómo se vende cada producto</h3>
                                <p>Referencia rápida de las formas de venta del sistema.</p>
                            </div>
                        </div>
                        <ul className={styles.rulesList}>
                            <li>
                                <FiPackage />
                                <div>
                                    <strong>Bolsa cerrada (por menor)</strong>
                                    <span>Se cobra el «Precio X Menor». Si el producto no lo tiene, se usa el precio base.</span>
                                </div>
                            </li>
                            <li>
                                <FiTrendingUp />
                                <div>
                                    <strong>Por mayor</strong>
                                    <span>Al llevar {wholesaleMinQuantity || 10} o más bolsas del mismo producto se aplica el «Precio X Mayor».</span>
                                </div>
                            </li>
                            <li>
                                <FiTag />
                                <div>
                                    <strong>Suelto por kilo</strong>
                                    <span>Disponible en productos marcados como alimento con precio por kilo cargado (o Lista ÷ kg).</span>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Vista del catálogo */}
                <div className={styles.settingsCard}>
                    <div className={styles.settingsCardHead}>
                        <span className={`${styles.statIcon} ${styles.statIconGreen}`}><FiLayout /></span>
                        <div>
                            <h3>Vista del catálogo — productos por fila</h3>
                            <p>Elegí cuántas tarjetas de producto se muestran por fila en la home y en el catálogo.</p>
                        </div>
                    </div>

                    <div className={styles.gridColumnsRow}>
                        <div className={styles.formGroup}>
                            <label><FiMonitor /> En computadora</label>
                            <div className={styles.columnPicker} role="group" aria-label="Productos por fila en computadora">
                                {DESKTOP_OPTIONS.map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        className={`${styles.columnOption} ${Number(desktopCols) === n ? styles.columnOptionActive : ''}`}
                                        onClick={() => setDesktopCols(n)}
                                        aria-pressed={Number(desktopCols) === n}
                                    >
                                        {n} por fila
                                    </button>
                                ))}
                            </div>
                            <small className={styles.helperText}>
                                Se aplica en pantallas de escritorio (desde 1200 px). En tablets se muestra en 3 columnas.
                            </small>
                        </div>

                        <div className={styles.formGroup}>
                            <label><FiSmartphone /> En celular</label>
                            <div className={styles.columnPicker} role="group" aria-label="Productos por fila en celular">
                                {MOBILE_OPTIONS.map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        className={`${styles.columnOption} ${Number(mobileCols) === n ? styles.columnOptionActive : ''}`}
                                        onClick={() => setMobileCols(n)}
                                        aria-pressed={Number(mobileCols) === n}
                                    >
                                        {n === 1 ? '1 por fila' : '2 por fila'}
                                    </button>
                                ))}
                            </div>
                            <small className={styles.helperText}>
                                Se aplica en celulares y pantallas menores a 900 px. Las tarjetas se adaptan automáticamente al ancho disponible.
                            </small>
                        </div>
                    </div>

                    <div className={styles.settingsActions}>
                        <button type="submit" className="premium-btn" disabled={settingsLoading}>
                            <FiSave /> {settingsLoading ? 'Guardando...' : 'Guardar configuración'}
                        </button>
                        <span className={styles.settingsSavedHint}>Se aplica al instante en toda la tienda.</span>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default SettingsTab;

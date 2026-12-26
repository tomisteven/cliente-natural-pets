import React, { createContext, useContext, useState, useEffect } from 'react';
import settingsApi from '../api/settings.api';
import { DEFAULT_WHOLESALE_MIN_QUANTITY } from '../utils/pricing';

const CurrencyContext = createContext();

const DEFAULT_GRID_DESKTOP = 5;
const DEFAULT_GRID_MOBILE = 2;

export const CurrencyProvider = ({ children }) => {
    const [exchangeRate, setExchangeRate] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [suggestedPricePercentage, setSuggestedPricePercentage] = useState(10);
    const [wholesaleMinQuantity, setWholesaleMinQuantity] = useState(DEFAULT_WHOLESALE_MIN_QUANTITY);
    const [gridColumnsDesktop, setGridColumnsDesktop] = useState(DEFAULT_GRID_DESKTOP);
    const [gridColumnsMobile, setGridColumnsMobile] = useState(DEFAULT_GRID_MOBILE);

    const fetchExchangeRate = async () => {
        // Los precios se cargan directamente en ARS: relación 1:1
        setExchangeRate(1);
        setLoading(false);
    };

    const fetchSettings = async () => {
        try {
            const result = await settingsApi.get();
            if (result.success && result.data) {
                const data = result.data;
                setSuggestedPricePercentage(Number(data.suggestedPricePercentage) || 10);
                setWholesaleMinQuantity(Number(data.wholesaleMinQuantity) || DEFAULT_WHOLESALE_MIN_QUANTITY);

                const desktop = Number(data.gridColumnsDesktop);
                setGridColumnsDesktop([3, 4, 5, 6].includes(desktop) ? desktop : DEFAULT_GRID_DESKTOP);

                const mobile = Number(data.gridColumnsMobile);
                setGridColumnsMobile([1, 2].includes(mobile) ? mobile : DEFAULT_GRID_MOBILE);
            }
        } catch (err) {
            console.error('Error fetching settings:', err);
        }
    };

    useEffect(() => {
        fetchExchangeRate();
        fetchSettings();
    }, []);

    const formatInUSD = (arsAmount) => {
        return (arsAmount).toLocaleString('es-AR', {
            style: 'currency',
            currency: 'ARS',
            minimumFractionDigits: 0
        });
    };

    const convertToARS = (amount) => amount; // Ya están en ARS

    const calculateSuggestedPrice = (basePrice) => {
        return basePrice * (1 + suggestedPricePercentage / 100);
    };

    const value = {
        exchangeRate,
        loading,
        error,
        suggestedPricePercentage,
        wholesaleMinQuantity,
        gridColumnsDesktop,
        gridColumnsMobile,
        setSuggestedPricePercentage,
        setWholesaleMinQuantity,
        formatInUSD,
        convertToARS,
        calculateSuggestedPrice,
        refreshRate: fetchExchangeRate,
        refreshSettings: fetchSettings
    };

    return (
        <CurrencyContext.Provider value={value}>
            {children}
        </CurrencyContext.Provider>
    );
};

export const useCurrency = () => {
    const context = useContext(CurrencyContext);
    if (!context) {
        throw new Error('useCurrency must be used within a CurrencyProvider');
    }
    return context;
};

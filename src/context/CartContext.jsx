import React, { createContext, useState, useEffect, useContext, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useCurrency } from './CurrencyContext';
import {
    getLineUnitPrice,
    getDiscountAmount,
    DEFAULT_WHOLESALE_MIN_QUANTITY,
    formatModeLabel
} from '../utils/pricing';

const CartContext = createContext();

// Mínimo de compra en ARS cuando el carrito contiene SOLO kilos sueltos
const MIN_LOOSE_KILOS_PURCHASE = 14000;
const STORAGE_KEY = 'cart';

/** Normaliza líneas viejas del carrito (versiones anteriores usaban extraKilos) */
const normalizeStoredCart = (raw) => {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(item => item && item._id)
        .map(item => {
            if (item.type === 'combo') {
                return { ...item, purchaseMode: undefined, quantity: Math.max(1, Number(item.quantity) || 1) };
            }
            const mode = item.purchaseMode === 'kilo' ? 'kilo' : 'bag';
            let quantity = Math.max(1, Number(item.quantity) || 1);
            if (mode === 'kilo' && Number(item.extraKilos) > 0) {
                quantity = Number(item.extraKilos);
            }
            return { ...item, purchaseMode: mode, quantity, extraKilos: 0 };
        });
};

const lineKey = (item) => `${item._id}|${item.type || 'product'}|${item.type === 'combo' ? 'combo' : (item.purchaseMode || 'bag')}`;

export const CartProvider = ({ children }) => {
    const { wholesaleMinQuantity } = useCurrency();
    const minWholesale = Number(wholesaleMinQuantity) || DEFAULT_WHOLESALE_MIN_QUANTITY;

    const [cart, setCart] = useState(() => {
        try {
            const savedCart = localStorage.getItem(STORAGE_KEY);
            return savedCart ? normalizeStoredCart(JSON.parse(savedCart)) : [];
        } catch (error) {
            return [];
        }
    });
    const [appliedDiscount, setAppliedDiscount] = useState(null);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch (error) {
            console.warn('No se pudo guardar el carrito', error);
        }
    }, [cart]);

    // Si cambia la configuración de cupones/descuentos, avisar cuando deja de cumplirse el mínimo
    useEffect(() => {
        if (!appliedDiscount) return;
        if (appliedDiscount.minPurchase && cartTotal < appliedDiscount.minPurchase) {
            setAppliedDiscount(null);
            toast.error(`Se quitó el cupón ${appliedDiscount.code}: la compra mínima es $${appliedDiscount.minPurchase}`);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cart]);

    const addToCart = useCallback((item, type = 'product', options = {}) => {
        const purchaseMode = type === 'combo' ? undefined : (options.purchaseMode === 'kilo' ? 'kilo' : 'bag');
        const quantityToAdd = Math.max(1, Number(options.quantity) || 1);

        const incoming = {
            ...item,
            type,
            purchaseMode,
            extraKilos: 0,
            quantity: quantityToAdd
        };

        let merged = false;
        setCart(prevCart => {
            const key = lineKey(incoming);
            const exists = prevCart.some(i => lineKey(i) === key);
            if (exists) {
                merged = true;
                return prevCart.map(i =>
                    lineKey(i) === key
                        ? { ...i, quantity: Math.max(1, Number(i.quantity) + quantityToAdd) }
                        : i
                );
            }
            return [...prevCart, incoming];
        });

        const unitLabel = type === 'combo'
            ? `${incoming.name || incoming.nombre}`
            : `${incoming.nombre} (${formatModeLabel(purchaseMode)})`;
        toast.success(merged ? `${unitLabel} actualizado en el carrito` : `${unitLabel} agregado al carrito`);
    }, []);

    const removeFromCart = useCallback((id, type, purchaseMode) => {
        setCart(prevCart => prevCart.filter(item => !(item._id === id && (item.type || 'product') === type && (type === 'combo' || (item.purchaseMode || 'bag') === (purchaseMode || 'bag')))));
    }, []);

    const updateQuantity = useCallback((id, type, purchaseMode, quantity) => {
        const qty = Math.floor(Number(quantity));
        if (!Number.isFinite(qty) || qty < 1) {
            removeFromCart(id, type, purchaseMode);
            return;
        }
        setCart(prevCart => prevCart.map(item => {
            const match = item._id === id && (item.type || 'product') === type && (type === 'combo' || (item.purchaseMode || 'bag') === (purchaseMode || 'bag'));
            return match ? { ...item, quantity: qty } : item;
        }));
    }, [removeFromCart]);

    const clearCart = useCallback(() => {
        setCart([]);
        setAppliedDiscount(null);
    }, []);

    const getItemPrice = useCallback((item) => getLineUnitPrice(item, minWholesale), [minWholesale]);

    const getItemSubtotal = useCallback((item) => {
        const unit = getLineUnitPrice(item, minWholesale);
        return unit * Math.max(0, Number(item.quantity) || 0);
    }, [minWholesale]);

    const cartTotal = useMemo(
        () => cart.reduce((total, item) => total + getItemSubtotal(item), 0),
        [cart, getItemSubtotal]
    );

    const cartCount = useMemo(
        () => cart.reduce((count, item) => count + (Number(item.quantity) || 0), 0),
        [cart]
    );

    const getDiscountedTotal = useCallback(() => {
        return Math.max(0, cartTotal - getDiscountAmount(cartTotal, appliedDiscount));
    }, [cartTotal, appliedDiscount]);

    const applyDiscount = useCallback((discountData) => setAppliedDiscount(discountData), []);
    const removeDiscount = useCallback(() => setAppliedDiscount(null), []);

    const hasOnlyLooseKilos = useCallback(() => {
        if (cart.length === 0) return false;
        return cart.every(item => item.type !== 'combo' && item.purchaseMode === 'kilo');
    }, [cart]);

    const hasLooseKilos = useCallback(() => {
        return cart.some(item => item.type !== 'combo' && item.purchaseMode === 'kilo');
    }, [cart]);

    const meetsMinimumPurchase = useCallback((totalInARS) => {
        if (!hasOnlyLooseKilos()) return true;
        return totalInARS >= MIN_LOOSE_KILOS_PURCHASE;
    }, [hasOnlyLooseKilos]);

    const value = {
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getItemPrice,
        getItemSubtotal,
        cartTotal,
        cartCount,
        appliedDiscount,
        applyDiscount,
        removeDiscount,
        getDiscountedTotal,
        hasOnlyLooseKilos,
        hasLooseKilos,
        meetsMinimumPurchase,
        MIN_LOOSE_KILOS_PURCHASE,
        wholesaleMinQuantity: minWholesale
    };

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);

/**
 * Motor de precios de Natural Pet.
 *
 * Reglas de venta:
 *  - Bolsa cerrada (por menor): precioMenor (o precio base como fallback).
 *  - Bolsa cerrada (por mayor): desde `wholesaleMinQuantity` bolsas se aplica precioMayor (si existe).
 *  - Suelto por kilo: precioXKilo manual o, si no está cargado, precioLista / kilos.
 *  - Combos: finalPrice fijo.
 *
 * La misma lógica se replica en el servidor (order.service.js) para recalcular
 * los pedidos y que nadie pueda manipular los importes desde el cliente.
 */

export const DEFAULT_WHOLESALE_MIN_QUANTITY = 10;

const num = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};

export const getKiloPrice = (product) => {
    if (!product) return 0;
    const manual = num(product.precioXKilo);
    if (manual > 0) return manual;
    const kilos = num(product.kilos);
    const lista = num(product.precioLista);
    if (kilos > 0 && lista > 0) return Math.round(lista / kilos);
    return 0;
};

export const canSellByKilo = (product) => {
    if (!product) return false;
    const esAlimento = product.esAlimento !== false;
    return esAlimento && getKiloPrice(product) > 0;
};

export const getBagPrice = (product, quantity = 1, wholesaleMinQuantity = DEFAULT_WHOLESALE_MIN_QUANTITY) => {
    if (!product) return 0;
    const minQty = Math.max(1, num(wholesaleMinQuantity) || DEFAULT_WHOLESALE_MIN_QUANTITY);
    const mayor = num(product.precioMayor);
    if (quantity >= minQty && mayor > 0) return mayor;
    const menor = num(product.precioMenor);
    if (menor > 0) return menor;
    return num(product.precio);
};

export const hasWholesalePrice = (product) => num(product?.precioMayor) > 0;

/** Precio unitario de una línea del carrito */
export const getLineUnitPrice = (item, wholesaleMinQuantity = DEFAULT_WHOLESALE_MIN_QUANTITY) => {
    if (!item) return 0;
    if (item.type === 'combo') return num(item.finalPrice);
    if (item.purchaseMode === 'kilo') return getKiloPrice(item);
    return getBagPrice(item, item.quantity, wholesaleMinQuantity);
};

export const getDiscountAmount = (subtotal, discount) => {
    if (!discount) return 0;
    const total = Math.max(0, num(subtotal));
    if (discount.type === 'fixed') return Math.min(num(discount.value), total);
    if (discount.type === 'percentage') return Math.round((total * num(discount.value)) / 100);
    return 0; // shipping: no se cobra envío en el sitio
};

export const getSurchargePercentage = (paymentMethod = '') => {
    if (paymentMethod.includes('Transferencia')) return 3.5;
    if (paymentMethod.includes('Tarjeta')) return 10;
    return 0;
};

export const getSurchargeAmount = (amount, paymentMethod = '') =>
    Math.round((num(amount) * getSurchargePercentage(paymentMethod)) / 100);

export const formatModeLabel = (purchaseMode) =>
    purchaseMode === 'kilo' ? 'Suelto x kilo' : 'Bolsa cerrada';

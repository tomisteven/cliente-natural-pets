import { CONTACT, buildWhatsAppUrl } from './contact';
import { formatCurrency } from './currencyFormatter';
import { formatModeLabel } from './pricing';

/**
 * Construye el mensaje de WhatsApp a partir del pedido guardado en el servidor.
 */
export const buildWhatsAppMessage = (order) => {
    if (!order) return buildWhatsAppUrl(CONTACT.whatsapp);

    const shipping = order.shippingData || {};
    const lines = [];

    lines.push('*NUEVO PEDIDO - Natural Pet S.R.L.*');
    lines.push(`*Pedido:* #${String(order._id || '').slice(-6).toUpperCase()}`);
    lines.push('');
    lines.push(`*Cliente:* ${shipping.name || '-'}`);
    if (shipping.phone) lines.push(`*Teléfono:* ${shipping.phone}`);
    lines.push(`*Dirección:* ${shipping.address || '-'}`);
    lines.push(`*Localidad:* ${shipping.city || '-'}`);
    if (shipping.email) lines.push(`*Email:* ${shipping.email}`);
    lines.push(`*Forma de pago:* ${String(order.paymentMethod || 'Efectivo').split(' (')[0]}`);
    if (order.observations) lines.push(`*Observaciones:* ${order.observations}`);

    lines.push('');
    lines.push('*Detalle del pedido:*');
    (order.items || []).forEach(item => {
        const mode = item.type === 'combo' ? 'Combo' : formatModeLabel(item.purchaseMode);
        lines.push(`• ${item.quantity} x ${item.nombre} (${mode}) — ${formatCurrency(item.precio * item.quantity)}`);
    });

    lines.push('');
    lines.push(`*Subtotal:* ${formatCurrency(order.subtotal)}`);
    if (Number(order.discountValue) > 0) {
        lines.push(`*Descuento${order.discountCode ? ` (${order.discountCode})` : ''}:* -${formatCurrency(order.discountValue)}`);
    }
    if (Number(order.surcharge) > 0) {
        lines.push(`*Recargo por pago:* +${formatCurrency(order.surcharge)}`);
    }
    lines.push(`*TOTAL:* ${formatCurrency(order.total)}`);
    lines.push('');
    lines.push('_Coordino envío y pago por este chat._');

    return buildWhatsAppUrl(CONTACT.whatsapp, lines.join('\n'));
};

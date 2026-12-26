import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { FiX, FiPrinter, FiDownload } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import OrderTicket from './OrderTicket';
import ticketStyles from './OrderTicket.css?raw';
import styles from './TicketPreviewModal.module.css';
import toast from 'react-hot-toast';

// Si el navegador no dispara afterprint, el iframe oculto se limpia solo
const PRINT_FRAME_LIFETIME_MS = 60000;

const buildTicketDocument = (order, markup) => {
    const orderCode = order._id.slice(-6).toUpperCase();
    return `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="UTF-8" />
<title>Ticket #${orderCode}</title>
<style>
@page { size: auto; margin: 0; }
html, body {
    margin: 0 !important;
    padding: 0 !important;
    width: 80mm !important;
    max-width: 80mm !important;
    background: #fff !important;
    overflow: visible !important;
}
*, *::before, *::after { box-sizing: border-box; }
${ticketStyles}
</style>
</head>
<body>${markup}</body>
</html>`;
};

const TicketPreviewModal = ({ order, onClose }) => {
    const printFrameRef = useRef(null);

    const removePrintFrame = () => {
        if (printFrameRef.current) {
            printFrameRef.current.remove();
            printFrameRef.current = null;
        }
    };

    useEffect(() => {
        if (!order) {
            removePrintFrame();
        }
    }, [order]);

    useEffect(() => () => {
        if (printFrameRef.current) {
            printFrameRef.current.remove();
            printFrameRef.current = null;
        }
    }, []);

    // Bloquea el scroll de la página (la tabla de pedidos puede ser muy larga)
    useEffect(() => {
        if (!order) return undefined;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [order]);

    if (!order) return null;

    /**
     * Imprime el ticket desde un iframe oculto y aislado:
     * - No abre ventanas emergentes (no lo bloquea el popup blocker).
     * - No toca el DOM ni los estilos del panel: la app y el modal quedan
     *   visibles y normales mientras el navegador muestra la impresión.
     * - El documento de impresión contiene únicamente el ticket (80 mm).
     */
    const handlePrint = () => {
        removePrintFrame();

        try {
            const markup = renderToStaticMarkup(<OrderTicket order={order} printableId={null} />);
            const html = buildTicketDocument(order, markup);

            const iframe = document.createElement('iframe');
            iframe.title = `Ticket #${order._id.slice(-6).toUpperCase()}`;
            iframe.setAttribute('aria-hidden', 'true');
            iframe.tabIndex = -1;
            iframe.style.cssText = 'position:fixed;left:-9999px;top:0;width:80mm;height:0;border:0;pointer-events:none;';
            document.body.appendChild(iframe);
            printFrameRef.current = iframe;

            const frameDoc = iframe.contentDocument || iframe.contentWindow.document;
            frameDoc.open();
            frameDoc.write(html);
            frameDoc.close();

            let fallbackTimer = null;
            const cleanup = () => {
                if (fallbackTimer) window.clearTimeout(fallbackTimer);
                if (printFrameRef.current === iframe) printFrameRef.current = null;
                iframe.remove();
            };

            const frameWindow = iframe.contentWindow;
            if (frameWindow) {
                frameWindow.addEventListener('afterprint', cleanup, { once: true });
                frameWindow.focus();
                frameWindow.print();
            }

            // En Chrome/Edge print() vuelve cuando se cierra el diálogo. Si el
            // navegador no emite afterprint, limpiamos el iframe pasado un tiempo.
            if (iframe.isConnected) {
                fallbackTimer = window.setTimeout(cleanup, PRINT_FRAME_LIFETIME_MS);
            }
        } catch (error) {
            removePrintFrame();
            console.error('Error al imprimir:', error);
            toast.error('No se pudo abrir la impresión. Probá con "Guardar Imagen".');
        }
    };

    const handleDownload = async () => {
        const element = document.getElementById('printable-ticket');
        if (!element) return;

        try {
            const canvas = await html2canvas(element, {
                scale: 2, // Higher resolution
                backgroundColor: '#ffffff',
                logging: false,
                useCORS: true
            });

            const image = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = image;
            link.download = `ticket-${order._id.slice(-6)}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success('Ticket descargado como imagen');
        } catch (error) {
            console.error('Error generando imagen:', error);
            toast.error('Error al generar la imagen');
        }
    };

    // Se monta en <body> para que el overlay fixed quede anclado al viewport
    // aunque la página (tabla de pedidos) sea muchísimo más alta que la pantalla.
    return createPortal(
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2>Vista Previa del Ticket</h2>
                    <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar vista previa">
                        <FiX />
                    </button>
                </div>

                <div className={styles.content}>
                    <div className={styles.ticketWrapper}>
                        <OrderTicket order={order} />
                    </div>
                </div>

                <div className={styles.actions}>
                    <button className={`${styles.actionBtn} ${styles.downloadBtn}`} onClick={handleDownload}>
                        <FiDownload /> Guardar Imagen
                    </button>
                    <button className={`${styles.actionBtn} ${styles.printBtn}`} onClick={handlePrint}>
                        <FiPrinter /> Imprimir
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default TicketPreviewModal;

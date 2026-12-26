import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FiX, FiPrinter, FiDownload } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import OrderTicket from './OrderTicket';
import styles from './TicketPreviewModal.module.css';
import toast from 'react-hot-toast';

const TicketPreviewModal = ({ order, onClose }) => {
    // Contenedor oculto fuera de #root: al imprimir se muestra solo este ticket
    // y se oculta toda la aplicación. No usa ventanas emergentes (evita bloqueos).
    const printRoot = useMemo(() => {
        const el = document.createElement('div');
        el.className = 'ticket-print-root';
        return el;
    }, []);

    useEffect(() => {
        if (!order) return undefined;
        document.body.appendChild(printRoot);
        return () => {
            printRoot.remove();
            document.body.classList.remove('printing-ticket');
        };
    }, [order, printRoot]);

    useEffect(() => {
        const clearPrinting = () => document.body.classList.remove('printing-ticket');
        window.addEventListener('afterprint', clearPrinting);
        return () => {
            window.removeEventListener('afterprint', clearPrinting);
            clearPrinting();
        };
    }, []);

    if (!order) return null;

    const handlePrint = () => {
        if (!printRoot.isConnected) document.body.appendChild(printRoot);
        document.body.classList.add('printing-ticket');
        try {
            window.print();
        } catch (error) {
            document.body.classList.remove('printing-ticket');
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

    return (
        <>
            <div className={styles.overlay} onClick={onClose}>
                <div className={styles.modal} onClick={e => e.stopPropagation()}>
                    <div className={styles.header}>
                        <h2>Vista Previa del Ticket</h2>
                        <button className={styles.closeBtn} onClick={onClose}>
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
            </div>

            {/* Copia solo para impresión: se monta directo en <body>, fuera del modal */}
            {createPortal(<OrderTicket order={order} printableId={null} />, printRoot)}
        </>
    );
};

export default TicketPreviewModal;

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiTruck } from 'react-icons/fi';
import styles from './HeroCarousel.module.css';

import hero1 from '../../assets/hero_dog_food.png';
import hero2 from '../../assets/hero_dog_food_2.png';
import hero3 from '../../assets/hero_dog_food_3.png';
import local1 from '../../assets/local1.jpeg';
import local2 from '../../assets/local2.jpeg';
import local3 from '../../assets/local3.jpeg';
import local4 from '../../assets/local4.jpeg';
import local5 from '../../assets/local5.jpeg';

const slides = [
    {
        url: hero1,
        tag: 'Distribuidora mayorista',
        title: 'Alimento para mascotas al mejor precio mayorista',
        subtitle: 'Abastecé tu pet shop, veterinaria o comercio con stock permanente y entrega inmediata.'
    },
    {
        url: hero2,
        tag: 'Stock permanente',
        title: 'Las mejores marcas, siempre disponibles',
        subtitle: 'Más de 30 marcas líderes en nutrición animal y accesorios en un solo lugar.'
    },
    {
        url: hero3,
        tag: 'Envíos sin cargo',
        title: 'Llegamos a tu local sin costo',
        subtitle: 'Adrogué, Burzaco, Longchamps, Glew, Guernica, A. Korn, San Vicente y Domselaar.'
    },
    {
        url: local1,
        tag: 'Nuestros locales',
        title: 'Visitanos y descubrí todo nuestro surtido',
        subtitle: 'Atención personalizada en cada una de nuestras sucursales de zona sur.'
    },
    {
        url: local2,
        tag: 'Atención mayorista',
        title: 'Asesoramiento para potenciar tu negocio',
        subtitle: 'Te ayudamos a armar el mix de productos ideal según tu zona y tus clientes.'
    },
    {
        url: local3,
        tag: 'Amplio stock',
        title: 'Abastecimiento asegurado todo el año',
        subtitle: 'Trabajamos con reposición constante para que nunca te falte mercadería.'
    },
    {
        url: local4,
        tag: 'Precios competitivos',
        title: 'Comprá por bolsa cerrada o por kilo',
        subtitle: 'Precios por menor, por mayor y venta suelta por kilo según lo que necesite tu negocio.'
    },
    {
        url: local5,
        tag: 'Más de 15 años',
        title: 'Calidad y servicio que nos respaldan',
        subtitle: 'Acompañamos a pet shops y veterinarias de la zona con compromiso y cercanía.'
    }
];

const AUTOPLAY_MS = 7500;

const HeroCarousel = () => {
    const [index, setIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const goNext = useCallback(() => setIndex(prev => (prev + 1) % slides.length), []);
    const goPrev = useCallback(() => setIndex(prev => (prev - 1 + slides.length) % slides.length), []);

    useEffect(() => {
        if (isPaused) return undefined;
        const timer = setInterval(goNext, AUTOPLAY_MS);
        return () => clearInterval(timer);
    }, [goNext, isPaused]);

    const current = slides[index];

    return (
        <section
            className={styles.carousel}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            aria-label="Promociones destacadas"
        >
            <AnimatePresence mode="wait">
                <motion.div
                    key={index}
                    className={styles.slide}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7 }}
                >
                    <motion.div
                        className={styles.image}
                        style={{ backgroundImage: `url(${current.url})` }}
                        initial={{ scale: 1.08 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 7.5, ease: 'linear' }}
                    />
                    <div className={styles.overlay} />

                    <div className={`container ${styles.content}`}>
                        <motion.span
                            className={styles.tag}
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.15, duration: 0.5 }}
                        >
                            <FiTruck /> {current.tag}
                        </motion.span>
                        <motion.h1
                            className={styles.title}
                            initial={{ y: 24, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.25, duration: 0.55 }}
                        >
                            {current.title}
                        </motion.h1>
                        <motion.p
                            className={styles.subtitle}
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.38, duration: 0.55 }}
                        >
                            {current.subtitle}
                        </motion.p>
                        <motion.div
                            className={styles.ctaRow}
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.5, duration: 0.55 }}
                        >
                            <a href="#catalogo" className={styles.ctaBtn}>
                                Ver catálogo <FiArrowRight />
                            </a>
                            <Link to="/combos" className={styles.ctaGhost}>
                                Combos con descuento
                            </Link>
                        </motion.div>
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Controles */}
            <div className={styles.controls}>
                <div className={styles.dots}>
                    {slides.map((slide, i) => (
                        <button
                            key={slide.tag + i}
                            type="button"
                            aria-label={`Ir al slide ${i + 1}`}
                            className={`${styles.dot} ${i === index ? styles.dotActive : ''}`}
                            onClick={() => setIndex(i)}
                        />
                    ))}
                </div>
                <div className={styles.arrows}>
                    <span className={styles.counter}>{String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
                    <button type="button" className={styles.arrowBtn} onClick={goPrev} aria-label="Anterior"><FiChevronLeft /></button>
                    <button type="button" className={styles.arrowBtn} onClick={goNext} aria-label="Siguiente"><FiChevronRight /></button>
                </div>
            </div>
        </section>
    );
};

export default HeroCarousel;

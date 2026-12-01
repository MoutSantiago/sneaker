'use client';

import { useRef, useState, useEffect, useCallback, Children, MouseEvent, TouchEvent } from 'react';
import styles from './carousel.module.css';
import { CarouselProps } from '@/types';

/**
 * Componente Carousel para contenido con desplazamiento horizontal y soporte drag/swipe.
 *
 * @component
 * @param {CarouselProps} props - Props de configuración del carrusel
 * @param {React.ReactNode} props.children - Elementos hijos a mostrar en el carrusel
 * @param {number} [props.gap=16] - Espacio entre elementos del carrusel en píxeles
 * @param {boolean} [props.showArrows=true] - Si se deben mostrar las flechas de navegación
 * @param {string} [props.className=''] - Nombres de clases CSS adicionales
 * @returns {JSX.Element} Wrapper del carrusel con track, items y flechas de navegación opcionales
 */
export default function Carousel({
  children,
  gap = 16,
  showArrows = true,
  className = '',
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Drag state
  const startClientX = useRef(0);
  const startScrollLeft = useRef(0);
  const hasMoved = useRef(false);

  const updateButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 1);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateButtons();
    el.addEventListener('scroll', updateButtons, { passive: true });
    const ro = new ResizeObserver(updateButtons);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', updateButtons);
      ro.disconnect();
    };
  }, [updateButtons]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  const getClientX = (e: MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>) => {
    return 'touches' in e ? e.touches[0].clientX : e.clientX;
  };

  const handleDragStart = useCallback(
    (e: MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>) => {
      const el = trackRef.current;
      if (!el) return;

      el.style.scrollBehavior = 'auto';

      setIsDragging(true);
      hasMoved.current = false;
      startClientX.current = getClientX(e);
      startScrollLeft.current = el.scrollLeft;

      if (!('touches' in e)) {
        e.preventDefault();
      }
    },
    [],
  );

  const handleDragMove = useCallback(
    (e: MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      const el = trackRef.current;
      if (!el) return;

      const currentClientX = getClientX(e);
      const deltaX = startClientX.current - currentClientX;

      if (Math.abs(deltaX) > 5) {
        hasMoved.current = true;
      }

      el.scrollLeft = startScrollLeft.current + deltaX * 1.2;
      // Manually update buttons since programmatic scroll doesn't fire scroll event
      updateButtons();
    },
    [isDragging, updateButtons],
  );

  const handleDragEnd = useCallback(() => {
    const el = trackRef.current;
    if (el) {
      // Keep scroll-behavior auto - no snap ever, stay exactly where released
      el.style.scrollBehavior = 'auto';
      updateButtons();
    }
    setIsDragging(false);
  }, [updateButtons]);

  const handleClickCapture = useCallback((e: React.MouseEvent) => {
    if (hasMoved.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  return (
    <div className={`${styles.wrapper} ${className}`} data-testid="carousel">
      <div
        ref={trackRef}
        className={`${styles.track} ${isDragging ? styles.dragging : ''}`}
        style={{ gap }}
        tabIndex={0}
        role='region'
        aria-roledescription='carrusel'
        onMouseDown={handleDragStart}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        onTouchStart={handleDragStart}
        onTouchMove={handleDragMove}
        onTouchEnd={handleDragEnd}
        onClickCapture={handleClickCapture}
        data-testid="carousel-track"
      >
        {Children.map(children, (child, index) => (
          <div className={styles.item} key={index} data-testid={`carousel-item-${index}`}>{child}</div>
        ))}
      </div>

      {showArrows && (
        <>
          <button
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label='Anterior'
            className={`${styles.arrow} ${styles.prev}`}
            data-testid="carousel-prev"
          >
            ‹
          </button>
          <button
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label='Siguiente'
            className={`${styles.arrow} ${styles.next}`}
            data-testid="carousel-next"
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}

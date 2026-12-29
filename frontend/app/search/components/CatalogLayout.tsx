'use client';

import { useState } from 'react';
import CatalogSearch from './CatalogSearch';
import type { CatalogLayoutProps } from '@/types';
import styles from './CatalogLayout.module.css';

/**
 * Estructura de la página del catálogo: barra con el botón de filtros y el buscador, y debajo
 * el panel de filtros (oculto al inicio) junto a los resultados.
 * El panel ocupa lugar en la página, así que al abrirlo la grilla pasa de 4 a 3 columnas:
 * el estado abierto/cerrado define la variable CSS `--catalog-columns` que lee la grilla.
 *
 * @component
 * @param {CatalogLayoutProps} props - Props de la estructura
 * @param {CatalogQuery} props.query - Selección actual del catálogo
 * @param {ReactNode} props.panel - Panel de filtros
 * @param {ReactNode} props.children - Encabezado y grilla de resultados
 * @returns {JSX.Element} Barra de herramientas, panel y resultados
 */
export default function CatalogLayout({ query, panel, children, onSearch }: CatalogLayoutProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles['layout']}>
      <div className={styles['toolbar']} data-testid='catalog-toolbar'>
        <button
          type='button'
          className={styles['toolbar__toggle']}
          aria-expanded={open}
          aria-controls='catalog-filters'
          aria-label={open ? 'Ocultar filtros' : 'Mostrar filtros'}
          onClick={() => setOpen((current) => !current)}
          data-testid='filters-toggle'
        >
          <svg
            width='24'
            height='24'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            aria-hidden='true'
          >
            <path d='M3 6h18' />
            <path d='M7 12h10' />
            <path d='M10 18h4' />
          </svg>
        </button>

        <div className={styles['toolbar__search']}>
          <CatalogSearch key={query.q ?? ''} query={query} onSearch={onSearch} />
        </div>
      </div>

      <div
        className={[styles['body'], open ? styles['body--open'] : ''].join(' ')}
        data-testid='catalog-body'
      >
        <div id='catalog-filters' className={styles['panel']} data-testid='catalog-panel'>
          {panel}
        </div>
        <div className={styles['results']}>{children}</div>
      </div>
    </div>
  );
}

'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { getFilterLabel } from '@/lib/catalog-labels';
import { buildSearchHref, isFilterSelected, toggleFilterValue } from '@/lib/catalog-query';
import type { FilterGroup } from '@/lib/catalog-query';
import type { FiltersPanelProps } from '@/types';
import styles from './FiltersPanel.module.css';

/**
 * Grupos del panel, en el orden del Figma. `options` indica de qué lista de la respuesta de
 * GET /products/filters salen sus opciones.
 */
const GROUPS: {
  group: FilterGroup;
  title: string;
  options: 'colors' | 'brands' | 'usages' | 'categories' | 'types';
}[] = [
  { group: 'color', title: 'Colores', options: 'colors' },
  { group: 'brand', title: 'Marcas', options: 'brands' },
  { group: 'usage', title: 'Usos', options: 'usages' },
  { group: 'category', title: 'Tipos', options: 'categories' },
  { group: 'type', title: 'Artículos', options: 'types' },
];

/**
 * Panel lateral de filtros del catálogo. Cada checkbox cambia la dirección de la página
 * (los filtros viajan en la URL) y la grilla se actualiza al instante. Las opciones sin
 * productos se deshabilitan, salvo que ya estén elegidas, para poder sacarlas.
 * En pantallas angostas el panel se muestra y se oculta con un botón.
 *
 * @component
 * @param {FiltersPanelProps} props - Props del panel
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @param {CatalogFiltersResponse} props.filters - Opciones de cada grupo con sus contadores
 * @returns {JSX.Element} Panel de filtros
 */
export default function FiltersPanel({ query, filters }: FiltersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const handleToggle = (group: FilterGroup, value: string) => {
    startTransition(() => {
      router.push(buildSearchHref(toggleFilterValue(query, group, value)), { scroll: false });
    });
  };

  return (
    <aside className={styles['filters']} aria-label='Filtros' data-testid='filters-panel'>
      <button
        type='button'
        className={styles['filters__toggle']}
        aria-expanded={open}
        aria-controls='filters-groups'
        onClick={() => setOpen((current) => !current)}
        data-testid='filters-toggle'
      >
        {open ? 'Ocultar filtros' : 'Filtros'}
      </button>

      <div
        id='filters-groups'
        className={[
          styles['filters__groups'],
          open ? styles['filters__groups--open'] : '',
          isPending ? styles['filters__groups--pending'] : '',
        ].join(' ')}
        aria-busy={isPending}
        data-testid='filters-groups'
      >
        {GROUPS.map(({ group, title, options }) => {
          const items = filters[options];

          if (items.length === 0) {
            return null;
          }

          return (
            <fieldset key={group} className={styles['group']} data-testid={`filter-group-${group}`}>
              <legend className={styles['group__title']}>{title}</legend>
              <ul className={styles['group__list']}>
                {items.map((option, index) => {
                  const checked = isFilterSelected(query, group, option.value);
                  const id = `filter-${group}-${index}`;

                  return (
                    <li key={option.value} className={styles['option']}>
                      <input
                        id={id}
                        type='checkbox'
                        className={styles['option__input']}
                        checked={checked}
                        disabled={!checked && option.count === 0}
                        onChange={() => handleToggle(group, option.value)}
                      />
                      <label htmlFor={id} className={styles['option__label']}>
                        {getFilterLabel(group, option.value)}
                      </label>
                      <span className={styles['option__count']}>{option.count}</span>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>
    </aside>
  );
}

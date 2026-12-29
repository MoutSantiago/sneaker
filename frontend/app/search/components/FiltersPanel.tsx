'use client';

import { useTransition } from 'react';
import RangeFilter from './RangeFilter';
import { getFilterLabel } from '@/lib/catalog-labels';
import {
  getRangeValues,
  getSliderBounds,
  isFilterSelected,
  setRangeValues,
  toggleFilterValue,
} from '@/lib/catalog-query';
import type { FilterGroup, RangeGroup } from '@/lib/catalog-query';
import type { CatalogQuery, FiltersPanelProps } from '@/types';
import styles from './FiltersPanel.module.css';

/**
 * Grupos del panel, en el orden del Figma. `options` indica de qué lista de la respuesta de
 * GET /products/filters salen sus opciones. El grupo "tipo" (Artículos) se omite a propósito:
 * el tipo de producto se elige exclusivamente desde los chips de TODO / ZAPATILLAS /
 * ACCESORIOS, que filtran en cliente sin llamar a la API.
 */
const GROUPS: {
  group: Exclude<FilterGroup, 'type'>;
  title: string;
  options: 'colors' | 'brands' | 'usages' | 'categories';
}[] = [
  { group: 'color', title: 'Colores', options: 'colors' },
  { group: 'brand', title: 'Marcas', options: 'brands' },
  { group: 'usage', title: 'Usos', options: 'usages' },
  { group: 'category', title: 'Tipos', options: 'categories' },
];

/**
 * Rangos del panel, en el orden del Figma.
 */
const RANGES: { range: RangeGroup; label: string; prefix: string }[] = [
  { range: 'price', label: 'Precio', prefix: '$ ' },
  { range: 'size', label: 'Talle', prefix: '' },
];

/**
 * Panel lateral de filtros del catálogo. Cada checkbox avisa al padre con `onChange` para
 * consultar la API con los nuevos filtros. No reemplaza la URL ni recarga la página. Las
 * opciones sin productos se deshabilitan, salvo que ya estén elegidas, para poder sacarlas.
 * En pantallas angostas el panel se muestra y se oculta con un botón.
 *
 * @component
 * @param {FiltersPanelProps} props - Props del panel
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @param {CatalogFiltersResponse} props.filters - Opciones de cada grupo con sus contadores
 * @param {(next: CatalogQuery) => void} props.onChange - Se llama al cambiar un filtro
 * @returns {JSX.Element} Panel de filtros
 */
export default function FiltersPanel({
  query,
  filters,
  onChange,
}: FiltersPanelProps & { onChange: (next: CatalogQuery) => void }) {
  const [isPending, startTransition] = useTransition();

  const navigate = (next: CatalogQuery) => {
    startTransition(() => {
      onChange(next);
    });
  };

  const handleToggle = (group: FilterGroup, value: string) => {
    navigate(toggleFilterValue(query, group, value));
  };

  const handleRangeCommit = (range: RangeGroup, min?: number, max?: number) => {
    navigate(setRangeValues(query, range, min, max));
  };

  return (
    <aside className={styles['filters']} aria-label='Filtros' data-testid='filters-panel'>
      <div
        className={[
          styles['filters__groups'],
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

        {RANGES.map(({ range, label, prefix }) => {
          const slider = getSliderBounds(range, filters[range]);

          if (!slider) {
            return null;
          }

          const selected = getRangeValues(query, range);

          return (
            <RangeFilter
              key={range}
              name={range}
              label={label}
              prefix={prefix}
              bounds={slider}
              selectedMin={selected.min}
              selectedMax={selected.max}
              total={filters.total}
              onCommit={(min, max) => handleRangeCommit(range, min, max)}
            />
          );
        })}
      </div>
    </aside>
  );
}

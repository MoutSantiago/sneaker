'use client';

import { useOptimistic, useTransition } from 'react';
import type { ChangeEvent } from 'react';
import { SORT_OPTIONS } from '@/lib/catalog-labels';
import type { SortField, SortOrder, SortSelectProps } from '@/types';
import styles from './SortSelect.module.css';

/**
 * Selector de orden del catálogo (nombre o precio, ascendente o descendente).
 * Al elegir una opción avisa al padre con `onChange` para consultar la API con el nuevo
 * orden. No reemplaza la URL ni recarga la página. Mientras se consulta se muestra la opción
 * recién elegida.
 *
 * @component
 * @param {SortSelectProps} props - Props del selector
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @param {(sortBy: SortField, order: SortOrder) => void} props.onChange - Se llama al cambiar el orden
 * @returns {JSX.Element} Etiqueta y lista desplegable de orden
 */
export default function SortSelect({
  query,
  onChange,
}: SortSelectProps & { onChange: (sortBy: SortField, order: SortOrder) => void }) {
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(`${query.sortBy}-${query.order}`);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const option = SORT_OPTIONS.find((item) => item.value === event.target.value);

    if (!option) {
      return;
    }

    startTransition(() => {
      setSelected(option.value);
      onChange(option.sortBy, option.order);
    });
  };

  return (
    <div className={styles['sort']}>
      <label htmlFor='catalog-sort' className={styles['sort__label']}>
        Ordenar por
      </label>
      <select
        id='catalog-sort'
        className={styles['sort__select']}
        value={selected}
        onChange={handleChange}
        aria-busy={isPending}
        data-testid='sort-select'
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

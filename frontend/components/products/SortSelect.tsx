'use client';

import { useOptimistic, useTransition } from 'react';
import type { ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SORT_OPTIONS } from '@/lib/catalog-labels';
import { buildSearchHref } from '@/lib/catalog-query';
import type { SortSelectProps } from '@/types';
import styles from './SortSelect.module.css';

/**
 * Selector de orden del catálogo (nombre o precio, ascendente o descendente).
 * Al elegir una opción cambia la dirección de la página: el orden viaja en la URL y se
 * conservan los filtros. Mientras la página se actualiza muestra la opción recién elegida.
 *
 * @component
 * @param {SortSelectProps} props - Props del selector
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @returns {JSX.Element} Etiqueta y lista desplegable de orden
 */
export default function SortSelect({ query }: SortSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(`${query.sortBy}-${query.order}`);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const option = SORT_OPTIONS.find((item) => item.value === event.target.value);

    if (!option) {
      return;
    }

    startTransition(() => {
      setSelected(option.value);
      router.push(buildSearchHref({ ...query, sortBy: option.sortBy, order: option.order }), {
        scroll: false,
      });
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

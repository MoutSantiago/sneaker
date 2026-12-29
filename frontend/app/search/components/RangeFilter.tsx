'use client';

import { useState } from 'react';
import type { ChangeEvent } from 'react';
import type { RangeFilterProps } from '@/types';
import styles from './RangeFilter.module.css';

/**
 * Limita un número a un rango.
 *
 * @param value - Número a limitar.
 * @param min - Mínimo permitido.
 * @param max - Máximo permitido.
 * @returns El número dentro del rango.
 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Filtro por rango con un slider de dos puntas. Mientras se arrastra solo cambian los valores
 * que se ven; el cambio se avisa con `onCommit` al soltar (mouse, dedo o tecla). Una punta en
 * el extremo del slider significa "sin límite".
 *
 * @component
 * @param {RangeFilterProps} props - Props del filtro
 * @param {'price' | 'size'} props.name - Identifica el rango
 * @param {string} props.label - Nombre del rango
 * @param {{ min: number; max: number; step: number }} props.bounds - Límites y paso del slider
 * @param {number} [props.selectedMin] - Mínimo elegido en la URL
 * @param {number} [props.selectedMax] - Máximo elegido en la URL
 * @param {string} [props.prefix] - Texto que va antes de cada valor
 * @param {number} props.total - Productos que cumplen la selección actual
 * @param {Function} props.onCommit - Se llama al soltar con los nuevos límites
 * @returns {JSX.Element} Grupo con valores, slider y cantidad de productos
 */
export default function RangeFilter({
  name,
  label,
  bounds,
  selectedMin,
  selectedMax,
  prefix = '',
  total,
  onCommit,
}: RangeFilterProps) {
  const { min, max, step } = bounds;
  const appliedLow = clamp(selectedMin ?? min, min, max);
  const appliedHigh = clamp(selectedMax ?? max, appliedLow, max);

  const [draft, setDraft] = useState({ low: appliedLow, high: appliedHigh });
  const [applied, setApplied] = useState({ low: appliedLow, high: appliedHigh });

  // Si la URL cambia desde afuera (otro filtro, botón "atrás"), el slider se vuelve a acomodar.
  if (applied.low !== appliedLow || applied.high !== appliedHigh) {
    setApplied({ low: appliedLow, high: appliedHigh });
    setDraft({ low: appliedLow, high: appliedHigh });
  }

  const handleLow = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    setDraft((current) => ({ ...current, low: Math.min(value, current.high) }));
  };

  const handleHigh = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    setDraft((current) => ({ ...current, high: Math.max(value, current.low) }));
  };

  const commit = () => {
    if (draft.low === appliedLow && draft.high === appliedHigh) {
      return;
    }

    onCommit(
      draft.low === min ? undefined : draft.low,
      draft.high === max ? undefined : draft.high,
    );
  };

  const span = max - min || 1;
  const left = ((draft.low - min) / span) * 100;
  const right = 100 - ((draft.high - min) / span) * 100;
  const lowOnTop = draft.low - min > span / 2;

  return (
    <fieldset className={styles['range']} data-testid={`range-${name}`}>
      <legend className={styles['range__title']}>{label}</legend>

      <div className={styles['range__values']}>
        <output className={styles['range__value']} data-testid={`range-${name}-low`}>
          {`${prefix}${draft.low}`}
        </output>
        <span className={styles['range__dash']} aria-hidden='true'></span>
        <output className={styles['range__value']} data-testid={`range-${name}-high`}>
          {`${prefix}${draft.high}`}
        </output>
      </div>

      <div className={styles['range__slider']}>
        <span className={styles['range__rail']}>
          <span
            className={styles['range__active']}
            style={{ left: `${left}%`, right: `${right}%` }}
          ></span>
        </span>
        <input
          type='range'
          className={`${styles['range__input']} ${lowOnTop ? styles['range__input--on-top'] : ''}`}
          aria-label={`${label} mínimo`}
          min={min}
          max={max}
          step={step}
          value={draft.low}
          onChange={handleLow}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
        />
        <input
          type='range'
          className={styles['range__input']}
          aria-label={`${label} máximo`}
          min={min}
          max={max}
          step={step}
          value={draft.high}
          onChange={handleHigh}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
        />
      </div>

      <p className={styles['range__total']}>
        {total === 1 ? '1 producto encontrado' : `${total} productos encontrados`}
      </p>
    </fieldset>
  );
}

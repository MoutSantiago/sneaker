import type { ReactNode } from 'react';
import type { ProductTypeIconProps, ProductType } from '@/types';

const ICON_PATHS: Record<ProductType, ReactNode> = {
  SHOE: (
    <>
      <path d='M3 21V11l6 1c1 3 4 4 7 2l5 5c4 1 8 2 8 5v1H3z' />
      <path d='M3 21h26M15 15l-2 2M18 18l-2 2' />
    </>
  ),
  SHOELACE: (
    <>
      <path d='M16 15C9 5 3 8 5 13s8 3 11 2c3 1 9 3 11-2s-4-8-11 2z' />
      <path d='M15 16L9 28M17 16l6 12' />
    </>
  ),
  INSOLE: (
    <>
      <path d='M13 3c5 0 8 4 8 9 0 4-2 6-2 9 0 5-1 8-5 8s-5-3-5-7c0-3-1-5-1-9 0-6 1-10 5-10z' />
      <path d='M11 20h7' />
    </>
  ),
  SOCK: (
    <>
      <path d='M11 3h10v15l-6 8c-3 4-10 1-8-4l4-5z' />
      <path d='M11 8h10' />
    </>
  ),
};

/**
 * Ícono lineal que representa el tipo de producto.
 *
 * @param props - Props del componente.
 * @param props.type - Tipo de producto.
 * @returns El ícono en SVG, con el color del texto que lo contiene.
 */
export default function ProductTypeIcon({ type }: ProductTypeIconProps) {
  return (
    <svg
      width='22'
      height='22'
      viewBox='0 0 32 32'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      data-testid={`product-type-icon-${type}`}
    >
      {ICON_PATHS[type]}
    </svg>
  );
}

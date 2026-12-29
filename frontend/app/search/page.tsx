import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogContent from '@/app/search/components/CatalogContent';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Catálogo | Sneaker',
};

/**
 * Página pública del catálogo (`/search`). Los filtros y el orden viajan en la URL.
 * `CatalogContent` lee los parámetros directamente con `useSearchParams` (reactivo a la
 * navegación de cliente), así se envuelve en `<Suspense>` para permitir el prerenderizado
 * sin bloquear en datos de runtime.
 *
 * @returns {JSX.Element} Página del catálogo.
 */
export default function SearchPage() {
  return (
    <main className={styles['catalog']}>
      <Suspense fallback={<p className={styles['catalog__loading']}>Cargando productos…</p>}>
        <CatalogContent />
      </Suspense>
    </main>
  );
}

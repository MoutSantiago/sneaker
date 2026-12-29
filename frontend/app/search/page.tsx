import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogContent from '@/app/search/components/CatalogContent';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Catálogo | Sneaker',
};

/**
 * Página pública del catálogo (`/search`). Los filtros y el orden viajan en la URL,
 * que es la fuente de verdad: `CatalogContent` lee `useSearchParams` de forma reactiva
 * y cada cambio de filtro actualiza la URL con `router.push`, así los productos se
 * refrescan inmediatamente sin desfase. Se envuelve en `<Suspense>` para permitir el
 * prerenderizado sin bloquear en datos de runtime.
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

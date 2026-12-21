import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogContent from '@/components/products/CatalogContent';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Catálogo | Sneaker',
};

/**
 * Página pública del catálogo (`/search`). Los filtros y el orden viajan en la URL.
 * La página es síncrona y solo pasa los parámetros de la URL sin esperarlos: el contenido
 * que depende de ellos se resuelve dentro de Suspense.
 *
 * @param props - Props de la página.
 * @returns {JSX.Element} Página del catálogo.
 */
export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const params = await searchParams;
  return (
    <main className={styles['catalog']}>
      <Suspense fallback={<p className={styles['catalog__loading']}>Cargando productos…</p>}>
        <CatalogContent searchParams={params} />
      </Suspense>
    </main>
  );
}

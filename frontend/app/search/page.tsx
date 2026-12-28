import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogContent from '@/components/products/CatalogContent';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Catálogo | Sneaker',
};

/**
 * Página pública del catálogo (`/search`). Los filtros y el orden viajan en la URL.
 * La página no espera los parámetros ella misma: se los pasa al componente de servidor
 * `SearchContent`, que los resuelve dentro de un límite `<Suspense>`, así el prerenderizado
 * no queda bloqueado por datos de runtime (`searchParams`).
 *
 * @param props - Props de la página.
 * @returns {JSX.Element} Página del catálogo.
 */
export default function SearchPage({ searchParams }: PageProps<'/search'>) {
  return (
    <main className={styles['catalog']}>
      <Suspense fallback={<p className={styles['catalog__loading']}>Cargando productos…</p>}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/**
 * Resuelve `searchParams` dentro de Suspense y renderiza el contenido del catálogo.
 * Separarlo del componente de página evita que el `await` de `searchParams` ocurra
 * fuera del límite de suspenso, que es lo que Next.js rechaza en el prerenderizado.
 *
 * @param props - Props del contenido de búsqueda.
 * @returns {JSX.Element} Contenido del catálogo con los parámetros ya resueltos.
 */
async function SearchContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <CatalogContent searchParams={params} />;
}

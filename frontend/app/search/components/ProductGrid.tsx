'use client';

import { useState, useTransition } from 'react';
import ProductCard from '@/components/products/ProductCard';
import { loadMoreProducts } from '@/app/search/actions';
import { buildCatalogParams } from '@/lib/catalog-query';
import type { CatalogProduct, ProductGridProps, ProductType } from '@/types';
import styles from './ProductGrid.module.css';

/**
 * Grilla del catálogo con el botón "Cargar más".
 * Guarda en estado los productos ya cargados y pide las páginas siguientes a una Server Action.
 * Cuando `initial` cambia (gracias a la `key` del padre), la grilla arranca de cero.
 * El filtrado por tipo de producto se resuelve en el render, sin estado adicional.
 *
 * @component
 * @param {ProductGridProps} props - Props de la grilla
 * @param {CatalogResponse} props.initial - Primera página de productos
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @param {ProductType[]} [props.types] - Tipos para filtrar en cliente (opcional)
 * @returns {JSX.Element} Grilla de tarjetas, o un mensaje si no hay productos
 */
export default function ProductGrid({
  initial,
  query,
  types,
}: ProductGridProps & { types?: ProductType[] }) {
  const [products, setProducts] = useState<CatalogProduct[]>(initial.data);
  const [page, setPage] = useState(initial.pagination.page);
  const [totalPages, setTotalPages] = useState(initial.pagination.totalPages);
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Filtrar por tipo de producto en el render (un array vacío significa "todos").
  const filteredProducts =
    types && types.length > 0
      ? products.filter((product) => types.includes(product.type))
      : products;

  const handleLoadMore = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await loadMoreProducts(buildCatalogParams(query), page + 1, 12);

        // Una página que existe nunca viene vacía: si vino vacía, la API falló.
        if (next.data.length === 0) {
          setFailed(true);
          return;
        }

        setProducts((current) => [...current, ...next.data]);
        setPage(next.pagination.page);
        setTotalPages(next.pagination.totalPages);
      } catch {
        setFailed(true);
      }
    });
  };

  if (filteredProducts.length === 0) {
    return (
      <p className={styles['empty']} data-testid='product-grid-empty'>
        No hay productos que coincidan con los filtros elegidos.
      </p>
    );
  }

  return (
    <>
      <section className={styles['grid']} data-testid='product-grid'>
        {filteredProducts.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            model={product.model}
            description={product.description ?? ''}
            price={Number(product.price)}
            image={product.image}
            colors={product.colors ?? []}
            color={product.color ?? ''}
            variantId={product.variantId}
            size={product.size}
            inCart={product.inCart}
            promotion={product}
            type={product.type}
          />
        ))}
      </section>

      {page < totalPages && (
        <div className={styles['more']}>
          <button
            type='button'
            className={styles['more__button']}
            onClick={handleLoadMore}
            disabled={isPending}
            data-testid='product-grid-load-more'
          >
            {isPending ? 'Cargando…' : 'Cargar más'}
          </button>
          {failed && (
            <p className={styles['more__error']} role='alert'>
              No pudimos cargar más productos. Probá de nuevo.
            </p>
          )}
        </div>
      )}
    </>
  );
}

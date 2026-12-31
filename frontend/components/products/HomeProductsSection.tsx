'use client';

import { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { getVariants } from '@/lib/api/products';
import type { ProductType, ProductVariant } from '@/types';
import styles from '@/app/page.module.css';

/**
 * Sección de productos de la página de inicio.
 * Es un componente de cliente para poder enviar el token de autenticación
 * con la petición a `/products/variants` y que el backend calcule `inCart`
 * correctamente.
 *
 * @component
 * @returns {JSX.Element} Lista de tarjetas de producto
 */
export default function HomeProductsSection() {
  const [variants, setVariants] = useState<
    (ProductVariant & {
      product: {
        id: number;
        model: string;
        description: string | null;
        price: number | string;
        colors: string[];
        brand: { name: string };
        type: string;
      };
    })[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getVariants().then((data) => {
      if (!cancelled) {
        setVariants(data.data ?? []);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section className={styles['products']}>
        <div className={styles['loading']}>Cargando productos…</div>
      </section>
    );
  }

  return (
    <section className={styles['products']}>
      {variants.map((variant) => (
        <ProductCard
          key={variant.id}
          id={variant.product_id}
          model={variant.product.model}
          description={variant.product.description ?? 'Descripción'}
          price={
            typeof variant.product.price === 'string'
              ? parseFloat(variant.product.price)
              : (variant.product.price ?? 9.99)
          }
          image={variant.image ?? undefined}
          colors={variant.colors ?? []}
          color={variant.color}
          stock={variant.stock}
          variantId={variant.id}
          inCart={variant.inCart}
          promotion={variant}
          type={variant.product.type as ProductType}
        />
      ))}
    </section>
  );
}

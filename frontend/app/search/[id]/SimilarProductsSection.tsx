'use client';

import { useEffect, useState } from 'react';
import Carousel from '@/components/Carousel';
import VerticalProductCard from '../../../components/products/VerticalPorductCard';
import { getSimilarVariants } from '@/lib/api/products';
import type { ProductType, ProductVariant } from '@/types';
import type { Product } from '@/types';

/**
 * Sección de productos similares de la página de detalle.
 * Es un componente de cliente para poder enviar el token de autenticación
 * con la petición a `/products/:id/similar-variants` y que el backend calcule
 * `inCart` correctamente. Renderiza las tarjetas directamente dentro de un
 * `<Carousel>` para que cada `VerticalProductCard` sea un hijo directo del carrusel.
 *
 * @component
 * @param {number} productId - ID del producto fuente.
 * @returns {JSX.Element} Carrusel de productos similares
 */
export default function SimilarProductsSection({ productId }: { productId: number }) {
  const [variants, setVariants] = useState<(ProductVariant & { product: Product })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getSimilarVariants(productId, 10).then((data) => {
      if (!cancelled) {
        setVariants(data?.data ?? []);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) {
    return <p>Cargando productos similares…</p>;
  }

  return (
    <Carousel>
      {variants.map((variant) => (
        <VerticalProductCard
          key={variant.id}
          id={variant.product_id}
          model={variant.product.model}
          description={variant.product.description ?? ''}
          price={
            typeof variant.product.price === 'string'
              ? parseFloat(variant.product.price)
              : (variant.product.price ?? 0.0)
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
    </Carousel>
  );
}

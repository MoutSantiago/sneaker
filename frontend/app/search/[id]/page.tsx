import ProductClient from './ProductClient';
import Review from '@/components/Review';
import Carousel from '@/components/Carousel';
import VerticalProductCard from '@/components/products/VerticalPorductCard';

import Title from '@/components/Title';
import styles from './page.module.css';
import { getFullProduct, getSimilarVariants } from '@/lib/api/products';
import { ReturnVariantsDto } from '@/types';
import type { Product } from '@/types';

/**
 * Deshabilita el prerenderizado estático de esta ruta. Como obtiene datos
 * de la API mediante `fetch` (getFullProduct / getSimilarVariants), no puede
 * pre-renderizarse en build time y debe renderizarse bajo demanda.
 */
export const instant = false;

/**
 * Página de detalle de un producto.
 *
 * Es un Server Component que obtiene la información completa del producto
 * mediante la API (`getFullProduct`), toma el `id` de la ruta dinámica y
 * determina la variante inicial en base a los query params `color` y `size`,
 * y la pasa al componente cliente `ProductClient` para manejar la selección
 * interactiva de color y talle. Renderiza también la sección de reseñas
 * debajo del producto, ambos dentro de un mismo `<main>`.
 *
 * @param params - Parámetros de ruta. Contiene:
 *   - `id`: ID del producto a mostrar.
 * @param searchParams - Parámetros de consulta de la URL. Contiene:
 *   - `color` (opcional): Color de la variante seleccionada inicialmente.
 *   - `size` (opcional): Talle de la variante seleccionada inicialmente.
 * @returns El JSX de la página del producto.
 */
export default async function Product({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ color?: string; size?: number }>;
}) {
  const { id: routeId } = await params;
  const id = Number(routeId);
  const { color: queryColor, size: querySize } = await searchParams;
  const querySizeNumber = querySize ? Number(querySize) : undefined;
  const productData = await getFullProduct(id);
  const product: Product = productData ?? {
    id,
    model: 'Producto no encontrado',
    description: null,
    price: 0,
    type: 'SHOE',
    material: null,
    brand_id: 0,
    brand: { name: '' },
    variants: [],
    colors: [],
    sizes: [],
  };
  const similarProductsData = await getSimilarVariants(product.id, 10);
  const similarProducts: ReturnVariantsDto = similarProductsData ?? {
    data: [],
    pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
  };

  const similarProductsElements = similarProducts
    ? similarProducts.data.map((variant) => (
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
        />
      ))
    : undefined;

  return (
    <main className='main'>
      <ProductClient
        key={product.id}
        product={product}
        initialColor={queryColor}
        initialSize={querySizeNumber}
      />

      <section className={styles['reviews']}>
        <Title title='Reseñas' />
        <button className={styles['reviews__button']}>Crear reseña</button>
        <Review
          name='Axel Sandillú'
          text='Excelente producto, me parecío copado!'
          stars={5}
          date={new Date()}
        />
        <Review name='Santiago Mout' text='Buen producto, me gusto.' stars={3} date={new Date()} />
        <Review
          name='Valentino Laiño'
          text='La verdad es que es un producto aceptable, pero no me gusto su calidad.'
          stars={2}
          date={new Date()}
        />
      </section>

      <section>
        <Title title='Productos similares' />
        <Carousel>{similarProductsElements}</Carousel>
      </section>
    </main>
  );
}

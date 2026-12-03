import ProductClient from './ProductClient';
import Review from '@/components/Review';
import Carousel from '@/components/Carousel';
import VerticalProductCard from '@/components/products/VerticalPorductCard';

import Title from '@/components/Title';
import styles from './page.module.css';
import { getFullProduct, getVariants } from '@/lib/api/products';

/**
 * Página de detalle de un producto.
 *
 * Es un Server Component que obtiene la información completa del producto
 * mediante la API (`getFullProduct`), determina la variante inicial en base
 * a los query params `color` y `size`, y la pasa al componente cliente
 * `ProductClient` para manejar la selección interactiva de color y talle.
 * Renderiza también la sección de reseñas debajo del producto, ambos dentro
 * de un mismo `<main>`.
 *
 * @param searchParams - Parámetros de consulta de la URL. Contiene:
 *   - `id`: ID del producto a mostrar.
 *   - `color` (opcional): Color de la variante seleccionada inicialmente.
 *   - `size` (opcional): Talle de la variante seleccionada inicialmente.
 * @returns El JSX de la página del producto.
 */
export default async function Product({
  searchParams,
}: {
  searchParams: Promise<{ id: number; color?: string; size?: number }>;
}) {
  const { id, color: queryColor, size: querySize } = await searchParams;
  const querySizeNumber = querySize ? Number(querySize) : undefined;
  const product = await getFullProduct(id);
  const similarProducts = await getVariants(10);
  console.log(similarProducts);

  const similarProductsElements = similarProducts.data.map((product: any) => (
    <VerticalProductCard
      key={product.id}
      id={product.id}
      model={product.product?.model ?? 'Modelo'}
      description={product.product?.description ?? 'Descripción'}
      price={
        typeof product.product?.price === 'string'
          ? parseFloat(product.product.price)
          : (product.product?.price ?? 9.99)
      }
      image={product.image ?? undefined}
      colors={product.colors ?? []}
      stock={product.stock}
    />
  ));

  return (
    <main className='main'>
      <ProductClient product={product} initialColor={queryColor} initialSize={querySizeNumber} />

      <section className={styles['reviews']}>
        <Title title='Reseñas' />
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

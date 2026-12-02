import { Suspense } from 'react';
import Image from 'next/image';
import Title from '@/components/Title';
import ProductCard from '@/components/products/ProductCard';
import UsageCard from '@/components/UsageCard';
import Carousel from '@/components/Carousel';
import SaleCard from '@/components/products/SaleCard';
import ComboCard from '@/components/products/ComboCard';
import { getVariants } from '@/lib/api/products';

import styles from './page.module.css';
import title_img from '@/public/home_page_header.png';
import { getUsages } from '@/lib/api/usages';

interface VariantImage {
  width: number | null;
  height: number | null;
  url: string;
}

interface VariantProduct {
  id: number;
  model: string;
  description: string | null;
  price: string | number;
  type: string;
  material: string | null;
  brand_id: number;
}

interface Variant {
  id: number;
  product_id: number;
  size: string | number;
  color: string;
  stock: number;
  priority: number;
  image_id: number | null;
  product: VariantProduct;
  image: VariantImage | null;
  colors: string[];
}

interface VariantResponse {
  data: Variant[];
  colors: string[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface UsageImage {
  width: number | null;
  height: number | null;
  url: string;
}

interface Usage {
  id: number;
  name: string;
  image_id: number | null;
  image: UsageImage | null;
}

function ProductsLoading() {
  return (
    <section className={styles['products']}>
      <div className={styles['loading']}>Cargando productos…</div>
    </section>
  );
}

function UsagesLoading() {
  return (
    <section className={styles['usages__grid']}>
      <div className={styles['loading']}>Cargando usos…</div>
    </section>
  );
}

async function ProductsSection() {
  const { data: variants = [] }: VariantResponse = await getVariants();

  return (
    <section className={styles['products']}>
      {variants.map((variant: Variant) => (
        <ProductCard
          key={variant.id}
          id={variant.id}
          model={variant.product?.model ?? 'Modelo'}
          description={variant.product?.description ?? 'Descripción'}
          price={
            typeof variant.product?.price === 'string'
              ? parseFloat(variant.product.price)
              : (variant.product?.price ?? 9.99)
          }
          image={variant.image ?? undefined}
          colors={variant.colors ?? []}
          stock={variant.stock}
        />
      ))}
    </section>
  );
}

async function UsagesSection() {
  const usages: Usage[] = await getUsages();

  return (
    <section className={styles['usages__grid']}>
      {usages.map((usage: Usage) => (
        <UsageCard
          key={usage.id}
          id={usage.id}
          title={usage.name}
          image={usage.image ?? undefined}
        />
      ))}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <figure className={styles['title__section']}>
        <Image
          className={styles['title__image']}
          src={title_img}
          alt='Sneaker. Tu estilo. Tu paso.'
        ></Image>
        <div className={styles['title__text']}>
          <h1 className={styles['main__title']}>SNEAKER</h1>
          <h2 className={styles['main__subtitle']}>TU ESTILO. TU PASO.</h2>
        </div>
      </figure>
      <main style={{ padding: '0 24px 16px 24px' }}>
        <Title title='Promociones' subtitle='Nuestras promociones' />
        <Carousel gap={16}>
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
          <SaleCard id={1} title='Promo' percentage={10} description='Promocion' image='1' />
        </Carousel>

        <Suspense fallback={<UsagesLoading />}>
          <UsagesSection />
        </Suspense>

        <Title
          title='Combos'
          subtitle='Combos de diversos artículos: Zapatillas, cordones, plantillas y medias'
        />
        <Carousel gap={16}>
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
          <ComboCard id={1} title='Combo' price={9.99} description='combo facherito' images={[]} />
        </Carousel>

        <Title
          title='Nuestros productos'
          subtitle='Calzado y accesorios diseñados para acompañar cada paso de tu camino'
        />
        <Suspense fallback={<ProductsLoading />}>
          <ProductsSection />
        </Suspense>
      </main>
    </>
  );
}

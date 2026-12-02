import { Suspense } from 'react';
import Image from 'next/image';
import Title from '@/components/title';
import ProductCard from '@/components/products/product_card';
import UsageCard from '@/components/usage_card';
import Carousel from '@/components/carousel';
import SaleCard from '@/components/products/sale_card';
import ComboCard from '@/components/products/combo_card';
import { getVariants } from '@/lib/api/products';

import styles from './page.module.css';
import title_img from '@/public/home_page_header.png';

function ProductsLoading() {
  return (
    <section className={styles['products']}>
      <div className={styles['loading']}>Cargando productos…</div>
    </section>
  );
}

async function ProductsSection() {
  const { data: variants = [] } = await getVariants();
  console.log(variants);

  return (
    <section className={styles['products']}>
      {variants.map((variant: any) => (
        <ProductCard
          key={variant.id}
          id={variant.id}
          model={variant.product?.model ?? 'Modelo'}
          description={variant.product?.description ?? 'Descripción'}
          price={variant.product?.price ?? 9.99}
          image={variant.image}
          colors={variant.colors ?? []}
          stock={variant.stock}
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

        <section className={styles['usages__grid']}>
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
          <UsageCard id={1} title='RUNNING' image='1' />
        </section>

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

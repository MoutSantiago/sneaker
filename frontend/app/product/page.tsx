import VerticalProductCard from '@/components/products/VerticalPorductCard';
import Image from 'next/image';
import Review from '@/components/Review';
import styles from './page.module.css';
import colorStyles from '@/components/products/Colors.module.css';
import Title from '@/components/Title';
import placeholder from '@/public/placeholder.webp';

export default async function Product({
  searchParams,
}: {
  searchParams: Promise<{ id?: number; color?: string; size?: number }>;
}) {
  const { id, color, size } = await searchParams;

  return (
    <main className='main'>
      <section className={styles['product']}>
        <picture className={styles['product__picture']}>
          <Image className={styles['product__image']} src={placeholder} alt={'hola'}></Image>
        </picture>
        <div className={styles['product__info']}>
          <section className={styles['info__details']}>
            <h3 className={styles['title']}>Modelo</h3>
            <span className={styles['price']}>$256</span>
            <p className={styles['description']}>Descriopción</p>
          </section>

          <section>
            <h4 className={styles['subtitle']}>Color:</h4>
            <div className={styles['colors']}>
              <div className={styles['color__wrapper']}>
                <span className={`${styles.color} ${colorStyles['color--red']}`}></span>
              </div>
              <div className={styles['color__wrapper']}>
                <span className={`${styles.color} ${colorStyles['color--green']}`}></span>
              </div>
              <div className={`${styles['color__wrapper']} ${styles['color--selected']}`}>
                <span className={`${styles.color} ${colorStyles['color--gray']}`}></span>
              </div>
            </div>
          </section>

          <section>
            <h4 className={styles['subtitle']}>Talle:</h4>
            <div className={styles['sizes']}>
              <button className={`${styles['size']} ${styles['size--selected']}`}>36</button>
              <button className={styles['size']}>36</button>
              <button className={styles['size']}>36</button>
            </div>
          </section>

          <section className={styles['buttons']}>
            <button>
              <span className={`icon ${styles['icon--cart']}`}></span>Agregar al acarrito
            </button>
            <button>
              <span className={`icon ${styles['icon--favorite']}`}></span>Agregar a favoritos
            </button>
          </section>
        </div>
      </section>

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
    </main>
  );
}

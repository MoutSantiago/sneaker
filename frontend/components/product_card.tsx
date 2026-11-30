import Link from 'next/link';
import Image from 'next/image';
import styles from './product_card.module.css';
import img from './images.png';
import type { productCardProps } from '@/types';

export default function ProductCard({
  id,
  model,
  description,
  price,
  image,
  colors,
  sale,
  stock,
}: productCardProps) {
  return (
    <article className={styles['card__container']}>
      <figure className={styles['card__figure']}>
        <Image className={styles['figure__img']} src={img} alt={model}></Image>

        <fieldset className={styles['card__colors']}>
          <ul className={styles['color__list']}>
            {colors.map((color, index) => {
              const colorClass = color === 'grey' ? 'color--gray' : `color--${color}`;
              return (
                <li key={index}>
                  <Link href={`/product/${id}`} aria-label={`Color ${color}`}>
                    <span className={`${styles['color']} ${styles[colorClass]}`}></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className={styles['card__actions']}>
          <Link className={`${styles['actions__item']}`} href={'/favorites'}>
            <span className={`${styles['actions__icon']} ${styles['icon--favorites']}`}></span>
          </Link>
          <Link className={`${styles['actions__item']}`} href={'/cart'}>
            <span className={`${styles['actions__icon']} ${styles['icon--cart']}`}></span>
          </Link>
        </div>
      </figure>

      <div className={styles['card__info']}>
        <h3 className={styles['info__title']}>{model}</h3>
        <p className={styles['info__description']}>{description}</p>

        <div className={styles['info__price-row']}>
          <p
            className={`${styles['info__price']} ${sale ? styles['info__price--discount'] : undefined}`}
          >
            {`$${price}`}
          </p>
          {sale ? (
            <div className={`${styles['info__price']} ${styles['sale__container']}`}>
              <p>{`$${(price - price * (sale / 100)).toFixed(2)}`}</p>
              <p className='info__sale'>{`(${sale}% off)`}</p>
            </div>
          ) : undefined}
          {stock ? <p className={styles['info__stock']}>{`Stock (${stock})`}</p> : undefined}
        </div>

        <div className='info__link-container'>
          <Link href={`/product/${id}`}>Ver Producto</Link>
          {stock ? <Link href={`/product/${id}`}>Editar producto</Link> : undefined}
        </div>
      </div>
    </article>
  );
}

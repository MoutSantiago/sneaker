import { ProductCardProps } from '@/types';
import styles from './VerticalProductCard.module.css';
import colorsStyles from './Colors.module.css';
import Image from 'next/image';
import Link from 'next/link';
import placeholder from '@/public/placeholder.webp';
import ButtonLink from '../buttons/ButtonLink';

export default function VerticalProductCard({
  id,
  model,
  description,
  price,
  image,
  colors,
  sale,
  stock,
}: ProductCardProps) {
  return (
    <article className={`${styles['card__container']} card`}>
      <figure className={styles['card__figure']}>
        <Image className={styles['figure__img']} src={placeholder} alt={model}></Image>

        <fieldset className={styles['card__colors']} data-testid='product-card-colors'>
          <ul className={styles['color__list']}>
            {colors?.map((color, index) => {
              const colorClass = color === 'grey' ? 'color--gray' : `color--${color}`;
              return (
                <li key={index} data-testid={`product-card-color-${index}`}>
                  <Link
                    href={`/product/${id}`}
                    aria-label={`Color ${color}`}
                    data-testid={`product-card-color-link-${index}`}
                  >
                    <span
                      className={`${styles['color']} ${colorsStyles[colorClass]}`}
                      data-testid={`product-card-color-swatch-${index}`}
                    ></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <Link
          className={`${styles['actions__item']}`}
          href={'/favorites'}
          data-testid='product-card-favorites'
        >
          <span className={`${styles['actions__icon']} icon ${styles['icon--favorites']}`}></span>
        </Link>
      </figure>

      <div className={styles['card__info']}>
        <h3 className={styles['info__title']} data-testid='product-card-title'>
          {model}
        </h3>
        <p
          className={`${styles['info__description']} text-secondary`}
          data-testid='product-card-description'
        >
          {description}
        </p>

        <div className={styles['info__price-row']} data-testid='product-card-price-row'>
          <p
            className={`${styles['info__price']} ${sale ? styles['info__price--discount'] : undefined}`}
            data-testid='product-card-original-price'
          >
            {`$${price}`}
          </p>

          {sale ? (
            <div
              className={`${styles['info__price']} ${styles['sale__container']}`}
              data-testid='product-card-sale-price'
            >
              <p data-testid='product-card-discounted-price'>{`$${(price - price * (sale / 100)).toFixed(2)}`}</p>
              <p className='info__sale' data-testid='product-card-sale-badge'>{`(${sale}% off)`}</p>
            </div>
          ) : undefined}
          {stock ? (
            <p
              className={`${styles['info__stock']} text-secondary`}
              data-testid='product-card-stock'
            >{`Stock (${stock})`}</p>
          ) : undefined}
        </div>

        <div className={`${styles['buttons__row']}`}>
          <ButtonLink href={`/products/${id}`} text='Ver producto' />
          <Link className={styles['link--cart']} href={`/product/${id}`}>
            <span className={`${styles['actions__icon']} icon ${styles['icon--cart']}`}></span>
          </Link>
        </div>
      </div>
    </article>
  );
}

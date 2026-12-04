import Link from 'next/link';
import Image from 'next/image';
import styles from './ProductCard.module.css';
import placeholder from '@/public/placeholder.webp';
import ButtonLink from '../buttons/ButtonLink';
import type { ProductCardProps } from '@/types';

/**
 * Componente ProductCard que muestra detalles del producto incluyendo imagen, colores, precio y acciones.
 *
 * @component
 * @param {ProductCardProps} props - Props de la tarjeta de producto
 * @param {number} props.id - Identificador único del producto
 * @param {string} props.model - Nombre del modelo del producto
 * @param {string} props.description - Descripción del producto
 * @param {number} props.price - Precio del producto en dólares
 * @param {string} props.image - URL de la imagen del producto (actualmente no se usa, usa import estático)
 * @param {string[]} props.colors - Opciones de color disponibles
 * @param {number} [props.sale] - Porcentaje de descuento opcional
 * @param {number} [props.stock] - Cantidad de stock opcional
 * @param {boolean} [props.alwaysShowInfo] - Variante estática: nombre y precio siempre visibles
 * @returns {JSX.Element} Artículo de la tarjeta de producto con figura, colores, info de precio y enlaces de acción
 */
export default function ProductCard({
  id,
  model,
  description,
  price,
  image,
  colors,
  sale,
  stock,
  alwaysShowInfo = false,
}: ProductCardProps) {
  return (
    <article
      className={`${styles['card__container']} ${alwaysShowInfo ? styles['card__container--static'] : ''} card`}
      data-testid='product-card'
    >
      <figure className={styles['card__figure']}>
        <Image
          className={styles['figure__img']}
          src={image?.url || placeholder}
          width={image?.width || undefined}
          height={image?.height || undefined}
          alt={model}
          data-testid='product-card-image'
        ></Image>

        {!alwaysShowInfo && (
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
                        className={`${styles['color']} ${styles[colorClass]}`}
                        data-testid={`product-card-color-swatch-${index}`}
                      ></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}

        <div className={styles['card__actions']} data-testid='product-card-actions'>
          <Link
            className={`${styles['actions__item']}`}
            href={'/favorites'}
            data-testid='product-card-favorites'
          >
            <span className={`${styles['actions__icon']} icon ${styles['icon--favorites']}`}></span>
          </Link>
          <Link
            className={`${styles['actions__item']}`}
            href={'/cart'}
            data-testid='product-card-cart'
          >
            <span className={`${styles['actions__icon']} icon ${styles['icon--cart']}`}></span>
          </Link>
        </div>
      </figure>

      <div className={styles['card__info']}>
        <h3 className={styles['info__title']} data-testid='product-card-title'>
          {model}
        </h3>
        {!alwaysShowInfo && (
          <p
            className={`${styles['info__description']} text-secondary`}
            data-testid='product-card-description'
          >
            {description}
          </p>
        )}

        <div className={styles['info__price-row']} data-testid='product-card-price-row'>
          <p
            className={`${styles['info__price']} ${sale ? styles['info__price--discount'] : undefined}`}
            data-testid='product-card-original-price'
          >
            {`$${alwaysShowInfo ? price.toFixed(2) : price}`}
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

        {!alwaysShowInfo && (
          <div className='info__link-container' data-testid='product-card-links'>
            <ButtonLink href={`/products/${id}`} text='Ver producto' />
          </div>
        )}
      </div>
    </article>
  );
}

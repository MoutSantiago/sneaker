'use client';

import { ProductCardProps } from '@/types';
import styles from './VerticalProductCard.module.css';
import colorsStyles from './Colors.module.css';
import Image from 'next/image';
import Link from 'next/link';
import placeholder from '@/public/placeholder.webp';
import ButtonLink from '../buttons/ButtonLink';
import { useAddToCart } from './useAddToCart';
import PromoTag from './PromoTag';
import { getActivePromotion } from '@/lib/promotions';

/**
 * Componente VerticalProductCard que muestra una tarjeta de producto en disposición vertical con imagen, colores, precio y acciones.
 *
 * @component
 * @param {ProductCardProps} props - Props de la tarjeta de producto
 * @param {number} props.id - Identificador único del producto
 * @param {string} props.model - Nombre del modelo del producto
 * @param {string} props.description - Descripción del producto
 * @param {number} props.price - Precio del producto en dólares
 * @param {string} props.image - URL de la imagen del producto (actualmente no se usa, usa import estático)
 * @param {string[]} props.colors - Opciones de color disponibles
 * @param {ProductPromotion} [props.promotion] - Datos de la promoción vigente
 * @param {number} [props.stock] - Cantidad de stock opcional
 * @returns {JSX.Element} Artículo de la tarjeta de producto con figura, colores, precio y enlaces de acción
 */
export default function VerticalProductCard({
  id,
  model,
  description,
  price,
  image,
  colors,
  color,
  promotion,
  type,
  stock,
  variantId,
  inCart: initialInCart,
}: ProductCardProps) {
  const { handleAddToCart, adding, inCart, toast } = useAddToCart(variantId, initialInCart);
  const activePromotion = getActivePromotion(price, promotion ?? {});

  return (
    <article className={`${styles['card__container']} card`}>
      <figure className={styles['card__figure']}>
        <Image
          className={styles['figure__img']}
          src={image ? image.url : placeholder}
          width={image?.width ?? undefined}
          height={image?.height ?? undefined}
          alt={model}
        ></Image>

        <fieldset className={styles['card__colors']} data-testid='product-card-colors'>
          <ul className={styles['color__list']}>
            {colors?.map((color, index) => {
              const colorClass = color === 'grey' ? 'color--gray' : `color--${color}`;
              return (
                <li key={index} data-testid={`product-card-color-${index}`}>
                  <Link
                    href={`/search/${id}?color=${color}`}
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
        {activePromotion && <PromoTag promotion={activePromotion} type={type} compact />}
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
          {activePromotion ? (
            <div className={styles['sale__container']} data-testid='product-card-sale-price'>
              <p className={styles['info__price']} data-testid='product-card-discounted-price'>
                {`$${activePromotion.salePrice.toFixed(2)}`}
              </p>
              <del
                className={styles['info__price--discount']}
                data-testid='product-card-original-price'
              >
                {`$${activePromotion.originalPrice.toFixed(2)}`}
              </del>
            </div>
          ) : (
            <p className={styles['info__price']} data-testid='product-card-original-price'>
              {`$${price}`}
            </p>
          )}
          {stock ? (
            <p
              className={`${styles['info__stock']} text-secondary`}
              data-testid='product-card-stock'
            >{`Stock (${stock})`}</p>
          ) : undefined}
        </div>

        <div className={`${styles['buttons__row']}`}>
          <ButtonLink href={`/search/${id}?color=${color}`} text='Ver producto' />
          {variantId && inCart ? (
            <Link
              className={`${styles['link--cart']} ${styles['link--cart--in-cart']}`}
              href={`/cart`}
              data-testid='product-card-cart'
              aria-label='Ir al carrito'
            >
              <span className={`${styles['actions__icon']} icon ${styles['icon--cart']}`}></span>
            </Link>
          ) : variantId ? (
            <button
              type='button'
              className={styles['link--cart']}
              onClick={handleAddToCart}
              aria-label='Agregar al carrito'
              aria-busy={adding}
              data-testid='product-card-cart'
            >
              <span className={`${styles['actions__icon']} icon ${styles['icon--cart']}`}></span>
            </button>
          ) : (
            <Link className={styles['link--cart']} href={`/cart`}>
              <span className={`${styles['actions__icon']} icon ${styles['icon--cart']}`}></span>
            </Link>
          )}
        </div>
      </div>

      {toast}
    </article>
  );
}

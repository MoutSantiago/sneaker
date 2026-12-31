'use client';

import Image from 'next/image';
import Link from 'next/link';
import styles from './CartItem.module.css';
import placeholder from '@/public/placeholder.webp';
import type { CartItemResponse } from '@/types';
import { formatPrice } from '@/lib/cart';
import type { ActivePromotion } from '@/lib/promotions';

type CartItemProps = {
  item: CartItemResponse;
  name: string;
  detail?: string;
  sizeLabel: string;
  colorLabel: string;
  price: string;
  promotion?: ActivePromotion | null;
  busy: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onDelete: () => void;
  onFavorite: () => void;
};

export default function CartItem({
  item,
  name,
  detail,
  sizeLabel,
  colorLabel,
  price,
  promotion,
  busy,
  onAdd,
  onRemove,
  onDelete,
  onFavorite,
}: CartItemProps) {
  return (
    <article className={styles.item} data-testid='cart-item'>
      <Link
        href={`/search/${item.product_id}?color=${item.color}&size=${item.size}`}
        className={styles.item__imageLink}
      >
        <Image
          className={styles.item__image}
          src={item.image?.url ?? placeholder}
          alt={name}
          width={item.image?.width ?? 145}
          height={item.image?.height ?? 148}
          priority
        />
      </Link>

      <div className={styles.item__info}>
        <Link
          href={`/search/${item.product_id}?color=${item.color}&size=${item.size}`}
          className={styles.item__nameLink}
        >
          <h3 className={styles.item__name} data-testid='cart-item-name'>
            {name}
          </h3>
        </Link>
        {detail && (
          <div className={styles.item__details}>
            <p data-testid='cart-item-detail'>{detail}</p>
          </div>
        )}
        <div className={styles.item__details}>
          <p data-testid='cart-item-size'>Talle: {sizeLabel}</p>
          <p data-testid='cart-item-color'>Color: {colorLabel}</p>
        </div>

        <div className={styles.item__bottom}>
          {promotion ? (
            <p className={styles.item__price} data-testid='cart-item-price'>
              {formatPrice(promotion.salePrice)}
              <del className={styles.item__original}>{price}</del>
              <span className={styles.item__discount}>{`-${promotion.percentage}%`}</span>
            </p>
          ) : (
            <p className={styles.item__price} data-testid='cart-item-price'>
              {price}
            </p>
          )}
          <div className={styles.stepper} data-testid='cart-stepper'>
            <button
              type='button'
              className={styles.step__btn}
              data-testid='cart-decrease'
              disabled={busy}
              onClick={onRemove}
              aria-label='Disminuir cantidad'
            >
              -
            </button>
            <span className={styles.step__qty} data-testid='cart-qty'>
              {item.quantity}
            </span>
            <button
              type='button'
              className={styles.step__btn}
              data-testid='cart-increase'
              disabled={busy || item.quantity >= item.stock}
              onClick={onAdd}
              aria-label='Aumentar cantidad'
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className={styles.item__actions}>
        <button
          type='button'
          className={styles.delete__btn}
          data-testid='cart-delete'
          disabled={busy}
          onClick={onDelete}
          aria-label='Eliminar producto'
        >
          x
        </button>
        <button
          type='button'
          className={styles.favorite__btn}
          data-testid='cart-favorite'
          onClick={onFavorite}
          aria-label='Agregar a favoritos'
        >
          <span className={styles['icon--favorite']}></span>
        </button>
      </div>
    </article>
  );
}

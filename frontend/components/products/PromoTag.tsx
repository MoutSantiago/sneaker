import styles from './PromoTag.module.css';
import ProductTypeIcon from './ProductTypeIcon';
import type { PromoTagProps } from '@/types';

/**
 * Etiqueta colgante que anuncia una promoción sobre la foto del producto.
 *
 * @param props - Props del componente.
 * @param props.promotion - Promoción ya validada.
 * @returns La etiqueta con porcentaje, precio original y precio final.
 */
export default function PromoTag({ promotion, type, compact }: PromoTagProps) {
  const { originalPrice, salePrice, percentage } = promotion;

  return (
    <div className={styles['tag']} data-testid='promo-tag'>
      <div className={styles['tag__body']}>
        <span className={styles['tag__hole']} aria-hidden='true'></span>
        {type && (
          <span className={styles['tag__icon']}>
            <ProductTypeIcon type={type} />
          </span>
        )}
        <strong className={styles['tag__percentage']} data-testid='product-card-sale-badge'>
          {`-${percentage}%`}
        </strong>
        {!compact && originalPrice !== undefined && salePrice !== undefined && (
          <span className={styles['tag__prices']}>
            <del className={styles['tag__original']}>{`$${originalPrice.toFixed(2)}`}</del>
            <span className={styles['tag__sale']}>{`$${salePrice.toFixed(2)}`}</span>
          </span>
        )}
      </div>
    </div>
  );
}

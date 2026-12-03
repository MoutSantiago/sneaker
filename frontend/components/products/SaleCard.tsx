import Image from 'next/image';
import Link from 'next/link';
import styles from './SaleCard.module.css';
import placeholder from '@/public/placeholder.webp';

import type { SaleCardProps } from '@/types';

/**
 * Componente SaleCard que muestra una oferta promocional con imagen, título, porcentaje y descripción.
 *
 * @component
 * @param {SaleCardProps} props - Props de la tarjeta de oferta
 * @param {number} props.id - Identificador único de la oferta
 * @param {string} props.title - Título de la oferta
 * @param {number} props.percentage - Porcentaje de descuento
 * @param {string} props.description - Descripción de la oferta
 * @param {string} props.image - URL de la imagen de la oferta (actualmente no se usa, usa import estático)
 * @returns {JSX.Element} Artículo de la tarjeta de oferta con enlace, figura y sección de info
 */
export default function SaleCard({ id, title, percentage, description, image }: SaleCardProps) {
  void image;
  return (
    <article
      className={`${styles['card__container']} card card--column card--lift`}
      data-testid='sale-card'
    >
      <Link href={`/product/${id}`} data-testid='sale-card-link'>
        <figure className={styles['sale__figure']} data-testid='sale-card-figure'>
          <Image
            className={styles['sale__image']}
            src={placeholder}
            alt={description}
            data-testid='sale-card-image'
          ></Image>
        </figure>

        <div className={styles['sale__info']} data-testid='sale-card-info'>
          <h3 className={styles['sale__title']} data-testid='sale-card-title'>
            {title}
          </h3>
          <p
            className={styles['sale__percentage']}
            data-testid='sale-card-percentage'
          >{`(${percentage}% OFF)`}</p>
          <p
            className={`${styles['sale__description']} text-secondary`}
            data-testid='sale-card-description'
          >
            {description}
          </p>
        </div>
      </Link>
    </article>
  );
}

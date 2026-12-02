import Link from 'next/link';
import Image from 'next/image';
import { ComboCardProps } from '@/types';
import styles from './ComboCard.module.css';
import placeholder from '@/public/placeholder.webp';

/**
 * Componente ComboCard que muestra un combo de productos con múltiples imágenes, título, precio y descripción.
 *
 * @component
 * @param {ComboCardProps} props - Props de la tarjeta de combo
 * @param {number} props.id - Identificador único del combo
 * @param {string} props.title - Título del combo
 * @param {number} props.price - Precio del combo en dólares
 * @param {string} props.description - Descripción del combo
 * @param {string[]} props.images - Array de URLs de imágenes del combo (actualmente no se usa, usa import estático)
 * @returns {JSX.Element} Artículo de la tarjeta de combo con enlace, figura de imágenes y sección de info
 */
export default function ComboCard({ id, title, price, description, images }: ComboCardProps) {
  void images;
  return (
    <article className={`${styles.combo} card card--lift`} data-testid='combo-card'>
      <Link href={`/product/${id}`} data-testid='combo-card-link'>
        <figure className={styles['combo__images']} data-testid='combo-card-images'>
          <Image
            className={styles['combo__image']}
            src={placeholder}
            alt='Img 1'
            data-testid='combo-card-image-0'
          ></Image>
          <Image
            className={styles['combo__image']}
            src={placeholder}
            alt='Img 2'
            data-testid='combo-card-image-1'
          ></Image>
          <Image
            className={styles['combo__image']}
            src={placeholder}
            alt='Img 3'
            data-testid='combo-card-image-2'
          ></Image>
        </figure>

        <div className={styles['combo__info']} data-testid='combo-card-info'>
          <h3 className={styles['combo__title']} data-testid='combo-card-title'>
            {title}
          </h3>
          <p className={styles['combo__price']} data-testid='combo-card-price'>{`$${price}`}</p>
          <p
            className={`${styles['combo__description']} text-secondary`}
            data-testid='combo-card-description'
          >
            {description}
          </p>
        </div>
      </Link>
    </article>
  );
}

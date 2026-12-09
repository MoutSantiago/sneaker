import Image from 'next/image';
import Link from 'next/link';
import styles from './UsageCard.module.css';
import placeholder from '@/public/placeholder.webp';
import { UsageCardProps } from '@/types';

/**
 * Componente UsageCard que muestra un ejemplo de uso de producto con imagen y título.
 *
 * @component
 * @param {UsageCardProps} props - Props de la tarjeta de uso
 * @param {number} props.id - Identificador único de la tarjeta de uso
 * @param {string} props.title - Título de la tarjeta de uso
 * @param {string} props.image - URL de la imagen de la tarjeta de uso (actualmente no se usa, usa import estático)
 * @returns {JSX.Element} Artículo de la tarjeta de uso con enlace, imagen y título
 */
export default function UsageCard({ id, title, image }: UsageCardProps) {
  return (
    <article className={styles.usage} data-testid='usage-card'>
      <Link href={`/search?usage=${title.toLowerCase()}`} data-testid='usage-card-link'>
        <Image
          className={styles['usage__image']}
          src={image?.url || placeholder}
          width={image?.width || undefined}
          height={image?.height || undefined}
          alt={title}
          priority
          data-testid='usage-card-image'
        ></Image>
        <h3 className={styles['usage__title']} data-testid='usage-card-title'>
          {title}
        </h3>
      </Link>
    </article>
  );
}

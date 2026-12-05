import { ReviewProps } from '@/types';
import styles from './Review.module.css';

/**
 * Componente Review que muestra una reseña de producto con calificación por estrellas, fecha, usuario y texto.
 *
 * @component
 * @param {ReviewProps} props - Props de la reseña
 * @param {string} props.name - Nombre del usuario que escribió la reseña
 * @param {string} props.text - Texto de la reseña
 * @param {Date} props.date - Fecha de la reseña
 * @param {number} props.stars - Calificación en estrellas (1 a 5)
 * @returns {JSX.Element} Artículo de reseña con estrellas, fecha, nombre de usuario y texto
 */

function dateToString(date: Date) {
  const yyyy = date.getFullYear();
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');

  return dd + '/' + mm + '/' + yyyy;
}

export default function Review({ name, text, date, stars }: ReviewProps) {
  const starsElements = [];
  for (let i = 1; i <= 5; i++) {
    starsElements.push(
      <span
        key={i}
        className={`icon ${styles['star']} ${stars >= i ? styles['star--fill'] : undefined}`}
      ></span>,
    );
  }

  return (
    <article className={styles['review']}>
      <div className={styles['review__header']}>
        <div className={styles['review__stars']}>{starsElements}</div>
        <span className={styles['review__date']}>{dateToString(date)}</span>
      </div>

      <h3 className={styles['review__user']}>{name}</h3>
      <p className={styles['review__text']}>{text}</p>
    </article>
  );
}

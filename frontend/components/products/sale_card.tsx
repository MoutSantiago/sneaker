import Image from 'next/image';
import Link from 'next/link';
import styles from './sale_card.module.css';
import img from './images.png';

import type { SaleCardProps } from '@/types';

export default function SaleCard({ id, title, percentage, description, image }: SaleCardProps) {
  return (
    <article className={styles['card__container']}>
      <Link href={`/product/${id}`}>
        <figure className={styles['sale__figure']}>
          <Image className={styles['sale__image']} src={img} alt={description}></Image>
        </figure>

        <div className={styles['sale__info']}>
          <h3 className={styles['sale__title']}>{title}</h3>
          <p className={styles['sale__percentage']}>{`(${percentage}% OFF)`}</p>
          <p className={styles['sale__description']}>{description}</p>
        </div>
      </Link>
    </article>
  );
}

import Link from 'next/link';
import Image from 'next/image';
import { ComboCardProps } from '@/types';
import styles from './combo_card.module.css';
import img from './images.png';

export default function ComboCard({ id, title, price, description, images }: ComboCardProps) {
  return (
    <article className={styles.combo}>
      <Link href={`/product/${id}`}>
        <figure className={styles['combo__images']}>
          <Image className={styles['combo__image']} src={img} alt='Img 1'></Image>
          <Image className={styles['combo__image']} src={img} alt='Img 2'></Image>
          <Image className={styles['combo__image']} src={img} alt='Img 3'></Image>
        </figure>

        <div className={styles['combo__info']}>
          <h3 className={styles['combo__title']}>{title}</h3>
          <p className={styles['combo__price']}>{`$${price}`}</p>
          <p className={styles['combo__description']}>{description}</p>
        </div>
      </Link>
    </article>
  );
}

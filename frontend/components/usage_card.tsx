import Image from 'next/image';
import Link from 'next/link';
import styles from './usage_card.module.css';
import img from './products/images.png';
import { UsageCardProps } from '@/types';

export default function UsageCard({ id, title, image }: UsageCardProps) {
  return (
    <article className={styles.usage}>
      <Link href={`/product/${id}`}>
        <Image className={styles['usage__image']} src={img} alt={title} fill priority></Image>
        <h3 className={styles['usage__title']}>{title}</h3>
      </Link>
    </article>
  );
}

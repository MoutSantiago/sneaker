import { ButtonLinkProps } from '@/types';
import styles from './button.module.css';
import Link from 'next/link';

export default function ButtonLink({ href, text }: ButtonLinkProps) {
  return (
    <Link className={styles['button_link']} href={href}>
      {text}
      <span className={`icon ${styles['icon--arrow']}`}></span>
    </Link>
  );
}

'use client';

import { ButtonLinkProps } from '@/types';
import styles from './Button.module.css';
import { useRouter } from 'next/navigation';

export default function ButtonLink({ href, text }: ButtonLinkProps) {
  const router = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    router.push(href);
  };

  return (
    <a
      className={styles['button_link']}
      href={href}
      onClick={handleClick}
    >
      {text}
      <span className={`icon ${styles['icon--arrow']}`}></span>
    </a>
  );
}

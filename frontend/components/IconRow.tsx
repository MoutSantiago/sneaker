'use client';

import { useRouter } from 'next/navigation';
import { AuthButtons } from './AuthButtons';
import styles from './Header.module.css';

export interface IconRowProps {
  onProfileToggle: () => void;
}

export function IconRow({ onProfileToggle }: IconRowProps) {
  const router = useRouter();

  return (
    <>
      <li>
        <span
          className={`icon icon--primary ${styles['icon--assistant']}`}
          data-testid='icon-assistant'
        ></span>
      </li>
      <li>
        <span
          className={`icon icon--primary ${styles['icon--favorites']}`}
          data-testid='icon-favorites'
        ></span>
      </li>
      <li>
        <span
          className={`icon icon--primary ${styles['icon--cart']}`}
          data-testid='icon-cart'
          onClick={() => router.push('/cart')}
        ></span>
      </li>
      <AuthButtons onProfileToggle={onProfileToggle} />
    </>
  );
}

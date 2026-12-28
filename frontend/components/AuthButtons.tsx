'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import styles from './Header.module.css';

export interface AuthButtonsProps {
  onProfileToggle: () => void;
}

/**
 * Botón de perfil del header.
 * Si no hay token de acceso, redirige a /login. De lo contrario delega a
 * onProfileToggle para que el padre abra el modal de perfil.
 */
export function AuthButtons({ onProfileToggle }: AuthButtonsProps) {
  const router = useRouter();

  const handleOpenProfile = useCallback(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.push('/login');
      return;
    }
    onProfileToggle();
  }, [router, onProfileToggle]);

  return (
    <li>
      <button
        type='button'
        className={styles['header--icon-button']}
        onClick={handleOpenProfile}
        aria-label='Abrir perfil'
        aria-haspopup='dialog'
        data-testid='icon-profile'
      >
        <span className={`icon icon--primary ${styles['icon--profile']}`}></span>
      </button>
    </li>
  );
}

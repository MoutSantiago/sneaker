'use client';

import { useRouter } from 'next/navigation';
import { AuthButtons } from './AuthButtons';
import styles from './Header.module.css';

export interface IconRowProps {
  onProfileToggle: () => void;
}

/**
 * Fila de iconos de acción del header: asistente, favoritos, carrito y perfil.
 * El botón de perfil se delega en AuthButtons (redirect a /login sin token).
 * El carrito redirige a /cart.
 */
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

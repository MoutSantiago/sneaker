'use client';

import { AuthButtons } from './AuthButtons';
import styles from './Header.module.css';

export interface IconRowProps {
  onProfileToggle: () => void;
}

/**
 * Fila de iconos de acción del header: asistente, favoritos, carrito y perfil.
 * El botón de perfil se delega en AuthButtons (redirect a /login sin token).
 */
export function IconRow({ onProfileToggle }: IconRowProps) {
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
        ></span>
      </li>
      <AuthButtons onProfileToggle={onProfileToggle} />
    </>
  );
}

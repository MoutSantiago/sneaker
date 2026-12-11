'use client';

import { ProfileProps } from '@/types';
import styles from './Profile.module.css';

/**
 * Modal de perfil de usuario.
 * Muestra nombre, correo y accesos rápidos a carrito, direcciones, historial,
 * favoritos y cierre de sesión. Solo se renderiza cuando está activo.
 *
 * @component
 * @param {ProfileProps} props - Props del modal de perfil
 * @returns {JSX.Element} Modal de perfil o undefined si no está activo
 */
export default function Profile({
  isActive,
  name,
  email,
  onClose,
  offsets = { top: 0, bottom: 0 },
}: ProfileProps) {
  if (!isActive) return undefined;

  return (
    <div
      className={styles['modal__background']}
      onClick={onClose}
      style={{ top: offsets.top, bottom: offsets.bottom }}
    >
      <article className={styles['profile']} onClick={(e) => e.stopPropagation()}>
        <ul className={styles['profile__items']}>
          <li>
            <span className={`${styles['item']} ${styles['item--name']}`}>{name}</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--mail']}`}>{email}</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--cart']}`}>Carrito</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--address']}`}>Direcciones</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--history']}`}>Historial</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--favorites']}`}>Favoritos</span>
          </li>
        </ul>
        <button className={styles['close-session']}>Cerrar sesión</button>
      </article>
    </div>
  );
}

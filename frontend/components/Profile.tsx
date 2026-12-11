'use client';

import styles from './Profile.module.css';

export default function Profile({
  isActive = true,
  onClose,
  offsets = { top: 0, bottom: 0 },
}: {
  isActive?: boolean;
  onClose?: () => void;
  offsets?: { top: number; bottom: number };
}) {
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
            <span className={`${styles['item']} ${styles['item--name']}`}>Nombre</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--mail']}`}>Correo</span>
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

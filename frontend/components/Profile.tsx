'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ProfileProps } from '@/types';
import styles from './Profile.module.css';
import { apiPrivate, clearAuthTokens } from '@/lib/axios/private';

/**
 * Modal de perfil de usuario.
 * Muestra nombre, correo y accesos rápidos a carrito, direcciones, historial,
 * favoritos y cierre de sesión.
 *
 * El componente gestiona internamente sus animaciones:
 * - Al activarse (isActive = true) aplica fade-in al fondo y al panel.
 * - Al desactivarse (isActive = false) aplica fade-out durante 300 ms y solo
 *   entonces se desmonta, para que la animación de salida se vea.
 *
 * @component
 * @param {ProfileProps} props - Props del modal de perfil
 * @returns {JSX.Element} Modal de perfil o undefined si no debe renderizarse
 */
export default function Profile({
  isActive,
  name,
  email,
  onClose,
  onLogout,
  offsets = { top: 0, bottom: 0 },
}: ProfileProps & { onLogout?: () => void }) {
  const [isExiting, setIsExiting] = useState(false);
  const [shouldRender, setShouldRender] = useState(isActive);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTransition = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (isActive) {
      setShouldRender(true);
      setIsExiting(false);
    } else if (shouldRender) {
      setIsExiting(true);
      timerRef.current = setTimeout(() => {
        setShouldRender(false);
        setIsExiting(false);
        timerRef.current = null;
      }, 300);
    }
  }, [isActive, shouldRender]);

  const handleLogout = async () => {
    try {
      await apiPrivate.post('/auth/logout');
    } catch (error) {
      // Se limpia la sesión localmente aunque el back falle, pero se registra
      // el error para saber si la revocación del refresh token no se ejecutó.
      console.error('Error al cerrar sesión en el backend:', error);
    }
    clearAuthTokens();
    onClose?.();
    onLogout?.();
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    handleTransition();
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [handleTransition]);

  if (!shouldRender) return undefined;

  const backgroundClass = `${styles['modal__background']} ${
    isExiting ? styles['fade-out-background'] : styles['fade-in-background']
  }`;
  const profileClass = `${styles['profile']} ${
    isExiting ? styles['fade-out-profile'] : styles['fade-in-profile']
  }`;

  return (
    <div
      className={backgroundClass}
      onClick={onClose}
      style={{ top: offsets.top, bottom: offsets.bottom }}
    >
      <article className={profileClass} onClick={(e) => e.stopPropagation()}>
        <ul className={styles['profile__items']}>
          <li>
            <span className={`${styles['item']} ${styles['item--name']}`}>{name}</span>
          </li>
          <li>
            <span className={`${styles['item']} ${styles['item--mail']}`}>{email}</span>
          </li>
          <li>
            <Link href='/cart'>
              <span className={`${styles['item']} ${styles['item--cart']}`}>Carrito</span>
            </Link>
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
        <button className={styles['close-session']} onClick={handleLogout}>
          Cerrar sesión
        </button>
      </article>
    </div>
  );
}

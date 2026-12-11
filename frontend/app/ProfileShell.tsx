'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useModalStore, setModalOffsets } from '@/app/lib/modal-store';
import Profile from '@/components/Profile';

/**
 * Componente cliente que renderiza el modal de perfil.
 * Lee el estado del modal desde el store global (app/lib/modal-store.ts)
 * para no recibir props cambiantes de un padre Server Component.
 * Mide las alturas del header y footer para ajustar el fondo del modal.
 *
 * @returns {JSX.Element} El modal de perfil o null si no está visible.
 */
export default function ProfileShell() {
  const { state, offsets, toggle } = useModalStore();
  const isVisible = state !== 'closed';
  const headerRef = useRef<HTMLHeadingElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  const measure = useCallback(() => {
    const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 0;

    let bottom = 0;
    const footerRect = footerRef.current?.getBoundingClientRect();
    if (footerRect && footerRect.top < window.innerHeight && footerRect.bottom > 0) {
      bottom = window.innerHeight - footerRect.top;
    }

    setModalOffsets(headerHeight, bottom);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [measure]);

  if (!isVisible) return null;

  return (
    <Profile
      name='Santiago'
      email='santiagomout5@gmail.com'
      isActive={isVisible}
      offsets={offsets}
      state={state}
      onClose={toggle}
    />
  );
}

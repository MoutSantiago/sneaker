'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Profile from '@/components/Profile';

// Rutas que se muestran solas, sin header ni footer.
// '/auth' cubre el callback de Google: ajustalo si tu ruta es otra.
const STANDALONE_ROUTES = ['/login', '/auth'];

/**
 * Contenedor de layout principal.
 * Combina Header, Footer y el modal de perfil. Mide las alturas del header
 * y del footer para posicionar el fondo del modal.
 * En las rutas de autenticación renderiza solo el contenido.
 *
 * @param {React.ReactNode} children - Contenido de la página
 * @returns {JSX.Element} Shell con header, contenido y footer
 */
export default function ModalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone = STANDALONE_ROUTES.some((route) => pathname.startsWith(route));

  const [profileModal, setProfileModal] = useState(false);
  const [offsets, setOffsets] = useState({ top: 0, bottom: 0 });
  const headerRef = useRef<HTMLHeadingElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  const measure = useCallback(() => {
    const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 0;

    let bottom = 0;
    const footerRect = footerRef.current?.getBoundingClientRect();
    if (footerRect && footerRect.top < window.innerHeight && footerRect.bottom > 0) {
      // El footer está (total o parcialmente) visible en el viewport.
      // El fondo del modal termina justo donde empieza el footer.
      bottom = window.innerHeight - footerRect.top;
    }

    setOffsets({ top: headerHeight, bottom });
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

  const toggleProfile = () => setProfileModal((prev) => !prev);

  if (isStandalone) return <>{children}</>;

  return (
    <>
      <Header ref={headerRef} onProfileToggle={toggleProfile} />
      <div style={{ position: 'relative' }}>
        {children}
        <Profile
          name='Santiago'
          email='santiagomout5@gmail.com'
          isActive={profileModal}
          onClose={toggleProfile}
          offsets={offsets}
        />
      </div>
      <Footer ref={footerRef} />
    </>
  );
}

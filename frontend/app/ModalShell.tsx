'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { apiPrivate } from '@/lib/axios/private';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Profile from '@/components/Profile';

// Rutas que se muestran solas, sin header ni footer.
// '/auth' cubre el callback de Google: ajustalo si tu ruta es otra.
const STANDALONE_ROUTES = ['/login', '/auth'];

type User = {
  id: number;
  email: string;
  name: string;
  admin: boolean;
};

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
  const [user, setUser] = useState<User | null>(null);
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
    const loadUser = async () => {
      if (isStandalone) return;
      try {
        const { data } = await apiPrivate.get<User>('/auth/me');
        setUser(data);
      } catch {
        // No hay sesión activa o el token expiró. No rompe el shell.
        setUser(null);
      }
    };

    loadUser();
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [isStandalone, measure]);

  const toggleProfile = () => setProfileModal((prev) => !prev);
  const handleLogout = () => {
    setUser(null);
    setProfileModal(false);
  };

  if (isStandalone) return <>{children}</>;

  return (
    <>
      <Header ref={headerRef} onProfileToggle={toggleProfile} />
      <div style={{ position: 'relative' }}>
        {children}
        <Profile
          name={user?.name ?? 'Usuario'}
          email={user?.email ?? ''}
          isActive={profileModal}
          onClose={toggleProfile}
          onLogout={handleLogout}
          offsets={offsets}
        />
      </div>
      <Footer ref={footerRef} />
    </>
  );
}

'use client';

import { ButtonLinkProps } from '@/types';
import styles from './Button.module.css';
import { useRouter } from 'next/navigation';

/**
 * Componente ButtonLink que renderiza un enlace con estilo de botón que navega usando el router de Next.js.
 *
 * @component
 * @param {ButtonLinkProps} props - Props del botón enlace
 * @param {string} props.href - URL o ruta de destino del enlace
 * @param {string} props.text - Texto a mostrar dentro del botón enlace
 * @returns {JSX.Element} Enlace con estilo de botón e icono de flecha
 */
export default function ButtonLink({ href, text }: ButtonLinkProps) {
  const router = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    router.push(href);
  };

  return (
    <a
      className={styles['button_link']}
      href={href}
      onClick={handleClick}
    >
      {text}
      <span className={`icon ${styles['icon--arrow']}`}></span>
    </a>
  );
}

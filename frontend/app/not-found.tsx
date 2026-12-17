import Image from 'next/image';
import Title from '@/components/Title';
import trippedSneaker from '@/public/tripped-sneaker.svg';
import styles from './not-found.module.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Página no encontrada | Sneaker',
};

/**
 * Página 404 personalizada de la aplicación.
 * Next.js la muestra automáticamente cuando la URL no coincide con ninguna ruta.
 * Se renderiza dentro del layout raíz, por eso el header y el footer aparecen solos.
 *
 * @returns {JSX.Element} Ilustración, código 404 y mensaje para el usuario
 */
export default function NotFound() {
  return (
    <main className={styles['not-found']}>
      <Image
        className={styles['not-found__image']}
        src={trippedSneaker}
        alt='Zapatilla tropezada con los cordones desatados'
        priority
      />
      <h1 className={styles['not-found__code']}>404</h1>
      <Title
        title='Página no encontrada'
        subtitle='Acá nos tropezamos. Revisá que la dirección esté bien escrita o seguí navegando desde el menú.'
      />
    </main>
  );
}

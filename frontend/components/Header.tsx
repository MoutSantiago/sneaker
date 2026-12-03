import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import styles from './Header.module.css';
import Link from 'next/link';

/**
 * Componente Header que muestra el logo del sitio y menús de navegación.
 *
 * @component
 * @returns {JSX.Element} Elemento header con logo, enlaces de categorías y navegación de iconos
 */
export default function Header() {
  return (
    <header className={styles.header} data-testid='header'>
      <Link href={'/'}>
        <Image
          className={styles['header--icon']}
          src={logo}
          alt='Logo de sneaker'
          data-testid='header-logo'
        ></Image>
      </Link>
      <ul
        className={`${styles['header__list']} ${styles['list--filter']}`}
        data-testid='header-categories'
      >
        <li>Categorias</li>
        <li>Marcas</li>
        <li>Variantes</li>
      </ul>
      <ul
        className={`${styles['header__list']} ${styles['list--icons']}`}
        data-testid='header-icons'
      >
        <li>
          <span
            className={`icon icon--primary ${styles['icon--search']}`}
            data-testid='icon-search'
          ></span>
        </li>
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
        <li>
          <span
            className={`icon icon--primary ${styles['icon--profile']}`}
            data-testid='icon-profile'
          ></span>
        </li>
      </ul>
    </header>
  );
}

import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import styles from './header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <Image className={styles['header--icon']} src={logo} alt='Logo de sneaker'></Image>
      <ul className={`${styles['header__list']} ${styles['list--filter']}`}>
        <li>Categorias</li>
        <li>Marcas</li>
        <li>Variantes</li>
      </ul>
      <ul className={`${styles['header__list']} ${styles['list--icons']}`}>
        <li>
          <span className={`${styles['header__icon']} ${styles['icon--search']}`}></span>
        </li>
        <li>
          <span className={`${styles['header__icon']} ${styles['icon--assistant']}`}></span>
        </li>
        <li>
          <span className={`${styles['header__icon']} ${styles['icon--favorites']}`}></span>
        </li>
        <li>
          <span className={`${styles['header__icon']} ${styles['icon--cart']}`}></span>
        </li>
        <li>
          <span className={`${styles['header__icon']} ${styles['icon--profile']}`}></span>
        </li>
      </ul>
    </header>
  );
}

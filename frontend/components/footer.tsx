import Image from 'next/image';
import Link from 'next/link';
import styles from './footer.module.css';
import logo from '@/public/sneaker_logo_footer.svg';

export default function Header() {
  return (
    <footer className={styles.footer}>
      <section className={`${styles['footer__section']}`}>
        <h3 className={styles.title}>Secciones</h3>
        <nav>
          <ul className={`${styles['footer__list']}`}>
            <li>
              <Link className={styles.link} href={'/'}>
                Home
              </Link>
            </li>
            <li>
              <Link className={styles.link} href={'/products'}>
                Productos
              </Link>
            </li>
            <li>
              <Link className={styles.link} href={'/cart'}>
                Carrito
              </Link>
            </li>
          </ul>
        </nav>
      </section>
      <section className={styles['footer__section']}>
        <Image src={logo} alt='Sneaker logo'></Image>
        <span className={styles.copyright}>Sneaker @ 2026. Todos los derechos reservados.</span>
      </section>
      <section className={`${styles['footer__section']}`}>
        <h3 className={styles.title}>Contacto</h3>
        <ul className={`${styles['footer__list']}`}>
          <li>
            Tel: <span className={styles.selectable}>+54 3442-000000</span>
          </li>
          <li>
            Correo: <span className={styles.selectable}>correo@gmail.com</span>
          </li>
        </ul>
        <ul className={`${styles['footer__list']} ${styles['list--icons']}`}>
          <li>
            <a
              href='https://www.youtube.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`${styles['footer__icon']} ${styles['icon--youtube']}`}
            ></a>
          </li>
          <li>
            <a
              href='https://www.facebook.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`${styles['footer__icon']} ${styles['icon--facebook']}`}
            ></a>
          </li>
          <li>
            <a
              href='https://www.x.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`${styles['footer__icon']} ${styles['icon--twitter']}`}
            ></a>
          </li>
          <li>
            <a
              href='https://www.instagram.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`${styles['footer__icon']} ${styles['icon--instagram']}`}
            ></a>
          </li>
          <li>
            <a
              href='https://www.linkedin.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`${styles['footer__icon']} ${styles['icon--linkedin']}`}
            ></a>
          </li>
        </ul>
      </section>
    </footer>
  );
}

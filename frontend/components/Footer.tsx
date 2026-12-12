import { forwardRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import styles from './Footer.module.css';
import logo from '@/public/sneaker_logo_footer.svg';

/**
 * Componente Footer con enlaces de navegación, logo, información de contacto e iconos de redes sociales.
 *
 * @component
 * @returns {JSX.Element} Elemento footer con secciones para navegación, marca y contacto
 */
function Footer(_, ref: React.ForwardedRef<HTMLFooterElement>) {
  return (
    <footer ref={ref} className={styles.footer} data-testid='footer'>
      <section className={`${styles['footer__section']}`} data-testid='footer-sections'>
        <h3 className={styles.title}>Secciones</h3>
        <nav>
          <ul className={`${styles['footer__list']}`}>
            <li>
              <Link className={styles.link} href={'/'} data-testid='footer-link-home'>
                Home
              </Link>
            </li>
            <li>
              <Link className={styles.link} href={'/products'} data-testid='footer-link-products'>
                Productos
              </Link>
            </li>
            <li>
              <Link className={styles.link} href={'/cart'} data-testid='footer-link-cart'>
                Carrito
              </Link>
            </li>
          </ul>
        </nav>
      </section>
      <section className={styles['footer__section']} data-testid='footer-brand'>
        <Image src={logo} alt='Sneaker logo' data-testid='footer-logo'></Image>
        <span className={styles.copyright} data-testid='footer-copyright'>
          Sneaker @ 2026. Todos los derechos reservados.
        </span>
      </section>
      <section className={`${styles['footer__section']}`} data-testid='footer-contact'>
        <h3 className={styles.title}>Contacto</h3>
        <ul className={`${styles['footer__list']}`}>
          <li>
            Tel:{' '}
            <span className={styles.selectable} data-testid='footer-phone'>
              +54 3442-000000
            </span>
          </li>
          <li>
            Correo:{' '}
            <span className={styles.selectable} data-testid='footer-email'>
              correo@gmail.com
            </span>
          </li>
        </ul>
        <ul
          className={`${styles['footer__list']} ${styles['list--icons']}`}
          data-testid='footer-social'
        >
          <li>
            <a
              href='https://www.youtube.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`icon icon--light ${styles['icon--youtube']}`}
              data-testid='social-youtube'
            ></a>
          </li>
          <li>
            <a
              href='https://www.facebook.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`icon icon--light ${styles['icon--facebook']}`}
              data-testid='social-facebook'
            ></a>
          </li>
          <li>
            <a
              href='https://www.x.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`icon icon--light ${styles['icon--twitter']}`}
              data-testid='social-twitter'
            ></a>
          </li>
          <li>
            <a
              href='https://www.instagram.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`icon icon--light ${styles['icon--instagram']}`}
              data-testid='social-instagram'
            ></a>
          </li>
          <li>
            <a
              href='https://www.linkedin.com'
              target='_blank'
              rel='noopener noreferrer'
              className={`icon icon--light ${styles['icon--linkedin']}`}
              data-testid='social-linkedin'
            ></a>
          </li>
        </ul>
      </section>
    </footer>
  );
}

const FooterWithRef = forwardRef(Footer);
export default FooterWithRef;

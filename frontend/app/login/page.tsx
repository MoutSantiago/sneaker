'use client';

import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import googleIcon from '@/public/google.svg';
import styles from './Login.module.css';

export default function LoginPage() {
  const handleGoogleLogin = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3005';
    window.location.href = `${apiUrl}/auth/google`;
  };

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <Image
          className={styles.logo}
          src={logo}
          alt='Logo de Sneaker'
          width={140}
          height={99}
        />
        <h1 className={styles.title}>TU ESTILO. TU PASO.</h1>
      </div>

      <div className={styles.container}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
          <h2 className={styles.formTitle}>Iniciar sesión</h2>
          <p className={styles.formSubtitle}>
            Inicia sesión o crea una cuenta
          </p>

          <button
            type='button'
            className={styles.googleButton}
            onClick={handleGoogleLogin}
            aria-label='Continuar con Google'
          >
            <Image
              src={googleIcon}
              alt='Logo de Google'
              width={32}
              height={32}
              className={styles.googleIcon}
              priority
            />
            <span className={styles.googleText}>Continuar con Google</span>
          </button>

          <div className={styles.result} data-testid='login-result'></div>
        </form>
      </div>
    </main>
  );
}

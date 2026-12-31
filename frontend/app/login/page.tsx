'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import googleIcon from '@/public/google.svg';
import loginImage from '@/public/login-sneaker-banner.svg';
import styles from './Login.module.css';

// [TODO #182] Inicio de sesión con email desactivado temporalmente.
// const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function LoginPage() {
  const router = useRouter();
  // const [email, setEmail] = useState('');
  // const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const t = localStorage.getItem('access_token');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(t);
    if (t) {
      router.push('/');
    }
  }, [router]);

  if (token === undefined) return null;
  if (token) return null;

  // [TODO #182] Inicio de sesión con email desactivado temporalmente.
  // const isValidEmail = (value: string) => EMAIL_REGEX.test(value.trim());

  // const handleSend = () => {
  //   const trimmed = email.trim();
  //   if (!trimmed) {
  //     setResult({ type: 'error', message: 'Ingresá tu correo electrónico.' });
  //     return;
  //   }
  //   if (!isValidEmail(trimmed)) {
  //     setResult({ type: 'error', message: 'Ingresá un correo electrónico válido.' });
  //     return;
  //   }
  //   setResult(null);
  //   router.push(`/auth?email=${encodeURIComponent(trimmed)}`);
  // };

  // const handleKeyDown = (e: React.KeyboardEvent) => {
  //   if (e.key === 'Enter') {
  //     handleSend();
  //   }
  // };

  const handleGoogleLogin = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3005';
    window.location.assign(apiUrl + '/auth/google');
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
          priority
        />
        <h1 className={styles.title}>TU ESTILO. TU PASO.</h1>
      </div>

      <div className={styles.container}>
        <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
          <h2 className={styles.formTitle}>Iniciar sesión</h2>
          <p className={styles.formSubtitle}>Iniciá sesión o creá una cuenta</p>

          <button
            type='button'
            className={styles.googleButton}
            onClick={handleGoogleLogin}
            aria-label='Continuar con Google'
          >
            <Image
              src={googleIcon}
              alt=''
              width={32}
              height={32}
              className={styles.googleIcon}
              priority
            />
            <span className={styles.googleText}>Continuar con Google</span>
          </button>

          {/* [TODO #182] Inicio de sesión con email desactivado temporalmente.
          <div className={styles.divider} role='separator'>
            <span>o</span>
          </div>

          <div className={styles.emailField}>
            <input
              type='email'
              className={styles.emailInput}
              placeholder='Correo Electronico'
              aria-label='Correo electrónico'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete='email'
            />
            <button
              type='button'
              className={styles.sendButton}
              onClick={handleSend}
              aria-label='Enviar'
            >
              <svg
                width='25'
                height='23'
                viewBox='0 0 25 23'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
                aria-hidden='true'
              >
                <path
                  d='M23.1698 11.5029C23.1698 11.6134 23.1384 11.7216 23.0793 11.815C23.0202 11.9083 22.9358 11.983 22.8359 12.0302L1.83588 21.9469C1.73099 21.9977 1.61323 22.0159 1.49791 21.9989C1.38258 21.9819 1.27503 21.9307 1.18922 21.8518C1.10341 21.7729 1.04331 21.67 1.01674 21.5565C0.990162 21.443 0.998341 21.3242 1.04021 21.2154L4.35588 12.3172C4.5515 11.792 4.5515 11.2138 4.35588 10.6886L1.03904 1.79039C0.996962 1.68147 0.988675 1.5624 1.01526 1.44871C1.04185 1.33501 1.10208 1.23196 1.18809 1.153C1.27411 1.07404 1.38192 1.02282 1.49747 1.00604C1.61302 0.989249 1.73095 1.00767 1.83588 1.05889L22.8359 10.9756C22.9358 11.0228 23.0202 11.0974 23.0793 11.1908C23.1384 11.2842 23.1698 11.3924 23.1698 11.5029ZM23.1698 11.5029H4.50288'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </button>
          </div>

          {result && (
            <div className={styles.result} data-testid='login-result' role='alert'>
              <p
                className={
                  result.type === 'error' ? styles['result--error'] : styles['result--success']
                }
              >
                {result.message}
              </p>
            </div>
          )}
          */}
        </form>

        <div className={styles.imageWrapper}>
          <Image
            src={loginImage}
            alt='Zapatillas deportivas sobre arena'
            className={styles.image}
            width={230}
            height={278}
            priority
          />
        </div>
      </div>
    </main>
  );
}

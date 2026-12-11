'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from './Callback.module.css';

export default function GoogleCallbackPage() {
  const router = useRouter();
  const params: URLSearchParams = useSearchParams();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      const searchParams: URLSearchParams = await Promise.resolve(params);
      const accessToken = searchParams.get('access_token');
      const error = searchParams.get('error');

      if (!mounted) return;

      if (accessToken) {
        try {
          localStorage.setItem('access_token', accessToken);
        } catch {
          // localStorage no disponible; se ignora y se continúa igual.
        }
        setStatus('success');
        setMessage(
          '¡Bienvenido/a! Tu sesión se inició correctamente con Google.',
        );
        setTimeout(() => {
          if (mounted) router.push('/');
        }, 1500);
      } else if (error) {
        setStatus('error');
        setMessage(
          'No se pudo completar el inicio de sesión con Google. Intentá nuevamente.',
        );
      } else {
        setStatus('error');
        setMessage(
          'No se recibió un token de acceso. Intentá iniciar sesión de nuevo.',
        );
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [router, params]);

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        {status === 'success' ? (
          <div className={`${styles.result} ${styles.resultSuccess}`}>
            <span className={styles.icon}>✓</span>
            <h2 className={styles.title}>Inicio de sesión exitoso</h2>
            <p className={styles.text}>{message}</p>
            <p className={styles.hint}>
              Redirigiendo al inicio en unos segundos…
            </p>
          </div>
        ) : (
          <div className={`${styles.result} ${styles.resultError}`}>
            <span className={styles.icon}>✕</span>
            <h2 className={styles.title}>No se pudo iniciar sesión</h2>
            <p className={styles.text}>{message}</p>
            <button
              type='button'
              className={styles.backButton}
              onClick={() => router.push('/login')}
            >
              Volver al inicio de sesión
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

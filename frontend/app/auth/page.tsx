'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import loginImage from '@/public/login-sneaker-banner.svg';
import styles from './Auth.module.css';

const CODE_LENGTH = 6;

function AuthContent() {
  const router = useRouter();
  const email = useSearchParams().get('email') ?? '';
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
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

  const isCodeComplete = code.every((digit) => digit !== '');

  const handleCodeChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    setCode((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    setResult(null);

    if (digit && index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next: string[] = Array(CODE_LENGTH).fill('');
    pasted.split('').forEach((digit, i) => {
      next[i] = digit;
    });
    setCode(next);
    setResult(null);
    inputsRef.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleSend = () => {
    if (!isCodeComplete) {
      setResult({ type: 'error', message: 'Completá los 6 dígitos del código.' });
      return;
    }
    setResult(null);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3005';
    window.location.assign(`${apiUrl}/auth/google`);
  };

  const handleChangeAccount = () => {
    router.push('/login');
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
        <div className={styles.imageWrapper}>
          <Image
            src={loginImage}
            alt='Zapatillas deportivas sobre arena'
            className={styles.image}
            width={230}
            height={282}
            priority
          />
        </div>

        <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>Introducir código</h2>
            <div className={styles.formSubtitleRow}>
              <p className={styles.formSubtitle}>{email && `enviado a ${email}`}</p>
              <button type='button' className={styles.changeButton} onClick={handleChangeAccount}>
                Cambiar
              </button>
            </div>
          </div>

          <div className={styles.code}>
            {code.map((digit, index) => (
              <div className={styles.codeBox} key={index}>
                <input
                  ref={(el) => {
                    inputsRef.current[index] = el;
                  }}
                  type='text'
                  className={styles.codeInput}
                  value={digit}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onPaste={handlePaste}
                  onFocus={(e) => e.target.select()}
                  autoFocus={index === 0}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  inputMode='numeric'
                  aria-label={`Dígito ${index + 1} del código`}
                />
              </div>
            ))}
          </div>

          <button
            type='button'
            className={styles.sendButton}
            onClick={handleSend}
            disabled={!isCodeComplete}
          >
            Enviar
          </button>

          {result && (
            <div className={styles.result} data-testid='auth-result' role='alert'>
              <p
                className={
                  result.type === 'error' ? styles['result--error'] : styles['result--success']
                }
              >
                {result.message}
              </p>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthContent />
    </Suspense>
  );
}

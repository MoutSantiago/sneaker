import { Suspense } from 'react';
import GoogleCallbackClient from './CallbackClient';

export const instant = false;

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<p>Cargando sesión…</p>}>
      <GoogleCallbackClient />
    </Suspense>
  );
}

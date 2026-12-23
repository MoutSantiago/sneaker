'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/lib/api/cart';
import styles from './AddToCartToast.module.css';

type Toast = { kind: 'ok' | 'error'; message: string } | null;

const TOAST_MS = 2500;

/**
 * Hook que conecta la acción "Agregar al carrito" de las cards de producto
 * con el endpoint `/cart/add/:id`.
 *
 * - Evita envíos duplicados mientras hay una petición en curso.
 * - 401: redirige a `/login`.
 * - 409: informa que no hay stock disponible.
 * - Otro error: mensaje genérico.
 * - El aviso se renderiza en un portal (fixed), por lo que no altera el
 *   diseño ni la maquetación de la card.
 * - Al hacer clic en agregar, marca la variante como `inCart` de forma
 *   optimista (inmediato) y la revierte solo si la petición falla.
 *
 * @param variantId - ID de la variante a agregar.
 * @param initialInCart - Si la variante ya viene marcada como en carrito.
 * @returns `handleAddToCart`, `adding`, `inCart` y `toast` (elemento a renderizar dentro de la card).
 */
export function useAddToCart(variantId?: number, initialInCart = false) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [inCart, setInCart] = useState(initialInCart);
  const [toast, setToast] = useState<Toast>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const showToast = useCallback((next: Exclude<Toast, null>) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(next);
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const handleAddToCart = useCallback(async () => {
    if (!variantId || busy.current) return;
    busy.current = true;
    setAdding(true);
    setInCart(true); // optimista: se refleja de inmediato en la card
    try {
      await addToCart(variantId);
      showToast({ kind: 'ok', message: 'Agregado al carrito' });
    } catch (err) {
      setInCart(false); // revierte el optimista solo si falla
      const e = err as { response?: { status?: number } };
      if (e?.response?.status === 401) {
        router.push('/login');
      } else if (e?.response?.status === 409) {
        showToast({ kind: 'error', message: 'No hay stock disponible para este producto.' });
      } else {
        showToast({ kind: 'error', message: 'No se pudo agregar el producto al carrito.' });
      }
    } finally {
      busy.current = false;
      setAdding(false);
    }
  }, [variantId, router, showToast]);

  const toastElement =
    toast && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`${styles['toast']} ${
              toast.kind === 'ok' ? styles['toast--ok'] : styles['toast--error']
            }`}
            role={toast.kind === 'ok' ? 'status' : 'alert'}
            data-testid={toast.kind === 'ok' ? 'cart-toast-ok' : 'cart-toast-error'}
          >
            {toast.message}
          </div>,
          document.body,
        )
      : null;

  return { handleAddToCart, adding, inCart, toast: toastElement };
}

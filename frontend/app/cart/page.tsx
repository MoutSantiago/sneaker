'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import OrderSummary from '@/components/cart/OrderSummary';
import { addToCart, deleteFromCart, getCart, getShipment, removeFromCart } from '@/lib/api/cart';
import { getFullProduct } from '@/lib/api/products';
import { formatPrice } from '@/lib/cart';
import placeholder from '@/public/placeholder.webp';
import type { CartItemResponse } from '@/types';
import styles from './Cart.module.css';

type ApiError = { response?: { status?: number } };

/** Datos del producto que no vienen en GET /cart. */
type ProductInfo = { model: string; detail?: string };

const COLOR_NAMES: Record<string, string> = {
  black: 'Negro',
  white: 'Blanco',
  gray: 'Gris',
  beige: 'Beige',
  tan: 'Tan',
  brown: 'Marrón',
  navy_blue: 'Azul marino',
  red: 'Rojo',
  burgundy: 'Burdeos',
  green: 'Verde',
  olive_green: 'Verde oliva',
  blue: 'Azul',
  light_blue: 'Azul claro',
  pink: 'Rosa',
  purple: 'Púrpura',
  yellow: 'Amarillo',
  orange: 'Naranja',
  cream: 'Crema',
  off_white: 'Blanco roto',
  gold: 'Oro',
  silver: 'Plata',
};

const TYPE_LABELS: Record<string, string> = {
  SHOE: 'Zapatillas',
  SHOELACE: 'Cordones',
  INSOLE: 'Plantillas',
  SOCK: 'Medias',
};

/** El talle puede llegar como Decimal serializado (string): se normaliza a número. */
function formatSize(size: number): string {
  return String(Number(size));
}

function formatColor(color: string): string {
  return COLOR_NAMES[color] ?? color.charAt(0).toUpperCase() + color.slice(1);
}

/** Etiqueta de respaldo cuando no se pudo obtener el nombre del modelo. */
function fallbackLabel(item: CartItemResponse): string {
  return `Talle ${formatSize(item.size)} - ${formatColor(item.color)}`;
}

/**
 * Pantalla del carrito (`/cart`).
 *
 * Carga el carrito y el envío del usuario autenticado, permite sumar, restar y
 * eliminar ítems, y muestra el resumen del pedido con los totales actualizados
 * tras cada cambio.
 *
 * @returns La vista del carrito.
 */
export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItemResponse[]>([]);
  const [shipping, setShipping] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mutating, setMutating] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Record<number, ProductInfo>>({});
  const requestedProducts = useRef<Set<number>>(new Set());

  const isMutating = (variantId: number) => mutating.has(variantId);

  const refresh = useCallback(async () => {
    const [cart, shipment] = await Promise.all([getCart(), getShipment()]);
    setItems(cart.items);
    setShipping(shipment.shipment);
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [cart, shipment] = await Promise.all([getCart(), getShipment()]);
        if (!mounted) return;
        setItems(cart.items);
        setShipping(shipment.shipment);
      } catch (err) {
        if (!mounted) return;
        const e = err as ApiError;
        if (e?.response?.status === 401) {
          router.push('/login');
        } else {
          setLoadError('No se pudo cargar el carrito. Intentá de nuevo.');
          setItems([]);
          setShipping(0);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [router]);

  // GET /cart no trae el nombre del producto: se pide una sola vez por product_id.
  useEffect(() => {
    const missing = [...new Set(items.map((i) => i.product_id))].filter(
      (id) => !requestedProducts.current.has(id),
    );
    if (missing.length === 0) return;
    missing.forEach((id) => requestedProducts.current.add(id));

    Promise.all(
      missing.map(async (id): Promise<[number, ProductInfo] | null> => {
        try {
          const product = await getFullProduct(id);
          if (!product) return null;
          return [
            id,
            {
              model: product.model,
              detail: product.categories?.[0] ?? TYPE_LABELS[product.type] ?? undefined,
            },
          ];
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      const found = entries.filter((e): e is [number, ProductInfo] => e !== null);
      if (found.length === 0) return;
      setProducts((prev) => ({ ...prev, ...Object.fromEntries(found) }));
    });
  }, [items]);

  const handleMutate = useCallback(
    async (variantId: number, fn: () => Promise<void>) => {
      setMutating((prev) => new Set([...prev, variantId]));
      setActionError(null);
      try {
        await fn();
        await refresh();
      } catch (err) {
        const e = err as ApiError;
        if (e?.response?.status === 409) {
          setActionError('No hay stock disponible para este producto.');
        } else if (e?.response?.status === 401) {
          router.push('/login');
        } else {
          setActionError('No se pudo completar la operación. Intentá de nuevo.');
        }
      } finally {
        setMutating((prev) => {
          const next = new Set(prev);
          next.delete(variantId);
          return next;
        });
      }
    },
    [router, refresh],
  );

  const handleAdd = useCallback(
    (variantId: number) => handleMutate(variantId, () => addToCart(variantId)),
    [handleMutate],
  );

  const handleRemove = useCallback(
    (variantId: number) => handleMutate(variantId, () => removeFromCart(variantId)),
    [handleMutate],
  );

  const handleDelete = useCallback(
    (variantId: number) => handleMutate(variantId, () => deleteFromCart(variantId)),
    [handleMutate],
  );

  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  const summaryItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        name: products[item.product_id]?.model ?? fallbackLabel(item),
        quantity: item.quantity,
        price: Math.round(item.quantity * Number(item.unit_price)),
      })),
    [items, products],
  );

  if (loading) {
    return (
      <main className={styles['page']}>
        <div className={styles['loading']}>Cargando carrito…</div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className={styles['page']}>
        <div className={styles['empty']}>
          <h2 className={styles['empty__title']}>Tu carrito</h2>
          <p className={styles['empty__subtitle']} role='alert'>
            {loadError}
          </p>
          <Link href='/' className={styles['empty__button']}>
            <span className={styles['button__arrow']}>&lt;</span> Seguir comprando
          </Link>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className={styles['page']}>
        <div className={styles['empty']} data-testid='cart-empty'>
          <h1 className={styles['empty__title']}>Tu carrito</h1>
          <p className={styles['empty__subtitle']}>0 artículos en tu carrito</p>
          <Link href='/' className={styles['empty__button']}>
            <span className={styles['button__arrow']}>&lt;</span> Seguir comprando
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles['page']}>
      <header className={styles['cart__header']}>
        <h1 className={styles['title']}>Tu carrito</h1>
        <p className={styles['subtitle']} data-testid='cart-count'>
          {totalUnits} {totalUnits === 1 ? 'artículo' : 'artículos'} en tu carrito
        </p>
      </header>

      {actionError && (
        <p className={styles['action__error']} role='alert' data-testid='cart-error'>
          {actionError}
        </p>
      )}

      <div className={styles['grid']}>
        <div className={styles['items__col']}>
          {items.map((item) => {
            const info = products[item.product_id];
            const name = info?.model ?? fallbackLabel(item);
            const busy = isMutating(item.id);
            return (
              <article key={item.id} className={styles['item']} data-testid='cart-item'>
                <Image
                  className={styles['item__image']}
                  src={item.image?.url ?? placeholder}
                  alt={name}
                  width={item.image?.width ?? 145}
                  height={item.image?.height ?? 148}
                ></Image>

                <div className={styles['item__info']}>
                  <h3 className={styles['item__name']} data-testid='cart-item-name'>
                    {name}
                  </h3>
                  <div className={styles['item__details']}>
                    {info?.detail && <p data-testid='cart-item-detail'>{info.detail}</p>}
                    <p data-testid='cart-item-size'>Talle: {formatSize(item.size)}</p>
                    <p data-testid='cart-item-color'>Color: {formatColor(item.color)}</p>
                  </div>

                  <div className={styles['item__bottom']}>
                    <p className={styles['item__price']} data-testid='cart-item-price'>
                      {formatPrice(Math.round(Number(item.unit_price)))}
                    </p>
                    <div className={styles['stepper']} data-testid='cart-stepper'>
                      <button
                        type='button'
                        className={styles['step__btn']}
                        data-testid='cart-decrease'
                        disabled={busy}
                        onClick={() => handleRemove(item.id)}
                        aria-label='Disminuir cantidad'
                      >
                        −
                      </button>
                      <span className={styles['step__qty']} data-testid='cart-qty'>
                        {item.quantity}
                      </span>
                      <button
                        type='button'
                        className={styles['step__btn']}
                        data-testid='cart-increase'
                        disabled={busy || item.quantity >= item.stock}
                        onClick={() => handleAdd(item.id)}
                        aria-label='Aumentar cantidad'
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles['item__actions']}>
                  <button
                    type='button'
                    className={styles['delete__btn']}
                    data-testid='cart-delete'
                    disabled={busy}
                    onClick={() => handleDelete(item.id)}
                    aria-label='Eliminar producto'
                  >
                    ×
                  </button>
                  <button
                    type='button'
                    className={styles['favorite__btn']}
                    data-testid='cart-favorite'
                    aria-label='Agregar a favoritos'
                  >
                    <span className={styles['icon--favorite']}></span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles['summary__col']}>
          <OrderSummary items={summaryItems} shipping={shipping} discount={0} />
          <Link href='/' className={styles['keep__button']} data-testid='cart-keep-shopping'>
            <span className={styles['button__arrow']}>&lt;</span> Seguir comprando
          </Link>
        </div>
      </div>
    </main>
  );
}

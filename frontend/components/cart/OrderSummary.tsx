import { DM_Sans, Inter, Montserrat } from 'next/font/google';
import { calculateOrderTotals, formatPrice } from '@/lib/cart';
import styles from './OrderSummary.module.css';
import type { OrderSummaryProps } from '@/types';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-inter',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-montserrat',
  display: 'swap',
});

/**
 * Props de una fila del resumen.
 * @interface SummaryRowProps
 */
interface SummaryRowProps {
  /** Nombre de la fila (producto o concepto). */
  label: string;
  /** Importe ya formateado para mostrar. */
  amount: string;
  /** Unidades del ítem; si es mayor que 1 se muestra junto al nombre, por ejemplo "×3". */
  quantity?: number;
  /** Si es true, la fila usa el tamaño y el color de la fila del total. */
  isTotal?: boolean;
}

/**
 * Fila del resumen: el nombre a la izquierda y el importe a la derecha.
 *
 * @param props - Props de la fila.
 * @param props.label - Nombre de la fila.
 * @param props.amount - Importe ya formateado.
 * @param props.isTotal - Indica si es la fila del total.
 * @param props.quantity - Unidades del ítem (opcional).
 * @returns Un par nombre/importe de la lista de descripción.
 */
function SummaryRow({ label, amount, quantity, isTotal = false }: SummaryRowProps) {
  return (
    <div className={`${styles['summary__row']} ${isTotal ? styles['summary__row--total'] : ''}`}>
      <dt className={styles['summary__label']}>
        {label}
        {quantity !== undefined && quantity > 1 && (
          <>
            {' '}
            <span className={styles['summary__quantity']}>({quantity})</span>
          </>
        )}
      </dt>
      <dd className={styles['summary__amount']}>{amount}</dd>
    </div>
  );
}

/**
 * Panel "Resumen del pedido" del carrito: una fila por ítem, envío, descuento, subtotal,
 * total y el botón "Continuar pago". El subtotal y el total se calculan a partir de los
 * ítems. El botón es solo visual: el pago pertenece a otro issue.
 *
 * @param props - Props del componente.
 * @param props.items - Ítems del carrito.
 * @param props.shipping - Costo de envío en pesos.
 * @param props.discount - Descuento en pesos, como número positivo.
 * @returns El panel del resumen del pedido.
 */
export default function OrderSummary({ items, shipping, discount }: OrderSummaryProps) {
  const { subtotal, total } = calculateOrderTotals(items, shipping, discount);

  return (
    <section
      className={`${dmSans.variable} ${inter.variable} ${montserrat.variable} ${styles['summary']}`}
      aria-labelledby='order-summary-title'
      data-testid='order-summary'
    >
      <h2 id='order-summary-title' className={styles['summary__title']}>
        Resumen del pedido
      </h2>

      <div className={styles['summary__content']}>
        <div className={styles['summary__rows']}>
          <dl className={styles['summary__list']}>
            {items.map((item) => (
              <SummaryRow
                key={item.id}
                label={item.name}
                quantity={item.quantity}
                amount={formatPrice(item.price)}
              />
            ))}
          </dl>
          <dl className={styles['summary__list']}>
            <SummaryRow label='Envío' amount={formatPrice(shipping)} />
            <SummaryRow label='Descuento' amount={formatPrice(-discount)} />
            <SummaryRow label='Subtotal' amount={formatPrice(subtotal)} />
          </dl>
        </div>

        <hr className={styles['summary__divider']} />

        <dl className={styles['summary__list']}>
          <SummaryRow label='Total' amount={formatPrice(total)} isTotal />
        </dl>
      </div>

      <button type='button' className={styles['summary__button']}>
        Continuar pago
      </button>
    </section>
  );
}

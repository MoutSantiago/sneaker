import { render, screen, within } from '@testing-library/react';
import OrderSummary from '../OrderSummary';
import type { OrderSummaryItem, OrderSummaryProps } from '@/types';

jest.mock('next/font/google', () => ({
  DM_Sans: () => ({ variable: 'dm-sans-variable' }),
  Inter: () => ({ variable: 'inter-variable' }),
  Montserrat: () => ({ variable: 'montserrat-variable' }),
}));

const ITEMS: OrderSummaryItem[] = [
  { id: 1, name: 'Nike Air Max Impact 4', price: 89990 },
  { id: 2, name: 'Adidas Runfalcon 3.0', price: 74990 },
  { id: 3, name: 'Puma Caven 2.0', price: 69990 },
  { id: 4, name: 'Combo Urban Essential', price: 69990 },
];

/**
 * Renderiza el resumen con los datos de ejemplo; cada test puede cambiar los que necesite.
 *
 * @param props - Props que reemplazan a las de ejemplo.
 * @returns El resultado de render de Testing Library.
 */
function renderSummary(props: Partial<OrderSummaryProps> = {}) {
  return render(<OrderSummary items={ITEMS} shipping={5000} discount={10000} {...props} />);
}

/**
 * Busca la fila del resumen que tiene un nombre dado.
 *
 * @param label - Nombre de la fila, por ejemplo "Envío".
 * @returns El elemento que contiene el nombre y el importe de esa fila.
 * @throws Error si no existe una fila con ese nombre.
 */
function getRow(label: string): HTMLElement {
  const row = screen.getByText(label).parentElement;

  if (!row) {
    throw new Error(`No se encontró la fila "${label}"`);
  }

  return row;
}

describe('OrderSummary', () => {
  it('muestra el título como encabezado de nivel 2', () => {
    renderSummary();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Resumen del pedido' }),
    ).toBeInTheDocument();
  });

  it('nombra la sección con su título', () => {
    renderSummary();

    expect(screen.getByRole('region', { name: 'Resumen del pedido' })).toBeInTheDocument();
  });

  it.each([
    ['Nike Air Max Impact 4', '$89.990'],
    ['Adidas Runfalcon 3.0', '$74.990'],
    ['Puma Caven 2.0', '$69.990'],
    ['Combo Urban Essential', '$69.990'],
  ])('muestra la fila de %s con su precio %s', (name, price) => {
    renderSummary();

    expect(within(getRow(name)).getByText(price)).toBeInTheDocument();
  });

  it('muestra el envío', () => {
    renderSummary();

    expect(within(getRow('Envío')).getByText('$5.000')).toBeInTheDocument();
  });

  it('muestra el descuento con el signo menos', () => {
    renderSummary();

    expect(within(getRow('Descuento')).getByText('-$10.000')).toBeInTheDocument();
  });

  it('calcula y muestra el subtotal', () => {
    renderSummary();

    expect(within(getRow('Subtotal')).getByText('$304.960')).toBeInTheDocument();
  });

  it('calcula y muestra el total', () => {
    renderSummary();

    expect(within(getRow('Total')).getByText('$299.960')).toBeInTheDocument();
  });

  it('muestra $0 sin signo cuando no hay descuento', () => {
    renderSummary({ discount: 0 });

    expect(within(getRow('Descuento')).getByText('$0')).toBeInTheDocument();
  });

  it('con el carrito vacío muestra subtotal $0 y total igual al envío', () => {
    renderSummary({ items: [] });

    expect(within(getRow('Subtotal')).getByText('$0')).toBeInTheDocument();
    expect(within(getRow('Total')).getByText('$0')).toBeInTheDocument();
  });

  it('recalcula los totales cuando cambian los datos', () => {
    renderSummary({
      items: [{ id: 1, name: 'Medias', price: 1000 }],
      shipping: 500,
      discount: 200,
    });

    expect(within(getRow('Subtotal')).getByText('$1.000')).toBeInTheDocument();
    expect(within(getRow('Total')).getByText('$1.300')).toBeInTheDocument();
  });

  it('muestra el botón Continuar pago sin enviar formularios', () => {
    renderSummary();

    expect(screen.getByRole('button', { name: 'Continuar pago' })).toHaveAttribute(
      'type',
      'button',
    );
  });

  it('muestra la cantidad junto al nombre cuando hay más de una unidad', () => {
    renderSummary({
      items: [{ id: 1, name: 'Nike Air Max Impact 4', price: 269970, quantity: 3 }],
    });

    const row = getRow('Nike Air Max Impact 4');

    expect(within(row).getByText('(3)')).toBeInTheDocument();
    expect(within(row).getByText('$269.970')).toBeInTheDocument();
  });

  it('no muestra la cantidad cuando hay una sola unidad', () => {
    renderSummary({
      items: [{ id: 1, name: 'Nike Air Max Impact 4', price: 89990, quantity: 1 }],
    });

    expect(screen.queryByText(/\(\d+\)/)).not.toBeInTheDocument();
  });

  it('no muestra la cantidad cuando el ítem no la informa', () => {
    renderSummary();

    expect(screen.queryByText(/\(\d+\)/)).not.toBeInTheDocument();
  });

  it('suma el importe de cada fila sin volver a multiplicar por la cantidad', () => {
    renderSummary({
      items: [
        { id: 1, name: 'Nike Air Max Impact 4', price: 179980, quantity: 2 },
        { id: 2, name: 'Adidas Runfalcon 3.0', price: 74990, quantity: 1 },
      ],
      shipping: 5000,
      discount: 0,
    });

    expect(within(getRow('Subtotal')).getByText('$254.970')).toBeInTheDocument();
    expect(within(getRow('Total')).getByText('$259.970')).toBeInTheDocument();
  });
});

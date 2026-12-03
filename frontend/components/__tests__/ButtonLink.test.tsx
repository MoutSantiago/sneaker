import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ButtonLink from '../buttons/ButtonLink';

describe('ButtonLink', () => {
  const defaultProps = {
    href: '/product/1',
    text: 'Ver producto',
  };

  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('renderiza el enlace con el href correcto', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/product/1');
    expect(link.tagName).toBe('A');
  });

  it('muestra el texto del botón', () => {
    render(<ButtonLink {...defaultProps} />);
    expect(screen.getByText('Ver producto')).toBeInTheDocument();
  });

  it('muestra el icono de flecha dentro del enlace', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const icon = link.querySelector('span');
    expect(icon).toBeInTheDocument();
  });

  const createClickEvent = (button = 0, modifiers = {}) =>
    new MouseEvent('click', { button, bubbles: true, cancelable: true, ...modifiers });

  it('evita la navegación por defecto al hacer clic con botón izquierdo', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(0);
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('no evita la navegación por defecto al hacer clic con botón derecho', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(2);
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('no evita la navegación por defecto con tecla meta presionada', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(0, { metaKey: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('no evita la navegación por defecto con tecla ctrl presionada', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(0, { ctrlKey: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('no evita la navegación por defecto con tecla shift presionada', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(0, { shiftKey: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('no evita la navegación por defecto con tecla alt presionada', () => {
    render(<ButtonLink {...defaultProps} />);
    const link = screen.getByRole('link', { name: 'Ver producto' });
    const event = createClickEvent(0, { altKey: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('funciona con diferentes hrefs y textos', () => {
    render(<ButtonLink href="/cart" text="Ir al carrito" />);
    expect(screen.getByRole('link', { name: 'Ir al carrito' })).toHaveAttribute('href', '/cart');
  });
});

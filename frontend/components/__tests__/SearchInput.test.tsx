import { createRef } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { FormEvent } from 'react';
import SearchInput from '../SearchInput';

describe('SearchInput', () => {
  afterEach(() => {
    cleanup();
  });

  const setup = (props: Partial<React.ComponentProps<typeof SearchInput>> = {}) => {
    const onChange = jest.fn();
    const onSubmit = jest.fn((event: FormEvent) => event.preventDefault());
    render(<SearchInput value='' onChange={onChange} onSubmit={onSubmit} {...props} />);
    return { onChange, onSubmit };
  };

  it('muestra el texto de ayuda por defecto', () => {
    setup();

    expect(screen.getByPlaceholderText('¿Qué estás buscando?')).toBeInTheDocument();
  });

  it('permite cambiar el texto de ayuda', () => {
    setup({ placeholder: 'Buscar zapatillas' });

    expect(screen.getByPlaceholderText('Buscar zapatillas')).toBeInTheDocument();
  });

  it('muestra el valor recibido', () => {
    setup({ value: 'nike' });

    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('avisa cuando cambia el texto', () => {
    const { onChange } = setup();

    fireEvent.change(screen.getByTestId('header-search-input'), { target: { value: 'adidas' } });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('avisa al enviar el formulario', () => {
    const { onSubmit } = setup();

    fireEvent.submit(screen.getByTestId('header-search'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('tiene un botón de envío accesible con la lupa', () => {
    setup();

    const button = screen.getByRole('button', { name: 'Buscar' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(screen.getByAltText('Lupa de búsqueda')).toBeInTheDocument();
  });

  it('entrega la referencia del input al padre', () => {
    const ref = createRef<HTMLInputElement>();
    setup({ inputRef: ref });

    expect(ref.current).toBe(screen.getByTestId('header-search-input'));
  });
});

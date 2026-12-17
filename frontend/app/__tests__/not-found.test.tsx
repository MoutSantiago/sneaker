import { render, screen } from '@testing-library/react';
import NotFound, { metadata } from '../not-found';

describe('NotFound', () => {
  it('muestra el código 404 como encabezado principal', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
  });

  it('muestra el título "Página no encontrada"', () => {
    render(<NotFound />);
    expect(screen.getByTestId('title-main')).toHaveTextContent('Página no encontrada');
  });

  it('indica al usuario que revise la dirección o siga navegando desde el menú', () => {
    render(<NotFound />);
    expect(screen.getByTestId('title-subtitle')).toHaveTextContent(
      'Revisá que la dirección esté bien escrita o seguí navegando desde el menú.',
    );
  });

  it('muestra la ilustración de la zapatilla con su texto alternativo', () => {
    render(<NotFound />);
    expect(
      screen.getByRole('img', { name: 'Zapatilla tropezada con los cordones desatados' }),
    ).toBeInTheDocument();
  });

  it('define el título de la pestaña del navegador', () => {
    expect(metadata.title).toBe('Página no encontrada | Sneaker');
  });
});

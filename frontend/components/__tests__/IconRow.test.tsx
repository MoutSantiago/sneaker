import { render, screen, cleanup } from '@testing-library/react';
import { IconRow } from '../IconRow';

describe('IconRow', () => {
  afterEach(() => cleanup());

  it('renderiza los iconos de asistente, favoritos, carrito y perfil', () => {
    render(<IconRow onProfileToggle={jest.fn()} />);
    expect(screen.getByTestId('icon-assistant')).toBeInTheDocument();
    expect(screen.getByTestId('icon-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('icon-cart')).toBeInTheDocument();
    expect(screen.getByTestId('icon-profile')).toBeInTheDocument();
  });
});

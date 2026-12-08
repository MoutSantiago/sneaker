import { render, screen, cleanup } from '@testing-library/react';
import Carousel from '../Carousel';

describe('Carousel', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza el contenedor del carrusel correctamente', () => {
    render(
      <Carousel>
        <div data-testid="item-1">Ítem 1</div>
        <div data-testid="item-2">Ítem 2</div>
      </Carousel>,
    );
    const carousel = screen.getByTestId('carousel');
    expect(carousel).toBeInTheDocument();
    expect(carousel.tagName).toBe('DIV');
  });

  it('renderiza los elementos hijos como ítems del carrusel', () => {
    render(
      <Carousel>
        <div data-testid="item-1">Ítem 1</div>
        <div data-testid="item-2">Ítem 2</div>
        <div data-testid="item-3">Ítem 3</div>
      </Carousel>,
    );
    expect(screen.getByTestId('carousel-item-0')).toBeInTheDocument();
    expect(screen.getByTestId('carousel-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('carousel-item-2')).toBeInTheDocument();
    expect(screen.getByText('Ítem 1')).toBeInTheDocument();
    expect(screen.getByText('Ítem 2')).toBeInTheDocument();
    expect(screen.getByText('Ítem 3')).toBeInTheDocument();
  });

  it('muestra las flechas de navegación por defecto', () => {
    render(
      <Carousel>
        <div>Ítem 1</div>
      </Carousel>,
    );
    expect(screen.getByTestId('carousel-prev')).toBeInTheDocument();
    expect(screen.getByTestId('carousel-next')).toBeInTheDocument();
    expect(screen.getByTestId('carousel-prev')).toHaveAttribute('aria-label', 'Anterior');
    expect(screen.getByTestId('carousel-next')).toHaveAttribute('aria-label', 'Siguiente');
  });

  it('oculta las flechas cuando showArrows es false', () => {
    render(
      <Carousel showArrows={false}>
        <div>Ítem 1</div>
      </Carousel>,
    );
    expect(screen.queryByTestId('carousel-prev')).not.toBeInTheDocument();
    expect(screen.queryByTestId('carousel-next')).not.toBeInTheDocument();
  });

  it('aplica el espacio (gap) entre ítems', () => {
    render(
      <Carousel gap={24}>
        <div>Ítem 1</div>
        <div>Ítem 2</div>
      </Carousel>,
    );
    const track = screen.getByTestId('carousel-track');
    expect(track).toHaveStyle('gap: 24px');
  });

  it('tiene rol de región con descripción de carrusel', () => {
    render(
      <Carousel>
        <div>Ítem 1</div>
      </Carousel>,
    );
    const track = screen.getByTestId('carousel-track');
    expect(track).toHaveAttribute('role', 'region');
    expect(track).toHaveAttribute('aria-roledescription', 'carrusel');
  });
});

import { render, screen, cleanup } from '@testing-library/react';
import Review from '../Review';

describe('Review', () => {
  const defaultProps = {
    name: 'Juan Pérez',
    text: 'Excelentes zapatillas, muy cómodas para correr.',
    date: new Date(2026, 10, 15),
    stars: 4,
  };

  afterEach(() => {
    cleanup();
  });

  it('renderiza la reseña correctamente', () => {
    render(<Review {...defaultProps} />);
    const review = screen.getByText('Juan Pérez').closest('article');
    expect(review).toBeInTheDocument();
  });

  it('muestra el nombre del usuario', () => {
    render(<Review {...defaultProps} />);
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });

  it('muestra el texto de la reseña', () => {
    render(<Review {...defaultProps} />);
    expect(screen.getByText('Excelentes zapatillas, muy cómodas para correr.')).toBeInTheDocument();
  });

  it('muestra la fecha formateada', () => {
    render(<Review {...defaultProps} />);
    expect(screen.getByText('15/11/2026')).toBeInTheDocument();
  });

  it('muestra las estrellas de calificación', () => {
    render(<Review {...defaultProps} />);
    const stars = document.querySelectorAll('.star');
    expect(stars).toHaveLength(5);
  });

  it('rellena las estrellas según la calificación', () => {
    render(<Review {...defaultProps} stars={4} />);
    const filledStars = document.querySelectorAll('.star--fill');
    expect(filledStars).toHaveLength(4);
  });

  it('rellena todas las estrellas cuando la calificación es 5', () => {
    render(<Review {...defaultProps} stars={5} />);
    const filledStars = document.querySelectorAll('.star--fill');
    expect(filledStars).toHaveLength(5);
  });

  it('no rellena estrellas cuando la calificación es 1', () => {
    render(<Review {...defaultProps} stars={1} />);
    const filledStars = document.querySelectorAll('.star--fill');
    expect(filledStars).toHaveLength(1);
  });

  it('funciona con diferentes nombres y textos', () => {
    render(<Review name="María Gómez" text="Muy buen producto, lo recomiendo." date={new Date(2026, 9, 1)} stars={3} />);
    expect(screen.getByText('María Gómez')).toBeInTheDocument();
    expect(screen.getByText('Muy buen producto, lo recomiendo.')).toBeInTheDocument();
    expect(screen.getByText('01/10/2026')).toBeInTheDocument();
    const filledStars = document.querySelectorAll('.star--fill');
    expect(filledStars).toHaveLength(3);
  });
});

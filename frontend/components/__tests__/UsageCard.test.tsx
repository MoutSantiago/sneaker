import { render, screen } from '@testing-library/react';
import UsageCard from '../UsageCard';

describe('UsageCard', () => {
  const defaultProps = {
    id: 1,
    title: 'Running',
    image: { width: 600, height: 600, url: '/running.jpg' },
  };

  it('renderiza la tarjeta de uso correctamente', () => {
    render(<UsageCard {...defaultProps} />);
    const card = screen.getByTestId('usage-card');
    expect(card).toBeInTheDocument();
    expect(card.tagName).toBe('ARTICLE');
  });

  it('muestra el título correctamente', () => {
    render(<UsageCard {...defaultProps} />);
    const title = screen.getByTestId('usage-card-title');
    expect(title).toBeInTheDocument();
    expect(title).toHaveTextContent('Running');
    expect(title.tagName).toBe('H3');
  });

  it('muestra la imagen con el alt correcto', () => {
    render(<UsageCard {...defaultProps} />);
    const image = screen.getByTestId('usage-card-image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('alt', 'Running');
  });

  it('el enlace tiene el href correcto basado en el id', () => {
    render(<UsageCard {...defaultProps} />);
    const link = screen.getByTestId('usage-card-link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/search?usage=running');
  });

  it('funciona con diferentes ids', () => {
    render(<UsageCard id={42} title="Training" image={{ width: 600, height: 600, url: '/training.jpg' }} />);
    const link = screen.getByTestId('usage-card-link');
    expect(link).toHaveAttribute('href', '/search?usage=training');
  });

  it('funciona con diferentes títulos', () => {
    render(<UsageCard id={1} title="Walking" image={{ width: 600, height: 600, url: '/walking.jpg' }} />);
    expect(screen.getByTestId('usage-card-title')).toHaveTextContent('Walking');
    const image = screen.getByTestId('usage-card-image');
    expect(image).toHaveAttribute('alt', 'Walking');
  });
});
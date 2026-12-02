import { render, screen } from '@testing-library/react';
import Title from '../Title';

describe('Title', () => {
  it('renderiza el título principal', () => {
    render(<Title title="Título Principal" />);
    const titleContainer = screen.getByTestId('title');
    expect(titleContainer).toBeInTheDocument();

    const mainTitle = screen.getByTestId('title-main');
    expect(mainTitle).toBeInTheDocument();
    expect(mainTitle).toHaveTextContent('Título Principal');
    expect(mainTitle.tagName).toBe('H3');
  });

  it('renderiza el subtítulo cuando se proporciona', () => {
    render(<Title title="Título Principal" subtitle="Subtítulo opcional" />);
    const subtitle = screen.getByTestId('title-subtitle');
    expect(subtitle).toBeInTheDocument();
    expect(subtitle).toHaveTextContent('Subtítulo opcional');
    expect(subtitle.tagName).toBe('P');
  });

  it('no renderiza subtítulo cuando no se proporciona', () => {
    render(<Title title="Título Principal" />);
    const subtitle = screen.queryByTestId('title-subtitle');
    expect(subtitle).not.toBeInTheDocument();
  });

  it('no renderiza subtítulo cuando es string vacío', () => {
    render(<Title title="Título Principal" subtitle="" />);
    const subtitle = screen.queryByTestId('title-subtitle');
    expect(subtitle).not.toBeInTheDocument();
  });

  it('renderiza correctamente con caracteres especiales', () => {
    render(<Title title="Título con ñ y acentos" subtitle="Subtítulo con símbolos: @#$%" />);
    expect(screen.getByTestId('title-main')).toHaveTextContent('Título con ñ y acentos');
    expect(screen.getByTestId('title-subtitle')).toHaveTextContent('Subtítulo con símbolos: @#$%');
  });
});
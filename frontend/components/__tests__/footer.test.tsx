import { render, screen } from '@testing-library/react';
import Footer from '../footer';

describe('Footer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renderiza el footer correctamente', () => {
    render(<Footer />);
    const footer = screen.getByTestId('footer');
    expect(footer).toBeInTheDocument();
    expect(footer.tagName).toBe('FOOTER');
  });

  it('muestra la sección de navegación con enlaces', () => {
    render(<Footer />);
    const sections = screen.getByTestId('footer-sections');
    expect(sections).toBeInTheDocument();

    expect(screen.getByTestId('footer-link-home')).toBeInTheDocument();
    expect(screen.getByTestId('footer-link-home')).toHaveAttribute('href', '/');
    expect(screen.getByText('Home')).toBeInTheDocument();

    expect(screen.getByTestId('footer-link-products')).toBeInTheDocument();
    expect(screen.getByTestId('footer-link-products')).toHaveAttribute('href', '/products');
    expect(screen.getByText('Productos')).toBeInTheDocument();

    expect(screen.getByTestId('footer-link-cart')).toBeInTheDocument();
    expect(screen.getByTestId('footer-link-cart')).toHaveAttribute('href', '/cart');
    expect(screen.getByText('Carrito')).toBeInTheDocument();
  });

  it('muestra la sección de marca con logo y copyright', () => {
    render(<Footer />);
    const brand = screen.getByTestId('footer-brand');
    expect(brand).toBeInTheDocument();

    expect(screen.getByTestId('footer-logo')).toBeInTheDocument();
    expect(screen.getByTestId('footer-logo')).toHaveAttribute('alt', 'Sneaker logo');

    expect(screen.getByTestId('footer-copyright')).toBeInTheDocument();
    expect(screen.getByTestId('footer-copyright')).toHaveTextContent('Sneaker @ 2026. Todos los derechos reservados.');
  });

  it('muestra la sección de contacto con teléfono y email', () => {
    render(<Footer />);
    const contact = screen.getByTestId('footer-contact');
    expect(contact).toBeInTheDocument();

    expect(screen.getByTestId('footer-phone')).toBeInTheDocument();
    expect(screen.getByTestId('footer-phone')).toHaveTextContent('+54 3442-000000');

    expect(screen.getByTestId('footer-email')).toBeInTheDocument();
    expect(screen.getByTestId('footer-email')).toHaveTextContent('correo@gmail.com');
  });

  it('muestra los iconos de redes sociales', () => {
    render(<Footer />);
    const social = screen.getByTestId('footer-social');
    expect(social).toBeInTheDocument();

    const youtube = screen.getByTestId('social-youtube');
    expect(youtube).toBeInTheDocument();
    expect(youtube).toHaveAttribute('href', 'https://www.youtube.com');
    expect(youtube).toHaveAttribute('target', '_blank');
    expect(youtube).toHaveAttribute('rel', 'noopener noreferrer');

    const facebook = screen.getByTestId('social-facebook');
    expect(facebook).toBeInTheDocument();
    expect(facebook).toHaveAttribute('href', 'https://www.facebook.com');

    const twitter = screen.getByTestId('social-twitter');
    expect(twitter).toBeInTheDocument();
    expect(twitter).toHaveAttribute('href', 'https://www.x.com');

    const instagram = screen.getByTestId('social-instagram');
    expect(instagram).toBeInTheDocument();
    expect(instagram).toHaveAttribute('href', 'https://www.instagram.com');

    const linkedin = screen.getByTestId('social-linkedin');
    expect(linkedin).toBeInTheDocument();
    expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com');
  });

  it('tiene tres secciones principales', () => {
    render(<Footer />);
    const sections = screen.getAllByTestId(/footer-(sections|brand|contact)/);
    expect(sections).toHaveLength(3);
  });
});
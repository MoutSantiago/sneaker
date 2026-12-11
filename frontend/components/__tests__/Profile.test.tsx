import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Profile from '../Profile';

describe('Profile', () => {
  const defaultProps = {
    isActive: true,
    name: 'Juan Pérez',
    email: 'juan@example.com',
    onClose: jest.fn(),
  };

  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('no renderiza nada cuando no está activo', () => {
    render(<Profile isActive={false} name="Juan Pérez" email="juan@example.com" />);
    expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument();
    expect(screen.queryByText('juan@example.com')).not.toBeInTheDocument();
    expect(screen.queryByText('Cerrar sesión')).not.toBeInTheDocument();
  });

  it('renderiza el modal de perfil cuando está activo', () => {
    render(<Profile {...defaultProps} />);
    const modal = screen.getByText('Juan Pérez').closest('div');
    expect(modal).toBeInTheDocument();
  });

  it('muestra el nombre del usuario', () => {
    render(<Profile {...defaultProps} />);
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });

  it('muestra el correo del usuario', () => {
    render(<Profile {...defaultProps} />);
    expect(screen.getByText('juan@example.com')).toBeInTheDocument();
  });

  it('muestra los accesos rápidos', () => {
    render(<Profile {...defaultProps} />);
    expect(screen.getByText('Carrito')).toBeInTheDocument();
    expect(screen.getByText('Direcciones')).toBeInTheDocument();
    expect(screen.getByText('Historial')).toBeInTheDocument();
    expect(screen.getByText('Favoritos')).toBeInTheDocument();
  });

  it('muestra el botón de cerrar sesión', () => {
    render(<Profile {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
  });

  it('llama a onClose al hacer clic en el fondo del modal', () => {
    const { onClose } = defaultProps;
    render(<Profile {...defaultProps} />);
    const background = screen.getByText('Juan Pérez').closest('div');
    fireEvent.click(background);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('no llama a onClose al hacer clic dentro del artículo de perfil', () => {
    const { onClose } = defaultProps;
    render(<Profile {...defaultProps} />);
    const article = screen.getByText('Juan Pérez').closest('article');
    fireEvent.click(article);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('aplica los offsets como estilo del fondo', () => {
    render(<Profile {...defaultProps} offsets={{ top: 20, bottom: 40 }} />);
    const background = screen.getByText('Juan Pérez').closest('div');
    expect(background).toHaveStyle({ top: '20px', bottom: '40px' });
  });

  it('usa offsets por defecto cuando no se proporcionan', () => {
    render(<Profile isActive name="Juan Pérez" email="juan@example.com" />);
    const background = screen.getByText('Juan Pérez').closest('div');
    expect(background).toHaveStyle({ top: '0px', bottom: '0px' });
  });

  it('funciona con diferentes nombres y correos', () => {
    render(
      <Profile isActive={true} name="María Gómez" email="maria@example.com" onClose={jest.fn()} />,
    );
    expect(screen.getByText('María Gómez')).toBeInTheDocument();
    expect(screen.getByText('maria@example.com')).toBeInTheDocument();
  });
});

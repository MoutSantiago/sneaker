import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import Profile from '../Profile';
import { apiPrivate, clearAuthTokens } from '@/lib/axios/private';

jest.mock('@/lib/axios/private', () => ({
  apiPrivate: { post: jest.fn(), get: jest.fn() },
  clearAuthTokens: jest.fn(),
}));

const mockApiPrivate = apiPrivate as jest.Mocked<typeof apiPrivate>;
const mockClearAuthTokens = clearAuthTokens as jest.Mocked<typeof clearAuthTokens>;

describe('Profile', () => {
  const defaultProps = {
    isActive: true,
    name: 'Juan Pérez',
    email: 'juan@example.com',
    onClose: jest.fn(),
    onLogout: jest.fn(),
  };

  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
    mockApiPrivate.post.mockReset();
    mockClearAuthTokens.mockReset();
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

  describe('animaciones', () => {
    it('aplica fade-in al fondo y al perfil al activarse', () => {
      render(<Profile {...defaultProps} />);
      const background = screen.getByText('Juan Pérez').closest('div');
      const article = screen.getByText('Juan Pérez').closest('article');
      expect(background).toHaveClass('fade-in-background');
      expect(background).not.toHaveClass('fade-out-background');
      expect(article).toHaveClass('fade-in-profile');
      expect(article).not.toHaveClass('fade-out-profile');
    });

    it('aplica fade-out al desactivarse y no se desmonta de inmediato', () => {
      jest.useFakeTimers();
      const { rerender } = render(<Profile {...defaultProps} />);
      expect(screen.getByText('Juan Pérez')).toBeInTheDocument();

      act(() => {
        rerender(<Profile isActive={false} name="Juan Pérez" email="juan@example.com" />);
      });

      // Debe permanecer montado con fade-out
      const background = screen.getByText('Juan Pérez').closest('div');
      const article = screen.getByText('Juan Pérez').closest('article');
      expect(background).toHaveClass('fade-out-background');
      expect(background).not.toHaveClass('fade-in-background');
      expect(article).toHaveClass('fade-out-profile');
      expect(article).not.toHaveClass('fade-in-profile');

      // Tras 300 ms se desmonta
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument();

      jest.useRealTimers();
    });

    it('cancela el desmontaje y vuelve a fade-in si se reactiva antes de 300 ms', () => {
      jest.useFakeTimers();
      const { rerender } = render(<Profile {...defaultProps} />);

      act(() => {
        rerender(<Profile isActive={false} name="Juan Pérez" email="juan@example.com" />);
      });
      expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
      expect(screen.getByText('Juan Pérez').closest('div')).toHaveClass(
        'fade-out-background'
      );

      act(() => {
        rerender(<Profile isActive={true} name="Juan Pérez" email="juan@example.com" />);
      });

      const background = screen.getByText('Juan Pérez').closest('div');
      const article = screen.getByText('Juan Pérez').closest('article');
      expect(background).toHaveClass('fade-in-background');
      expect(background).not.toHaveClass('fade-out-background');
      expect(article).toHaveClass('fade-in-profile');
      expect(article).not.toHaveClass('fade-out-profile');

      jest.useRealTimers();
    });
  });

  describe('logout', () => {
    it('llama a apiPrivate.post /auth/logout al hacer clic en Cerrar sesión', async () => {
      mockApiPrivate.post.mockResolvedValue(undefined);
      render(<Profile {...defaultProps} />);

      const button = screen.getByRole('button', { name: 'Cerrar sesión' });
      await act(async () => {
        fireEvent.click(button);
      });

      expect(mockApiPrivate.post).toHaveBeenCalledWith('/auth/logout');
      expect(mockClearAuthTokens).toHaveBeenCalledTimes(1);
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
      expect(defaultProps.onLogout).toHaveBeenCalledTimes(1);
    });

    it('limpia los tokens locales aunque el backend falle', async () => {
      const error = new Error('Backend caído');
      mockApiPrivate.post.mockRejectedValue(error);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      render(<Profile {...defaultProps} />);

      const button = screen.getByRole('button', { name: 'Cerrar sesión' });
      await act(async () => {
        fireEvent.click(button);
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error al cerrar sesión en el backend:',
        error,
      );
      expect(mockClearAuthTokens).toHaveBeenCalledTimes(1);
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
      expect(defaultProps.onLogout).toHaveBeenCalledTimes(1);

      consoleSpy.mockRestore();
    });
  });
});

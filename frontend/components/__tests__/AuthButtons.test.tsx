import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AuthButtons } from '../AuthButtons';

const push = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push,
    replace: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined),
    back: jest.fn(),
    locale: undefined,
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

describe('AuthButtons', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.removeItem('access_token');
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('access_token');
  });

  it('renderiza el botón de perfil', () => {
    render(<AuthButtons onProfileToggle={jest.fn()} />);
    expect(screen.getByTestId('icon-profile')).toBeInTheDocument();
  });

  it('redirige a /login si no hay token de acceso', () => {
    const onProfileToggle = jest.fn();
    render(<AuthButtons onProfileToggle={onProfileToggle} />);
    fireEvent.click(screen.getByTestId('icon-profile'));
    expect(push).toHaveBeenCalledWith('/login');
    expect(onProfileToggle).not.toHaveBeenCalled();
  });

  it('delega a onProfileToggle cuando hay token de acceso', () => {
    localStorage.setItem('access_token', 'token-prueba');
    const onProfileToggle = jest.fn();
    render(<AuthButtons onProfileToggle={onProfileToggle} />);
    fireEvent.click(screen.getByTestId('icon-profile'));
    expect(onProfileToggle).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });
});

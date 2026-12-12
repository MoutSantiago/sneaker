import { render, screen, cleanup, act } from '@testing-library/react';
import type { ReactNode } from 'react';

jest.mock('@/lib/axios/private', () => ({
  apiPrivate: {
    get: jest.fn(),
  },
}));

jest.mock('@/components/Header', () => {
  const Header = jest.fn(
    ({ children, onProfileToggle }: { children?: ReactNode; onProfileToggle?: () => void }) => (
      <div data-testid='mock-header' onClick={onProfileToggle}>
        {children}
      </div>
    ),
  );
  return { __esModule: true, default: Header };
});
jest.mock('@/components/Footer', () => {
  const Footer = jest.fn(({ children }: { children?: ReactNode }) => (
    <div data-testid='mock-footer'>{children}</div>
  ));
  return { __esModule: true, default: Footer };
});
jest.mock('@/components/Profile', () => {
  const Profile = jest.fn(() => null);
  return { __esModule: true, default: Profile };
});

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Profile from '@/components/Profile';
import { apiPrivate } from '@/lib/axios/private';
import ModalShell from '../ModalShell';

const mockHeader = Header as unknown as jest.MockedComponent<typeof Header>;
const mockFooter = Footer as unknown as jest.MockedComponent<typeof Footer>;
const mockProfile = Profile as unknown as jest.MockedComponent<typeof Profile>;
const mockApiPrivate = apiPrivate as jest.Mocked<typeof apiPrivate>;

function lastProfileProps() {
  const calls = mockProfile.mock.calls;
  return calls[calls.length - 1][0];
}

describe('ModalShell', () => {
  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('renderiza el Header con onProfileToggle', () => {
    render(
      <ModalShell>
        <div data-testid='child'>Contenido</div>
      </ModalShell>,
    );
    expect(mockHeader).toHaveBeenCalled();
    const headerProps = mockHeader.mock.calls[0][0];
    expect(typeof headerProps.onProfileToggle).toBe('function');
  });

  it('renderiza los hijos pasados como children', () => {
    render(
      <ModalShell>
        <div data-testid='child'>Contenido</div>
      </ModalShell>,
    );
    expect(screen.getByTestId('child')).toHaveTextContent('Contenido');
  });

  it('renderiza el Footer', () => {
    render(<ModalShell />);
    expect(mockFooter).toHaveBeenCalled();
  });

  it('renderiza el Profile inicialmente con isActive false', async () => {
    mockApiPrivate.get.mockResolvedValue({
      data: { id: 1, email: 'santiagomout5@gmail.com', name: 'Santiago', admin: false },
    });
    render(<ModalShell />);
    expect(mockProfile).toHaveBeenCalled();
    await act(async () => {});
    const props = lastProfileProps();
    expect(props.isActive).toBe(false);
    expect(props.name).toBe('Santiago');
    expect(props.email).toBe('santiagomout5@gmail.com');
  });

  it('muestra el profile al alternar y lo oculta al alternar de nuevo', () => {
    render(<ModalShell />);
    expect(lastProfileProps().isActive).toBe(false);

    const toggle = mockHeader.mock.calls[0][0].onProfileToggle;
    act(() => {
      toggle();
    });
    expect(lastProfileProps().isActive).toBe(true);

    act(() => {
      toggle();
    });
    expect(lastProfileProps().isActive).toBe(false);
  });

  it('pasa onClose como una función al profile', () => {
    render(<ModalShell />);
    const props = lastProfileProps();
    expect(typeof props.onClose).toBe('function');
  });
});

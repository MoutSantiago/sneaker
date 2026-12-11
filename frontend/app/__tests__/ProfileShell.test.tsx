import { render, screen, cleanup } from '@testing-library/react';

jest.mock('@/app/lib/modal-store', () => ({
  useModalStore: jest.fn(),
  setModalOffsets: jest.fn(),
}));
jest.mock('@/components/Profile', () => jest.fn(() => null));

import { useModalStore } from '@/app/lib/modal-store';
import Profile from '@/components/Profile';
import ProfileShell from '../ProfileShell';

const mockUseModalStore = useModalStore as jest.MockedFunction<typeof useModalStore>;
const mockProfile = Profile as unknown as jest.MockedComponent<typeof Profile>;

describe('ProfileShell', () => {
  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('no renderiza el perfil cuando el modal está cerrado', () => {
    mockUseModalStore.mockReturnValue({
      state: 'closed',
      offsets: { top: 0, bottom: 0 },
      toggle: jest.fn(),
    });
    render(<ProfileShell />);
    expect(mockProfile).not.toHaveBeenCalled();
    expect(screen.queryByText('Santiago')).not.toBeInTheDocument();
  });

  it('renderiza el perfil cuando el estado es open', () => {
    const toggle = jest.fn();
    mockUseModalStore.mockReturnValue({
      state: 'open',
      offsets: { top: 80, bottom: 40 },
      toggle,
    });
    render(<ProfileShell />);
    expect(mockProfile).toHaveBeenCalledTimes(1);
    const props = mockProfile.mock.calls[0][0];
    expect(props.isActive).toBe(true);
    expect(props.offsets).toEqual({ top: 80, bottom: 40 });
    expect(props.state).toBe('open');
    expect(props.onClose).toBe(toggle);
  });

  it('renderiza el perfil cuando el estado es closing', () => {
    mockUseModalStore.mockReturnValue({
      state: 'closing',
      offsets: { top: 0, bottom: 0 },
      toggle: jest.fn(),
    });
    render(<ProfileShell />);
    expect(mockProfile).toHaveBeenCalledTimes(1);
    const props = mockProfile.mock.calls[0][0];
    expect(props.isActive).toBe(true);
    expect(props.state).toBe('closing');
  });

  it('pasa los offsets y el nombre fijos al perfil', () => {
    mockUseModalStore.mockReturnValue({
      state: 'open',
      offsets: { top: 10, bottom: 20 },
      toggle: jest.fn(),
    });
    render(<ProfileShell />);
    const props = mockProfile.mock.calls[0][0];
    expect(props.name).toBe('Santiago');
    expect(props.email).toBe('santiagomout5@gmail.com');
    expect(props.offsets).toEqual({ top: 10, bottom: 20 });
  });
});

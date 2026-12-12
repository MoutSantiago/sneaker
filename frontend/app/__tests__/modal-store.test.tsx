import { render, screen, cleanup, act, fireEvent } from '@testing-library/react';
import {
  setModalState,
  getModalState,
  setModalOffsets,
  getModalOffsets,
  toggleModal,
  useModalStore,
} from '../lib/modal-store';

function TestComponent() {
  const store = useModalStore();
  return (
    <div>
      <span data-testid='state'>{store.state}</span>
      <span data-testid='top'>{store.offsets.top}</span>
      <span data-testid='bottom'>{store.offsets.bottom}</span>
      <button data-testid='toggle' onClick={store.toggle}>
        toggle
      </button>
    </div>
  );
}

describe('modal-store', () => {
  beforeEach(() => {
    setModalState('closed');
    setModalOffsets(0, 0);
  });

  afterEach(() => {
    cleanup();
  });

  describe('funciones puras', () => {
    it('el estado inicial es closed', () => {
      expect(getModalState()).toBe('closed');
    });

    it('setModalState cambia el estado', () => {
      setModalState('open');
      expect(getModalState()).toBe('open');
      setModalState('closing');
      expect(getModalState()).toBe('closing');
      setModalState('closed');
      expect(getModalState()).toBe('closed');
    });

    it('getModalOffsets devuelve { top: 0, bottom: 0 } al inicio', () => {
      expect(getModalOffsets()).toEqual({ top: 0, bottom: 0 });
    });

    it('setModalOffsets actualiza los offsets', () => {
      setModalOffsets(120, 60);
      expect(getModalOffsets()).toEqual({ top: 120, bottom: 60 });
    });
  });

  describe('toggleModal', () => {
    it('abre el modal desde closed', () => {
      toggleModal();
      expect(getModalState()).toBe('open');
    });

    it('cierra el modal pasando por closing tras 300 ms', () => {
      jest.useFakeTimers();
      toggleModal(); // closed -> open
      expect(getModalState()).toBe('open');
      toggleModal(); // open -> closing, programa el setTimeout
      expect(getModalState()).toBe('closing');
      jest.advanceTimersByTime(300);
      expect(getModalState()).toBe('closed');
      jest.useRealTimers();
    });
  });

  describe('useModalStore', () => {
    it('retorna el estado actual', () => {
      setModalState('open');
      render(<TestComponent />);
      expect(screen.getByTestId('state')).toHaveTextContent('open');
    });

    it('se vuelve a renderizar cuando cambia el estado', () => {
      render(<TestComponent />);
      expect(screen.getByTestId('state')).toHaveTextContent('closed');
      act(() => {
        setModalState('open');
      });
      expect(screen.getByTestId('state')).toHaveTextContent('open');
    });

    it('retorna los offsets actuales', () => {
      setModalOffsets(50, 25);
      render(<TestComponent />);
      expect(screen.getByTestId('top')).toHaveTextContent('50');
      expect(screen.getByTestId('bottom')).toHaveTextContent('25');
    });

    it('toggle cambia el estado desde el componente', () => {
      render(<TestComponent />);
      fireEvent.click(screen.getByTestId('toggle'));
      expect(screen.getByTestId('state')).toHaveTextContent('open');
    });
  });
});

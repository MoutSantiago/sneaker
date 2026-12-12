import { useState, useEffect, useCallback } from 'react';

type ModalState = 'closed' | 'open' | 'closing';

let modalState: ModalState = 'closed';
let offsetTop = 0;
let offsetBottom = 0;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function setModalState(next: ModalState) {
  modalState = next;
  notify();
}

export function getModalState() {
  return modalState;
}

export function setModalOffsets(top: number, bottom: number) {
  offsetTop = top;
  offsetBottom = bottom;
  notify();
}

export function getModalOffsets() {
  return { top: offsetTop, bottom: offsetBottom };
}

export function toggleModal() {
  if (modalState === 'closed') {
    setModalState('open');
  } else {
    setModalState('closing');
    setTimeout(() => {
      setModalState('closed');
    }, 300);
  }
}

export function useModalStore() {
  const [, setForce] = useState(0);
  const forceUpdate = useCallback(() => setForce((x) => x + 1), []);

  useEffect(() => {
    listeners.add(forceUpdate);
    return () => listeners.delete(forceUpdate);
  }, [forceUpdate]);

  return {
    isOpen: modalState !== 'closed',
    state: modalState,
    offsets: getModalOffsets(),
    toggle: toggleModal,
  };
}

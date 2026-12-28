'use client';

import { useCallback, useEffect } from 'react';
import type {
  ChangeEvent,
  FormEvent,
  KeyboardEvent,
  MouseEvent,
  Ref,
} from 'react';
import SearchInput from './SearchInput';
import styles from './Header.module.css';

export interface SearchOverlayProps {
  isOpen: boolean;
  query: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  onSearch: (text: string) => void;
  onClear: () => void;
  inputRef: Ref<HTMLInputElement>;
}

export function SearchOverlay({
  isOpen,
  query,
  onChange,
  onSubmit,
  onClose,
  onSearch,
  onClear,
  inputRef,
}: SearchOverlayProps) {
  // Foco en el input al abrir el buscador
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
  }, [isOpen, inputRef]);

  // Cerrar con la tecla Escape
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  // Cierra solo si se hace click en el fondo oscuro, no dentro de la tarjeta
  const handleOverlayClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
    [onClose],
  );

  if (!isOpen) return null;

  return (
    <div
      className={styles['search--overlay']}
      onClick={handleOverlayClick}
      data-testid='search-overlay'
    >
      <div
        className={styles['search--modal']}
        role='dialog'
        aria-modal='true'
        aria-labelledby='search-title'
        data-testid='header-search-container'
      >
        <h2 id='search-title' className={styles['search--label']}>
          Busca tu producto
        </h2>

        <SearchInput
          value={query}
          onChange={onChange}
          onSubmit={onSubmit}
          inputRef={inputRef}
        />

        {query.trim().length > 0 && (
          <div className={styles['search--dropdown']} data-testid='search-dropdown'>
            <p
              className={styles['search--dropdown__item']}
              onClick={() => onSearch(query)}
            >
              Buscar &quot;{query}&quot;
            </p>
            <p
              className={styles['search--dropdown__item']}
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
            >
              Limpiar búsqueda
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState, useTransition } from 'react';
import SearchInput from '@/components/SearchInput';
import type { CatalogSearchProps } from '@/types';

/**
 * Buscador del catálogo. Al enviarlo avisa al padre con `onSearch` para consultar la API con
 * el nuevo texto de búsqueda. No reemplaza la URL ni recarga la página.
 * El texto se inicia una sola vez con el valor de `query.q`.
 *
 * @component
 * @param {CatalogSearchProps} props - Props del buscador
 * @param {CatalogQuery} props.query - Selección actual del catálogo
 * @param {(q: string | undefined) => void} props.onSearch - Se llama al enviar la búsqueda
 * @returns {JSX.Element} Campo de búsqueda
 */
export default function CatalogSearch({
  query,
  onSearch,
}: CatalogSearchProps & { onSearch: (q: string | undefined) => void }) {
  const [text, setText] = useState(query.q ?? '');
  const [, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = text.trim();

    startTransition(() => {
      onSearch(value || undefined);
    });
  };

  return (
    <SearchInput
      value={text}
      onChange={(event) => setText(event.target.value)}
      onSubmit={handleSubmit}
    />
  );
}

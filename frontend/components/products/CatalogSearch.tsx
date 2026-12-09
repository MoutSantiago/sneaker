'use client';

import { useState, useTransition } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import SearchInput from '@/components/SearchInput';
import { buildSearchHref } from '@/lib/catalog-query';
import type { CatalogSearchProps } from '@/types';

/**
 * Buscador del catálogo. Al enviarlo cambia el texto de búsqueda de la URL y conserva los
 * filtros y el orden. Si se envía vacío, quita la búsqueda.
 * El texto se inicia una sola vez: quien lo usa debe darle un `key` que cambie con `q`,
 * así el campo se actualiza cuando la búsqueda cambia desde otro lugar (por ejemplo el header).
 *
 * @component
 * @param {CatalogSearchProps} props - Props del buscador
 * @param {CatalogQuery} props.query - Selección actual del catálogo
 * @returns {JSX.Element} Campo de búsqueda
 */
export default function CatalogSearch({ query }: CatalogSearchProps) {
  const router = useRouter();
  const [text, setText] = useState(query.q ?? '');
  const [, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = text.trim();

    startTransition(() => {
      router.push(buildSearchHref({ ...query, q: value || undefined }), { scroll: false });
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

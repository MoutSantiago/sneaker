import Image from 'next/image';
import searchIcon from '@/public/search.svg';
import type { SearchInputProps } from '@/types';
import styles from './SearchInput.module.css';

/**
 * Campo de búsqueda con lupa. Es el mismo del header y del catálogo.
 * No guarda estado ni navega: el componente que lo usa decide qué hacer al escribir y al enviar.
 *
 * @component
 * @param {SearchInputProps} props - Props del campo
 * @param {string} props.value - Texto actual
 * @param {ChangeEventHandler<HTMLInputElement>} props.onChange - Cambio del texto
 * @param {FormEventHandler<HTMLFormElement>} props.onSubmit - Envío del formulario
 * @param {Ref<HTMLInputElement>} [props.inputRef] - Referencia al input
 * @param {string} [props.placeholder] - Texto de ayuda
 * @returns {JSX.Element} Formulario con el campo y el botón de la lupa
 */
export default function SearchInput({
  value,
  onChange,
  onSubmit,
  inputRef,
  placeholder = '¿Qué estás buscando?',
}: SearchInputProps) {
  return (
    <form className={styles['search']} onSubmit={onSubmit} data-testid='header-search'>
      <div className={styles['search__group']}>
        <button
          type='submit'
          className={styles['search__button']}
          aria-label='Buscar'
          data-testid='search-submit'
        >
          <Image src={searchIcon} alt='Lupa de búsqueda' width={16} height={16} />
        </button>
        <input
          ref={inputRef}
          className={styles['search__input']}
          type='search'
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          data-testid='header-search-input'
        />
      </div>
    </form>
  );
}

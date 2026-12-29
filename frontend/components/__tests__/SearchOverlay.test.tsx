import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SearchOverlay } from '../SearchOverlay';

const defaultProps = {
  isOpen: true,
  query: '',
  onChange: jest.fn(),
  onSubmit: jest.fn(),
  onClose: jest.fn(),
  onSearch: jest.fn(),
  onClear: jest.fn(),
  inputRef: { current: null } as React.Ref<HTMLInputElement>,
};

const renderOverlay = (props: Partial<typeof defaultProps> = {}) =>
  render(<SearchOverlay {...defaultProps} {...props} />);

describe('SearchOverlay', () => {
  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('no renderiza nada cuando está cerrado', () => {
    renderOverlay({ isOpen: false });
    expect(screen.queryByTestId('search-overlay')).not.toBeInTheDocument();
  });

  it('renderiza el buscador con label e input', () => {
    renderOverlay();
    expect(screen.getByTestId('search-overlay')).toBeInTheDocument();
    expect(screen.getByText('Busca tu producto')).toBeInTheDocument();
    expect(screen.getByTestId('header-search-input')).toBeInTheDocument();
  });

  it('propaga cambios y envío al SearchInput', () => {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    renderOverlay({ onChange, onSubmit });
    fireEvent.change(screen.getByTestId('header-search-input'), {
      target: { value: 'nike' },
    });
    expect(onChange).toHaveBeenCalled();
    fireEvent.submit(screen.getByTestId('header-search'));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('muestra el dropdown con buscar y limpiar cuando hay query', () => {
    renderOverlay({ query: 'nike' });
    expect(screen.getByTestId('search-dropdown')).toBeInTheDocument();
    expect(screen.getByText('Buscar "nike"')).toBeInTheDocument();
    expect(screen.getByText('Limpiar búsqueda')).toBeInTheDocument();
  });

  it('llama a onSearch al hacer click en Buscar', () => {
    const onSearch = jest.fn();
    renderOverlay({ query: 'nike', onSearch });
    fireEvent.click(screen.getByText('Buscar "nike"'));
    expect(onSearch).toHaveBeenCalledWith('nike');
  });

  it('llama a onClear y enfoca el input al hacer click en Limpiar búsqueda', () => {
    const onClear = jest.fn();
    renderOverlay({ query: 'nike', onClear });
    const input = screen.getByTestId('header-search-input');
    const focusSpy = jest.spyOn(input, 'focus');
    fireEvent.click(screen.getByText('Limpiar búsqueda'));
    expect(onClear).toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalled();
    focusSpy.mockRestore();
  });

  it('cierra con la tecla Escape', () => {
    const onClose = jest.fn();
    renderOverlay({ onClose });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('no cierra con una tecla distinta a Escape', () => {
    const onClose = jest.fn();
    renderOverlay({ onClose });
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();
  });
});

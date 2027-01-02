import { ChangeEventHandler, FormEventHandler, ReactNode, Ref } from 'react';
import type { OrderSummaryItem } from './cart';
import type {
  CatalogFiltersResponse,
  CatalogQuery,
  CatalogResponse,
  FilterOption,
  ProductType,
  SortField,
  SortOrder,
} from './catalog';
import type { ProductPromotion } from './product';
import type { ActivePromotion } from '@/lib/promotions';

/**
 * Props del componente ProductCard.
 * @interface ProductCardProps
 */
export interface ProductCardProps {
  id: number;
  model: string;
  description: string;
  price: number;
  image?: {
    width: number | null;
    height: number | null;
    url: string;
  };
  colors: string[];
  color: string;
  stock?: number;
  /** ID de la variante a agregar al carrito. Si no se provee, el ícono del carrito navega a /cart. */
  variantId?: number;
  /** Talle de la variante representativa cuya imagen se muestra. */
  size?: number;
  /** Si la variante ya está en el carrito del usuario. El botón navega al carrito con colores invertidos. */
  inCart?: boolean;
  /** Campos de promoción que envía el backend. */
  promotion?: ProductPromotion;
  /** Tipo de producto: define el ícono de la etiqueta de promoción. */
  type?: ProductType;
}

/** Props del componente PromoTag. */
export interface PromoTagProps {
  /** Sin precios (promoción general), la etiqueta muestra solo el porcentaje. */
  promotion: Pick<ActivePromotion, 'percentage'> & Partial<ActivePromotion>;
  type?: ProductType;
  /** Muestra solo el ícono y el porcentaje. */
  compact?: boolean;
}

/** Props del componente ProductTypeIcon. */
export interface ProductTypeIconProps {
  type: ProductType;
}

/**
 * Props del componente SaleCard.
 * @interface SaleCardProps
 */
export interface SaleCardProps {
  id: number;
  title: string;
  percentage: number;
  description: string;
  image: string;
}

/**
 * Props del componente ComboCard.
 * @interface ComboCardProps
 */
export interface ComboCardProps {
  id: number;
  title: string;
  price: number;
  description: string;
  images: string[];
}

/**
 * Props del componente UsageCard.
 * @interface UsageCardProps
 */
export interface UsageCardProps {
  id: number;
  title: string;
  image?: {
    width: number | null;
    height: number | null;
    url: string;
  };
}

/**
 * Props del componente Title.
 * @interface TitleProps
 */
export interface TitleProps {
  title: string;
  subtitle?: string;
}

/**
 * Props del componente Carousel.
 * @interface CarouselProps
 */
export interface CarouselProps {
  children: ReactNode;
  gap?: number;
  showArrows?: boolean;
  className?: string;
}

/**
 * Props para el componente ButtonLink.
 */
export interface ButtonLinkProps {
  href: string;
  text: string;
}

/**
 * Props del componente ProductGrid.
 * @interface ProductGridProps
 */
export interface ProductGridProps {
  /** Primera página de productos, ya cargada en el servidor. */
  initial: CatalogResponse;
  /** Filtros y orden que se aplican al pedir más páginas. */
  query: CatalogQuery;
  /** Tipos de producto para filtrar en cliente (opcional). Si se omite, se muestran todos. */
  types?: ProductType[];
}

/**
 * Props del componente TypeChips.
 * @interface TypeChipsProps
 */
export interface TypeChipsProps {
  /** Filtros y orden actuales: define qué chip está activo y se conserva al cambiar de chip. */
  query: CatalogQuery;
  /** Opciones del filtro por tipo con sus contadores (de GET /products/filters). */
  types: FilterOption[];
  /** Se llama al elegir un chip de tipo. Filtra en cliente, sin llamar a la API. */
  onChange: (types: ProductType[]) => void;
}

/**
 * Props del componente FiltersPanel.
 * @interface FiltersPanelProps
 */
export interface FiltersPanelProps {
  /** Filtros y orden actuales: define qué opciones están tildadas. */
  query: CatalogQuery;
  /** Opciones de cada grupo con sus contadores (de GET /products/filters). */
  filters: CatalogFiltersResponse;
  /** Se llama al cambiar un filtro del panel. No toca la URL, solo avisa al padre. */
  onChange: (next: CatalogQuery) => void;
}

/**
 * Props del componente RangeFilter.
 * @interface RangeFilterProps
 */
export interface RangeFilterProps {
  /** Identifica el rango; se usa en los data-testid. */
  name: 'price' | 'size';
  /** Nombre del rango, por ejemplo "Precio" o "Talle". */
  label: string;
  /** Mínimo, máximo y paso del slider. */
  bounds: { min: number; max: number; step: number };
  /** Mínimo elegido en la URL; sin valor significa "sin límite". */
  selectedMin?: number;
  /** Máximo elegido en la URL; sin valor significa "sin límite". */
  selectedMax?: number;
  /** Texto que va antes de cada valor, por ejemplo "$ ". */
  prefix?: string;
  /** Cantidad de productos que cumplen la selección actual. */
  total: number;
  /** Se llama al soltar el slider con los nuevos límites; sin valor significa "sin límite". */
  onCommit: (min: number | undefined, max: number | undefined) => void;
}

/**
 * Props del componente SortSelect.
 * @interface SortSelectProps
 */
export interface SortSelectProps {
  /** Filtros y orden actuales: define la opción elegida y se conserva al cambiar el orden. */
  query: CatalogQuery;
  /** Se llama al cambiar el orden. No toca la URL, solo avisa al padre. */
  onChange: (sortBy: SortField, order: SortOrder) => void;
}

/**
 * Props para el compoente Review
 */
export interface ReviewProps {
  name: string;
  text: string;
  date: Date;
  stars: number;
}

/**
 * Props del componente SearchInput.
 * @interface SearchInputProps
 */
export interface SearchInputProps {
  /** Texto actual del campo (el padre guarda el estado). */
  value: string;
  /** Se llama cada vez que cambia el texto. */
  onChange: ChangeEventHandler<HTMLInputElement>;
  /** Se llama al enviar el formulario (Enter o clic en la lupa). */
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Referencia al input, por si el padre necesita enfocarlo. */
  inputRef?: Ref<HTMLInputElement>;
  /** Texto de ayuda del campo. Por defecto "¿Qué estás buscando?". */
  placeholder?: string;
}

/**
 * Props del componente CatalogSearch.
 * @interface CatalogSearchProps
 */
export interface CatalogSearchProps {
  /** Selección actual del catálogo: el campo muestra su texto de búsqueda y la conserva. */
  query: CatalogQuery;
  /** Se llama al enviar la búsqueda. No toca la URL, solo avisa al padre. */
  onSearch: (q: string | undefined) => void;
}

/**
 * Props del componente CatalogLayout.
 * @interface CatalogLayoutProps
 */
export interface CatalogLayoutProps {
  /** Selección actual del catálogo (para el buscador). */
  query: CatalogQuery;
  /** Panel de filtros; se muestra u oculta con el botón de la barra. */
  panel: ReactNode;
  /** Encabezado y grilla de resultados. */
  children: ReactNode;
  /** Se llama al enviar el buscador. No toca la URL, solo avisa al padre. */
  onSearch: (q: string | undefined) => void;
}

/**
 * Props del componente OrderSummary.
 * @interface OrderSummaryProps
 */
export interface OrderSummaryProps {
  /** Ítems del carrito; de acá salen las filas y el subtotal. */
  items: OrderSummaryItem[];
  /** Costo de envío en pesos. */
  shipping: number;
  /** Descuento en pesos, como número positivo: el resumen lo muestra restando. */
  discount: number;
}

export interface ProfileProps {
  isActive: boolean;
  name: string;
  email: string;
  onClose?: () => void;
  offsets?: { top: number; bottom: number };
}

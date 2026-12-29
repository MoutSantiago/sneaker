import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CatalogQueryDto, PRODUCT_TYPES } from './dto/catalog-query.dto';
import { CatalogProduct, ReturnProductsDto } from './dto/return-product.dto';
import { ReturnFiltersDto } from './dto/return-filters.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { product, product_variant } from '../generated/prisma/client';
import { ProductsQueryDto } from './dto/products-query.dto';
import { color_t, product_type, sale_type } from '../generated/prisma/enums';
import { product_variantWhereInput, productWhereInput } from '../generated/prisma/models';

/** Datos de una imagen tal como vienen de la base. */
type VariantImage = { width: number | null; height: number | null; object_key: string };

/**
 * Producto con sus variantes visibles y la imagen de cada una
 * (forma del resultado de `getMany` con el `include`).
 */
type ProductWithVariants = product & {
  product_variant: (product_variant & { image: VariantImage | null })[];
};

/**
 * Convierte un valor numérico de la base (por ejemplo un Decimal) en number.
 *
 * @param value - Valor devuelto por Prisma, o null si no hay datos.
 * @returns El número, o null si no había valor.
 */
function toNumberOrNull(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

/**
 * Servicio del catálogo de productos: filtros, listado y búsqueda.
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bucket: StorageService,
  ) {}

  /**
   * Genera el filtro de rango de precio de un producto.
   *
   * @param minPrice - Precio mínimo, si se pidió.
   * @param maxPrice - Precio máximo, si se pidió.
   * @returns Filtro con `price`, o un objeto vacío si no se pidió ningún extremo.
   */
  private buildPriceFilter(minPrice?: number, maxPrice?: number): productWhereInput {
    if (minPrice === undefined && maxPrice === undefined) {
      return {};
    }

    return {
      price: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    };
  }

  /**
   * Genera los filtros de las variantes en base a las queries de filtrado.
   *
   * @param query Datos de filtrado.
   * @returns Filtros generados.
   */
  buildProductVariantFilters(query: ProductsQueryDto): product_variantWhereInput {
    const { brand, size, color, minPrice, maxPrice, type, usage } = query;

    return {
      product: {
        ...(brand && {
          brand: {
            name: {
              contains: brand,
              mode: 'insensitive',
            },
          },
        }),

        ...(type && { type: type as product_type }),

        ...(usage && {
          product_use: {
            some: {
              usage: {
                name: {
                  contains: usage,
                  mode: 'insensitive',
                },
              },
            },
          },
        }),

        ...this.buildPriceFilter(minPrice, maxPrice),
      },

      ...(size !== undefined && { size }),

      ...(color && {
        color: { equals: color as color_t },
      }),
    };
  }

  /**
   * Genera el filtro de búsqueda por texto sobre los productos.
   *
   * Separa el texto en palabras. Cada palabra debe aparecer en el modelo o en el
   * nombre de la marca (sin distinguir mayúsculas) y todas las palabras deben cumplirse.
   * Con los campos del catálogo, cada palabra también puede aparecer en la descripción,
   * en una categoría, en una etiqueta o en un uso.
   *
   * @param q - Texto de búsqueda ya validado y sin espacios en los extremos.
   * @param includeCatalogFields - Si es true, amplía la búsqueda con los campos del catálogo.
   * @returns Filtro de Prisma para la tabla de productos.
   */
  private buildSearchFilter(q: string, includeCatalogFields = false): productWhereInput {
    const terms = q.split(/\s+/).filter(Boolean);

    return {
      AND: terms.map((term): productWhereInput => ({
        OR: [
          { model: { contains: term, mode: 'insensitive' } },
          { brand: { name: { contains: term, mode: 'insensitive' } } },
          ...(includeCatalogFields
            ? ([
                { description: { contains: term, mode: 'insensitive' } },
                {
                  has_category: {
                    some: { category: { name: { contains: term, mode: 'insensitive' } } },
                  },
                },
                { has_tag: { some: { tag: { name: { contains: term, mode: 'insensitive' } } } } },
                {
                  product_use: {
                    some: { usage: { name: { contains: term, mode: 'insensitive' } } },
                  },
                },
              ] satisfies productWhereInput[])
            : []),
        ],
      })),
    };
  }

  /**
   * Genera el filtro de rango para el talle de una variante.
   *
   * @param minSize Talle mínimo, si se pidió.
   * @param maxSize Talle máximo, si se pidió.
   * @returns Filtro `gte`/`lte` de Prisma, o undefined si no se pidió ningún extremo.
   */
  private buildSizeRange(
    minSize?: number,
    maxSize?: number,
  ): { gte?: number; lte?: number } | undefined {
    if (minSize === undefined && maxSize === undefined) {
      return undefined;
    }

    return {
      ...(minSize !== undefined && { gte: minSize }),
      ...(maxSize !== undefined && { lte: maxSize }),
    };
  }

  /**
   * Genera el filtro de productos del catálogo en base a las queries.
   *
   * Marca, tipo, uso, categoría y color aceptan varios valores: el producto pasa
   * si coincide EXACTAMENTE con alguno de ellos. El color y el rango de talle se
   * evalúan sobre la misma variante, y solo cuentan las variantes visibles
   * (priority > 0). Una lista vacía o ausente no filtra.
   *
   * El texto de búsqueda (q) pide que cada palabra esté en el modelo, la marca, la
   * descripción, una categoría, una etiqueta o un uso.
   *
   * @param query Queries de filtrado del catálogo.
   * @returns Filtro de Prisma para la tabla de productos.
   */
  private buildCatalogFilter(query: CatalogQueryDto): productWhereInput {
    const { q, brand, type, usage, category, color, minSize, maxSize, minPrice, maxPrice } = query;
    const sizeRange = this.buildSizeRange(minSize, maxSize);
    const hasColor = color !== undefined && color.length > 0;

    return {
      ...(q ? this.buildSearchFilter(q, true) : {}),

      ...(brand?.length ? { brand: { name: { in: brand } } } : {}),

      ...(type?.length ? { type: { in: type } } : {}),

      ...(usage?.length ? { product_use: { some: { usage: { name: { in: usage } } } } } : {}),

      ...(category?.length
        ? { has_category: { some: { category: { name: { in: category } } } } }
        : {}),

      ...(sizeRange || hasColor
        ? {
            product_variant: {
              some: {
                priority: { gt: 0 },
                ...(sizeRange && { size: sizeRange }),
                ...(hasColor && { color: { in: color as color_t[] } }),
              },
            },
          }
        : {}),

      ...this.buildPriceFilter(minPrice, maxPrice),
    };
  }

  /**
   * Convierte la imagen de la base al formato de respuesta, con su URL pública.
   *
   * @param image - Imagen de la variante, si tiene.
   * @returns Ancho, alto y URL, o undefined si no hay imagen.
   */
  toVariantImage(image?: VariantImage | null) {
    return image
      ? {
          width: image.width,
          height: image.height,
          url: this.bucket.publicUrl(image.object_key),
        }
      : undefined;
  }

  /**
   * Convierte un producto con sus variantes en el formato que consume la grilla.
   *
   * Elige la variante que representa al producto: si se filtró por color, solo cuentan las
   * variantes de esos colores (así la imagen coincide con el filtro). Entre ellas toma la
   * primera con imagen (llegan ordenadas por prioridad descendente) o, si ninguna tiene
   * imagen, la primera. Además lista los colores en que se vende el producto.
   *
   * @param productWithVariants - Producto con sus variantes visibles e imágenes.
   * @param selectedColors - Colores elegidos en el filtro (vacío si no se filtró por color).
   * @returns Producto con su imagen, el color de esa imagen y todos sus colores.
   */
  private toCatalogProduct(
    { product_variant: variants, ...rest }: ProductWithVariants,
    selectedColors: string[] = [],
    selectedSize?: number,
  ): CatalogProduct & { variantId: number | undefined; size?: number } {
    const colors = [...new Set(variants.map((variant) => variant.color))];

    // Cuando se filtró por un talle exacto, priorizar variantes de ese talle para
    // que la imagen y el talle que se muestran coincidan con el filtro elegido.
    const sizeVariants =
      selectedSize !== undefined
        ? variants.filter((variant) => Number(variant.size) === selectedSize)
        : variants;
    const candidatesBySize = sizeVariants.length > 0 ? sizeVariants : variants;

    const matching = candidatesBySize.filter((variant) => selectedColors.includes(variant.color));
    const candidates = matching.length > 0 ? matching : candidatesBySize;
    const shown = candidates.find((variant) => variant.image) ?? candidates[0];
    const image = shown?.image;

    return {
      ...rest,
      variantId: shown?.id,
      size: shown?.size == null ? undefined : Number(shown.size),
      colors,
      color: shown?.color,
      image: this.toVariantImage(image),
    };
  }

  /**
   * Obtiene los colores de cada uno de los productos indicados.
   *
   * @param productIds - IDs de los productos.
   * @returns Mapa de id de producto a su lista de colores.
   */
  async loadColorsByProduct(productIds: number[]): Promise<Map<number, string[]>> {
    const colorRows = await this.prisma.product_variant.findMany({
      where: { product_id: { in: productIds } },
      select: { product_id: true, color: true },
      distinct: ['product_id', 'color'],
    });
    const colorsByProduct = new Map<number, string[]>();
    for (const row of colorRows) {
      if (!colorsByProduct.has(row.product_id)) {
        colorsByProduct.set(row.product_id, []);
      }
      colorsByProduct.get(row.product_id)!.push(row.color);
    }
    return colorsByProduct;
  }

  /**
   * Marca cada variante con el campo `inCart` indicando si pertenece al carrito
   * propio del usuario autenticado.
   *
   * - Si no hay `userId` (usuario no autenticado), todas las variantes reciben
   *   `inCart: false`.
   * - Si hay `userId`, consulta los ítems del carrito de ese usuario y marca
   *   `inCart: true` solo en las variantes que estén presentes.
   *
   * @param variants - Variantes a enriquecer (deben tener `id`).
   * @param userId - ID del usuario autenticado, o undefined si no hay sesión.
   * @returns Variantes con el campo `inCart` agregado.
   */
  async markInCart<T extends { id: number }>(
    variants: T[],
    userId?: number,
  ): Promise<(T & { inCart: boolean })[]> {
    if (!userId) {
      return variants.map((variant) => ({ ...variant, inCart: false }));
    }

    const cart = await this.prisma.cart.findUnique({
      where: { user_id: userId },
      select: { id: true },
    });

    let cartVariantIds: number[] = [];
    if (cart) {
      const items = await this.prisma.cart_item.findMany({
        where: { cart_id: cart.id },
        select: { product_variant_id: true },
      });
      cartVariantIds = items.map((item) => item.product_variant_id);
    }

    const cartVariantIdSet = new Set(cartVariantIds);

    return variants.map((variant) => ({
      ...variant,
      inCart: cartVariantIdSet.has(variant.id),
    }));
  }

  /**
   * Busca la promoción vigente con mayor descuento aplicable a un producto.
   *
   * Una promoción aplica cuando su fecha de inicio es menor o igual a hoy,
   * su fecha de fin es mayor o igual a hoy y alguna de sus reglas coincide
   * con la marca, categoría, etiqueta o uso del producto. Si hay varias
   * promociones vigentes, se aplica la que tenga mayor descuento.
   *
   * @param product - Producto con sus relaciones de marca, categorías, etiquetas y usos.
   * @returns El precio y porcentaje de descuento, o undefined si no hay promoción.
   */
  async getPromotionForProduct(product: {
    brand_id: number;
    price: unknown;
    has_category?: { category_id: number }[];
    has_tag?: { tag_id: number }[];
    product_use?: { usage_id: number }[];
  }): Promise<{ sale_price: number; sale_percentage: number } | undefined> {
    const now = new Date();

    const categoryIds = product.has_category?.map((hc) => hc.category_id) ?? [];
    const tagIds = product.has_tag?.map((ht) => ht.tag_id) ?? [];
    const usageIds = product.product_use?.map((pu) => pu.usage_id) ?? [];

    const sales = await this.prisma.sale.findMany({
      where: {
        start_date: { lte: now },
        end_date: { gte: now },
        sale_rule: {
          some: {
            OR: [
              { type: sale_type.BRAND, brand_id: product.brand_id },
              ...categoryIds.map((id) => ({ type: sale_type.CATEGORY, category_id: id })),
              ...tagIds.map((id) => ({ type: sale_type.TAG, tag_id: id })),
              ...usageIds.map((id) => ({ type: sale_type.USAGE, usage_id: id })),
            ],
          },
        },
      },
      select: {
        discount_percentage: true,
      },
    });

    if (sales.length === 0) {
      return undefined;
    }

    const bestPercentage = Math.max(...sales.map((s) => Number(s.discount_percentage)));
    const originalPrice = Number(product.price);
    const salePrice = Number((originalPrice * (1 - bestPercentage / 100)).toFixed(2));

    return { sale_price: salePrice, sale_percentage: bestPercentage };
  }

  /**
   * Busca en la base de datos mediante Prisma.
   *
   * Arma el filtro con buildCatalogFilter y lo usa para consultar los productos
   * y contar el total. Por ultimo genera una estructura de retorno con la lista
   * de los productos (con su imagen) y con la información de paginación.
   *
   * @param query Queries de filtrado del catálogo.
   * @returns Lista con los productos encontrados.
   */
  async getMany(query: CatalogQueryDto, userId?: number): Promise<ReturnProductsDto> {
    const { sortBy = 'model', order = 'asc', page = 1, limit = 10 } = query;
    // Cuando el rango de talle es un único valor, se usa para elegir la variante
    // representativa que coincida con ese talle.
    const selectedSize =
      query.minSize !== undefined && query.minSize === query.maxSize ? query.minSize : undefined;

    const where = this.buildCatalogFilter(query);

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          brand: true,
          has_category: { include: { category: true } },
          has_tag: { include: { tag: true } },
          product_use: { include: { usage: true } },
          product_variant: {
            where: { priority: { gt: 0 } },
            orderBy: { priority: 'desc' },
            include: { image: true },
          },
        },
        orderBy: [{ [sortBy]: order }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.product.count({ where }),
    ]);

    const catalogProducts = products.map((item) =>
      this.toCatalogProduct(item, query.color, selectedSize),
    );

    // Marca cada producto con `inCart` usando el id de su variante representativa.
    const enriched = await this.markInCart(
      catalogProducts.map((p) => ({ id: p.variantId ?? p.id })),
      userId,
    );

    // Inyecta el precio con descuento y el porcentaje cuando hay una promoción vigente.
    const data = await Promise.all(
      catalogProducts.map(async (p, i) => {
        const promotion = await this.getPromotionForProduct(products[i]);
        return {
          ...p,
          inCart: enriched[i].inCart,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
        };
      }),
    );

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Genera el filtro del catálogo ignorando la selección de un solo grupo.
   *
   * Sirve para contar las opciones de ese grupo: cada opción se cuenta con las
   * demás selecciones activas, sin la del propio grupo.
   *
   * @param query Selección actual de filtros.
   * @param omitted Nombre del filtro que se descarta.
   * @returns Filtro de Prisma para la tabla de productos.
   */
  private buildFilterWithout(
    query: CatalogQueryDto,
    omitted: keyof CatalogQueryDto,
  ): productWhereInput {
    return this.buildCatalogFilter(Object.assign({}, query, { [omitted]: undefined }));
  }

  /**
   * Obtiene las opciones del panel de filtros del catálogo con su cantidad de productos.
   *
   * Cada grupo (tipo, marca, categoría, uso y color) cuenta los productos que cumplen
   * las demás selecciones activas, sin tener en cuenta la selección del propio grupo:
   * así se ve cuántos resultados sumaría cada opción. Los límites de precio y de talle
   * son los de todo el catálogo (solo variantes visibles) para que los sliders no se muevan.
   *
   * @param query Selección actual de filtros.
   * @returns Opciones con contadores, total de productos y límites de los rangos.
   */
  async getFilters(query: CatalogQueryDto): Promise<ReturnFiltersDto> {
    const sizeRange = this.buildSizeRange(query.minSize, query.maxSize);
    const visible = { priority: { gt: 0 } };

    const [total, types, brands, categories, usages, catalogColors, colorPairs, price, size] =
      await Promise.all([
        this.prisma.product.count({ where: this.buildCatalogFilter(query) }),

        this.prisma.product.groupBy({
          by: ['type'],
          where: this.buildFilterWithout(query, 'type'),
          _count: { _all: true },
        }),

        this.prisma.brand.findMany({
          select: {
            name: true,
            _count: {
              select: {
                product: { where: this.buildFilterWithout(query, 'brand') },
              },
            },
          },
          orderBy: { name: 'asc' },
        }),

        this.prisma.category.findMany({
          select: {
            name: true,
            _count: {
              select: {
                has_category: {
                  where: { product: this.buildFilterWithout(query, 'category') },
                },
              },
            },
          },
          orderBy: { name: 'asc' },
        }),

        this.prisma.usage.findMany({
          select: {
            name: true,
            _count: {
              select: {
                product_use: {
                  where: { product: this.buildFilterWithout(query, 'usage') },
                },
              },
            },
          },
          orderBy: { name: 'asc' },
        }),

        // Todos los colores del catálogo (para que la lista no cambie al filtrar).
        this.prisma.product_variant.groupBy({
          by: ['color'],
          where: visible,
          _count: { _all: true },
          orderBy: { color: 'asc' },
        }),

        // Un registro por cada par (color, producto) que cumple los demás filtros.
        this.prisma.product_variant.groupBy({
          by: ['color', 'product_id'],
          where: {
            ...visible,
            ...(sizeRange && { size: sizeRange }),
            product: this.buildFilterWithout(query, 'color'),
          },
          _count: { _all: true },
        }),

        this.prisma.product.aggregate({ _min: { price: true }, _max: { price: true } }),

        this.prisma.product_variant.aggregate({
          _min: { size: true },
          _max: { size: true },
          where: visible,
        }),
      ]);

    const typeCounts = new Map(types.map((row): [string, number] => [row.type, row._count._all]));

    // Cada par (color, producto) es un producto distinto: contar filas cuenta productos.
    const colorCounts = new Map<string, number>();
    for (const { color } of colorPairs) {
      colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
    }

    return {
      total,
      types: PRODUCT_TYPES.map((value) => ({ value, count: typeCounts.get(value) ?? 0 })),
      categories: categories.map((item) => ({ value: item.name, count: item._count.has_category })),
      brands: brands.map((item) => ({ value: item.name, count: item._count.product })),
      colors: catalogColors.map(({ color }) => ({
        value: color,
        count: colorCounts.get(color) ?? 0,
      })),
      usages: usages.map((item) => ({ value: item.name, count: item._count.product_use })),
      price: { min: toNumberOrNull(price._min.price), max: toNumberOrNull(price._max.price) },
      size: { min: toNumberOrNull(size._min.size), max: toNumberOrNull(size._max.size) },
    };
  }

  /**
   * Busca productos por texto en su modelo o en el nombre de su marca.
   *
   * Aplica el filtro de búsqueda, ordena por modelo y pagina igual que getMany.
   * Incluye la marca en cada producto para poder armar sugerencias completas.
   * Si no hay coincidencias devuelve una lista vacía, sin lanzar error.
   *
   * @param query - Texto de búsqueda y datos de paginación.
   * @returns Lista de productos encontrados con su información de paginación.
   */
  async search(query: SearchProductsQueryDto): Promise<ReturnProductsDto> {
    const { q, page = 1, limit = 10 } = query;
    const where = this.buildSearchFilter(q);

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: { brand: true },
        orderBy: { model: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

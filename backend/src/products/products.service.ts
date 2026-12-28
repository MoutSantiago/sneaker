import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogProduct, ReturnProductsDto } from './dto/return-product.dto';
import { CatalogQueryDto, PRODUCT_TYPES } from './dto/catalog-query.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ReturnFiltersDto } from './dto/return-filters.dto';
import { product_variantWhereInput, productWhereInput } from '../generated/prisma/models';
import { product, product_variant } from '../generated/prisma/client';
import { color_t, product_type, sale_type } from '../generated/prisma/enums';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { ReturnHeaderFiltersDto } from './dto/return-header-filters.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { StorageService } from '../storage/storage.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
import { ReturnFullPorductDto } from './dto/return-full-product.dto';

/**
 * Producto con sus variantes visibles y la imagen de cada una
 * (forma del resultado de `getMany` con el `include`).
 */
type ProductWithVariants = product & {
  product_variant: (product_variant & {
    image: { width: number | null; height: number | null; object_key: string } | null;
  })[];
};

/**
 * Objeto que tiene al menos id y stock, suficiente para
 * enriquecer con el stock disponible calculado por StockAvailabilityService.
 */
type HasIdAndStock = { id: number; stock: number };

/**
 * Convierte un valor numérico de la base (por ejemplo un Decimal) en number.
 *
 * @param value - Valor devuelto por Prisma, o null si no hay datos.
 * @returns El número, o null si no había valor.
 */
function toNumberOrNull(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bucket: StorageService,
    private readonly stockAvailability: StockAvailabilityService,
  ) {}

  /**
   * Enriquece variantes con el stock disponible (stock de BD menos reservas
   * activas). Opcionalmente descarta las que quedan con 0 disponibles.
   *
   * @param variants - Variantes con id y stock
   * @param options.dropUnavailable - Si es true, quita variantes sin stock disponible
   * @returns Variantes con el campo `stock` reflejando el disponible
   */
  private async enrichWithAvailableStock<T extends HasIdAndStock>(
    variants: T[],
    { dropUnavailable = false }: { dropUnavailable?: boolean } = {},
  ): Promise<T[]> {
    const ids = variants.map((variant) => variant.id);
    const available = await this.stockAvailability.getAvailableStocks(ids);

    const enriched = variants.map((variant) => {
      const stock = available.get(variant.id) ?? variant.stock;
      return { ...variant, stock };
    });

    if (dropUnavailable) {
      return enriched.filter((variant) => variant.stock > 0);
    }

    return enriched;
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
  private async markInCart<T extends { id: number }>(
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
   * Genera los filtros de las variantes en base a las queries de filtrado.
   *
   * @param query Datos de filtrado.
   * @returns Filtros generados.
   */
  private buildProductVariantFilters(query: ProductsQueryDto): product_variantWhereInput {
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

        ...((minPrice !== undefined || maxPrice !== undefined) && {
          price: {
            ...(minPrice !== undefined && { gte: minPrice }),
            ...(maxPrice !== undefined && { lte: maxPrice }),
          },
        }),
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
  ): CatalogProduct & { variantId: number | undefined } {
    const colors = [...new Set(variants.map((variant) => variant.color))];
    const matching = variants.filter((variant) => selectedColors.includes(variant.color));
    const candidates = matching.length > 0 ? matching : variants;
    const shown = candidates.find((variant) => variant.image) ?? candidates[0];
    const image = shown?.image;

    return {
      ...rest,
      variantId: shown?.id,
      colors,
      color: shown?.color,
      image: image
        ? {
            width: image.width,
            height: image.height,
            url: this.bucket.publicUrl(image.object_key),
          }
        : undefined,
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

      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: minPrice }),
          ...(maxPrice !== undefined && { lte: maxPrice }),
        },
      }),
    };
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

    const catalogProducts = products.map((item) => this.toCatalogProduct(item, query.color));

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

  /**
   * Busca un único producto en la base de datos con su marca y sus variantes.
   *
   * Trae la marca relacionada y todas las variantes del producto (incluyendo su imagen),
   * construye los campos del DTO completo y obtiene los colores y talles únicos a partir
   * de las variantes traídas (sin consulta extra).
   *
   * @param id Id del producto buscado.
   * @param userId - ID del usuario autenticado, para marcar variantes en su carrito.
   * @throws NotFoundException si el producto no se encuentra en la base de datos.
   * @returns DTO con los datos completos del producto: id, modelo, descripción, precio,
   * tipo, material, marca, uso, variantes (con imagen), colores y talles.
   */
  async getOne(id: number, userId?: number): Promise<ReturnFullPorductDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        has_category: { include: { category: true } },
        has_tag: { include: { tag: true } },
        product_use: { include: { usage: true } },
        product_variant: {
          include: {
            image: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found.`);
    }

    const variantsWithStock = await this.enrichWithAvailableStock(product.product_variant);

    const variants = await this.markInCart(
      variantsWithStock.map((variant) => {
        const { image, ...rest } = variant;
        return {
          ...rest,
          image: image
            ? {
                width: image.width,
                height: image.height,
                url: this.bucket.publicUrl(image.object_key),
              }
            : undefined,
        };
      }),
      userId,
    );

    const promotion = await this.getPromotionForProduct(product);

    const colors = [...new Set(variants.map((variant) => variant.color))] as color_t[];
    const sizes = [...new Set(variants.map((variant) => Number(variant.size)))];

    return {
      id: product.id,
      model: product.model,
      description: product.description ?? '',
      price: Number(product.price),
      type: product.type,
      material: product.material ?? '',
      brand: product.brand.name,
      usages: product.product_use.map((pu) => pu.usage.name),
      variants,
      colors,
      sizes,
      tags: product.has_tag.map((ht) => ht.tag.name),
      categories: product.has_category.map((hc) => hc.category.name),
      ...(promotion
        ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
        : {}),
    };
  }

  /**
   * Consigue muchas variantes aleatorias.
   *
   * Guarda la información de filtrado en una constante where, usada luego para
   * la consulta a la base de datos.
   * Calcula el peso de cada prioridad, prioridad 0 no aparece, las siguientes se multiplican
   * (ej: prioridad 4 tiene x4 mas posibilidades de aparecer que prioridad 1).
   * Por ultimo genera una estructura de retorno con la lista de las variantes
   * y con la información de paginación.
   *
   * @param query Quieries de filtrado.
   * @param userId - ID del usuario autenticado, para marcar variantes en su carrito.
   * @returns Lista con las variantes encontradas.
   */
  async getManyVariants(query: ProductsQueryDto, userId?: number): Promise<ReturnVariantsDto> {
    const { page = 1, limit = 10 } = query;

    const where: product_variantWhereInput = {
      ...this.buildProductVariantFilters(query),
      priority: { gt: 0 },
    };

    const variants = await this.prisma.product_variant.findMany({
      where,
      include: {
        product: {
          include: {
            has_category: { include: { category: true } },
            has_tag: { include: { tag: true } },
            product_use: { include: { usage: true } },
          },
        },
        image: true,
      },
    });

    // Solo se muestran variantes con stock disponible (stock - reservados activos).
    const availableVariants = await this.enrichWithAvailableStock(variants, {
      dropUnavailable: true,
    });

    const weightedVariants = availableVariants
      .map((variant) => ({
        variant,
        weight: Math.random() ** (1 / variant.priority),
      }))
      .sort((a, b) => b.weight - a.weight);

    // Seleccionar como máximo una variante por producto.
    const selectedVariants = [];
    const selectedProducts = new Set<number>();

    for (const { variant } of weightedVariants) {
      if (selectedProducts.has(variant.product_id)) {
        continue;
      }

      selectedProducts.add(variant.product_id);
      selectedVariants.push(variant);
    }

    // Traer los colores disponibles de cada producto seleccionado.
    const productIds = [...selectedProducts];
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

    // Calcular la promoción aplicable una sola vez por producto.
    const promotionByProduct = new Map<
      number,
      { sale_price: number; sale_percentage: number } | undefined
    >();
    for (const variant of selectedVariants) {
      if (!promotionByProduct.has(variant.product_id)) {
        promotionByProduct.set(
          variant.product_id,
          await this.getPromotionForProduct(variant.product),
        );
      }
    }

    const start = (page - 1) * limit;

    const data = await this.markInCart(
      selectedVariants.slice(start, start + limit).map(({ image, ...rest }) => {
        const promotion = promotionByProduct.get(rest.product_id);
        return {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: image
            ? {
                width: image.width,
                height: image.height,
                url: this.bucket.publicUrl(image.object_key),
              }
            : undefined,
          colors: colorsByProduct.get(rest.product_id) ?? [],
        };
      }),
      userId,
    );

    return {
      data,
      colors: [],
      pagination: {
        total: selectedVariants.length,
        page,
        limit,
        totalPages: Math.ceil(selectedVariants.length / limit),
      },
    };
  }

  /**
   * Busca variantes de productos similares a uno dado.
   *
   * Los productos similares se determinan por compartir atributos del producto
   * fuente: tipo, marca, categoría, etiquetas, material y uso. Las variantes
   * se ordenan primero por score de similitud (cuantos mas atributos compartan,
   * mas relevantes son) y dentro del mismo score se aplica peso ponderado por
   * prioridad como desempate. Se selecciona como maximo una variante por producto.
   *
   * @param id Id del producto fuente.
   * @param limit Cantidad máxima de variantes a retornar (default 10).
   * @param userId - ID del usuario autenticado, para marcar variantes en su carrito.
   * @throws NotFoundException si el producto fuente no se encuentra.
   * @returns Lista de variantes de productos similares ordenadas por relevancia.
   */
  async getSimilarVariants(
    id: number,
    limit?: number,
    userId?: number,
  ): Promise<ReturnVariantsDto> {
    // Traer el producto fuente con sus relaciones de similitud.
    const sourceProduct = await this.prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        has_category: { include: { category: true } },
        has_tag: { include: { tag: true } },
        product_use: { include: { usage: true } },
      },
    });

    if (!sourceProduct) {
      throw new NotFoundException(`Product with id ${id} not found.`);
    }

    // IDs de categorías, etiquetas y usos del producto fuente.
    const categoryIds = sourceProduct.has_category.map((hc) => hc.category_id);
    const tagIds = sourceProduct.has_tag.map((ht) => ht.tag_id);
    const usageIds = sourceProduct.product_use.map((pu) => pu.usage_id);

    // Construye los criterios de similitud individualmente.
    const similarityCriterias = [];

    if (sourceProduct.type) {
      similarityCriterias.push({ type: sourceProduct.type });
    }
    if (sourceProduct.brand_id) {
      similarityCriterias.push({ brand_id: sourceProduct.brand_id });
    }
    if (sourceProduct.material) {
      similarityCriterias.push({ material: sourceProduct.material });
    }
    if (categoryIds.length > 0) {
      similarityCriterias.push({
        has_category: { some: { category_id: { in: categoryIds } } },
      });
    }
    if (tagIds.length > 0) {
      similarityCriterias.push({
        has_tag: { some: { tag_id: { in: tagIds } } },
      });
    }
    if (usageIds.length > 0) {
      similarityCriterias.push({
        product_use: { some: { usage_id: { in: usageIds } } },
      });
    }

    // Filtro de productos similares: comparte al menos un atributo con el fuente.
    const where: product_variantWhereInput = {
      product: {
        id: { not: id },
        ...(similarityCriterias.length > 0 && { OR: similarityCriterias }),
      },
      priority: { gt: 0 },
    };

    // Traer variantes de productos similares, incluyendo las relaciones del producto
    // para poder calcular el score de similitud.
    const variants = await this.prisma.product_variant.findMany({
      where,
      include: {
        product: {
          include: {
            has_category: true,
            has_tag: true,
            product_use: true,
          },
        },
        image: true,
      },
    });

    // Solo se muestran variantes con stock disponible (stock - reservados activos).
    const availableVariants = await this.enrichWithAvailableStock(variants, {
      dropUnavailable: true,
    });

    // Calcula el score de similitud: cuántos atributos comparte el producto de
    // la variante con el producto fuente (máximo 6).
    const scoreVariant = (
      variant: product_variant & {
        product: product & {
          has_category: { category_id: number }[];
          has_tag: { tag_id: number }[];
          product_use: { usage_id: number }[];
        };
      },
    ) => {
      const product = variant.product;
      let score = 0;
      if (product.type === sourceProduct.type) score += 1;
      if (product.brand_id === sourceProduct.brand_id) score += 1;
      if (product.material === sourceProduct.material) score += 1;
      if (product.has_category.some((hc) => categoryIds.includes(hc.category_id))) {
        score += 1;
      }
      if (product.has_tag.some((ht) => tagIds.includes(ht.tag_id))) {
        score += 1;
      }
      if (product.product_use.some((pu) => usageIds.includes(pu.usage_id))) {
        score += 1;
      }
      return score;
    };

    // Ordena primero por score de similitud descendente (más relevantes primero),
    // y dentro del mismo score usa peso ponderado por prioridad como desempate.
    const scoredVariants = availableVariants
      .map((variant) => ({
        variant,
        score: scoreVariant(variant),
        weight: Math.random() ** (1 / variant.priority),
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.weight - a.weight;
      });

    // Seleccionar como maximo una variante por producto, respetando el orden de relevancia.
    const selectedVariants = [];
    const selectedProducts = new Set<number>();

    for (const { variant } of scoredVariants) {
      if (selectedProducts.has(variant.product_id)) {
        continue;
      }

      selectedProducts.add(variant.product_id);
      selectedVariants.push(variant);
    }

    // Traer los colores disponibles de cada producto seleccionado.
    const productIds = [...selectedProducts];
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

    const page = 1;
    const limitVal = limit ?? 10;
    const start = (page - 1) * limitVal;

    // Calcular la promoción aplicable una sola vez por producto.
    const promotionByProduct = new Map<
      number,
      { sale_price: number; sale_percentage: number } | undefined
    >();
    for (const variant of selectedVariants) {
      if (!promotionByProduct.has(variant.product_id)) {
        promotionByProduct.set(
          variant.product_id,
          await this.getPromotionForProduct(variant.product),
        );
      }
    }

    const data = await this.markInCart(
      selectedVariants.slice(start, start + limitVal).map(({ image, ...rest }) => {
        const promotion = promotionByProduct.get(rest.product_id);
        return {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: image
            ? {
                width: image.width,
                height: image.height,
                url: this.bucket.publicUrl(image.object_key),
              }
            : undefined,
          colors: colorsByProduct.get(rest.product_id) ?? [],
        };
      }),
      userId,
    );

    return {
      data,
      colors: [],
      pagination: {
        total: selectedVariants.length,
        page,
        limit: limitVal,
        totalPages: Math.ceil(selectedVariants.length / limitVal),
      },
    };
  }

  /**
   * Busca en la base de datos una variante especifica.
   *
   * Utiliza el id como unico parametro del where para filtrado.
   *
   * @param id Id de la variante buscada.
   * @param userId - ID del usuario autenticado, para marcar la variante en su carrito.
   * @throws NotFoundException Cuando no se encuentra la variante buscada.
   * @returns Variante buscada.
   */
  async getOneVariant(id: number, userId?: number): Promise<ReturnVariantsDto> {
    const variant = await this.prisma.product_variant.findUnique({
      where: { id },
      include: {
        product: {
          include: {
            has_category: { include: { category: true } },
            has_tag: { include: { tag: true } },
            product_use: { include: { usage: true } },
          },
        },
        image: true,
      },
    });

    if (!variant) {
      throw new NotFoundException(`Variant with id ${id} not found.`);
    }

    const [variantWithStock] = await this.enrichWithAvailableStock([variant]);

    const promotion = await this.getPromotionForProduct(variantWithStock.product);

    // Traer los colores que tiene el producto de esta variante
    const colorRows = await this.prisma.product_variant.findMany({
      where: { product_id: variantWithStock.product_id },
      select: { color: true },
      distinct: ['color'],
    });
    const colors = colorRows.map((row) => row.color);

    const { image, ...rest } = variantWithStock;

    const [data] = await this.markInCart(
      [
        {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: image
            ? {
                width: image.width,
                height: image.height,
                url: this.bucket.publicUrl(image.object_key),
              }
            : undefined,
        },
      ],
      userId,
    );

    return {
      data: [data],
      colors,
      pagination: {
        total: 1,
        page: 0,
        limit: 1,
        totalPages: 0,
      },
    };
  }

  /**
   * Obtiene los valores distintos de talle y color disponibles entre
   * las variantes de producto, para poblar los filtros del header.
   *
   * Los talles se devuelven como números y los colores como los valores
   * del enumerado `color_t` de la base de datos.
   */
  async getColors(): Promise<{ sizes: number[]; colors: string[] }> {
    const [sizeRows, colorRows] = await this.prisma.$transaction([
      this.prisma.product_variant.findMany({
        select: { size: true },
        distinct: ['size'],
        orderBy: { size: 'asc' },
      }),
      this.prisma.product_variant.findMany({
        select: { color: true },
        distinct: ['color'],
        orderBy: { color: 'asc' },
      }),
    ]);

    const sizes = sizeRows.map((row) => Number(row.size));
    const colors = colorRows.map((row) => row.color);

    return { sizes, colors };
  }

  /**
   * Obtiene de una sola consulta todas las opciones de filtro del header:
   * categorías, valores del enum `product_type`, marcas, talles, colores y usos.
   *
   * Evita que el cliente realice múltiples peticiones para poblar los paneles
   * de Categorías, Marcas y Variantes.
   */
  async getHeaderFilters(): Promise<ReturnHeaderFiltersDto> {
    const [brandRows, categoryRows, sizeRows, colorRows, usageRows] =
      await this.prisma.$transaction([
        this.prisma.brand.findMany({
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
        this.prisma.category.findMany({
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
        this.prisma.product_variant.findMany({
          select: { size: true },
          distinct: ['size'],
          orderBy: { size: 'asc' },
        }),
        this.prisma.product_variant.findMany({
          select: { color: true },
          distinct: ['color'],
          orderBy: { color: 'asc' },
        }),
        this.prisma.usage.findMany({
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
      ]);

    const productTypes = Object.values(product_type);

    return {
      categories: categoryRows.map(({ id, name }) => ({ id, name })),
      productTypes,
      brands: brandRows.map(({ id, name }) => ({ id, name })),
      sizes: sizeRows.map((row) => Number(row.size)),
      colors: colorRows.map((row) => row.color),
      usages: usageRows.map(({ id, name }) => ({ id, name })),
    };
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogProduct, ReturnProductsDto } from './dto/return-product.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { product_variantWhereInput, productWhereInput } from '../generated/prisma/models';
import { product, product_variant } from '../generated/prisma/client';
import { product_type } from '../generated/prisma/enums';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { StorageService } from '../storage/storage.service';

/**
 * Producto con sus variantes visibles y la imagen de cada una
 * (forma del resultado de `getMany` con el `include`).
 */
type ProductWithVariants = product & {
  product_variant: (product_variant & {
    image: { width: number | null; height: number | null; object_key: string } | null;
  })[];
};

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bucket: StorageService,
  ) {}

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
        color: {
          contains: color,
          mode: 'insensitive',
        },
      }),
    };
  }

  /**
   * Genera el filtro de búsqueda por texto sobre el modelo y la marca.
   *
   * Separa el texto en palabras. Cada palabra debe aparecer en el modelo o en el
   * nombre de la marca (sin distinguir mayúsculas) y todas las palabras deben cumplirse.
   *
   * @param q - Texto de búsqueda ya validado y sin espacios en los extremos.
   * @returns Filtro de Prisma para la tabla de productos.
   */
  private buildSearchFilter(q: string): productWhereInput {
    const terms = q.split(/\s+/).filter(Boolean);

    return {
      AND: terms.map((term): productWhereInput => ({
        OR: [
          { model: { contains: term, mode: 'insensitive' } },
          { brand: { name: { contains: term, mode: 'insensitive' } } },
        ],
      })),
    };
  }

  /**
   * Convierte un producto con sus variantes en el formato que consume la grilla.
   *
   * Toma la imagen de la primera variante que tenga una (las variantes llegan
   * ordenadas por prioridad descendente) y descarta la lista de variantes.
   *
   * @param productWithVariants - Producto con sus variantes visibles e imágenes.
   * @returns Producto con su imagen representativa, o sin imagen si ninguna variante la tiene.
   */
  private toCatalogProduct({
    product_variant: variants,
    ...rest
  }: ProductWithVariants): CatalogProduct {
    const image = variants.find((variant) => variant.image)?.image;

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
  }

  /**
   * Genera el filtro de productos del catálogo en base a las queries.
   *
   * Marca, tipo, uso, categoría y color aceptan varios valores: el producto pasa
   * si coincide EXACTAMENTE con alguno de ellos. El color y el rango de talle se
   * evalúan sobre la misma variante. Una lista vacía o ausente no filtra.
   *
   * @param query Queries de filtrado del catálogo.
   * @returns Filtro de Prisma para la tabla de productos.
   */
  private buildCatalogFilter(query: CatalogQueryDto): productWhereInput {
    const { brand, type, usage, category, color, minSize, maxSize, minPrice, maxPrice } = query;
    const hasSize = minSize !== undefined || maxSize !== undefined;
    const hasColor = color !== undefined && color.length > 0;

    return {
      ...(brand?.length ? { brand: { name: { in: brand } } } : {}),

      ...(type?.length ? { type: { in: type } } : {}),

      ...(usage?.length ? { product_use: { some: { usage: { name: { in: usage } } } } } : {}),

      ...(category?.length
        ? { has_category: { some: { category: { name: { in: category } } } } }
        : {}),

      ...(hasSize || hasColor
        ? {
            product_variant: {
              some: {
                ...(hasSize && {
                  size: {
                    ...(minSize !== undefined && { gte: minSize }),
                    ...(maxSize !== undefined && { lte: maxSize }),
                  },
                }),
                ...(hasColor && { color: { in: color } }),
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
  async getMany(query: CatalogQueryDto): Promise<ReturnProductsDto> {
    const { sortBy = 'model', order = 'asc', page = 1, limit = 10 } = query;

    const where = this.buildCatalogFilter(query);

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          product_variant: {
            where: { priority: { gt: 0 } },
            orderBy: { priority: 'desc' },
            include: { image: true },
          },
        },
        orderBy: {
          [sortBy]: order,
        },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((item) => this.toCatalogProduct(item)),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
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
   * Busca un unico producto en la base de datos.
   *
   * Utiliza un where simple para filtrar por la id del producto.
   *
   * @param id Id del producto buscado.
   * @throws NotFoundException si el producto no se encuentra en la base de datos.
   * @returns Producto encontrado.
   */
  async getOne(id: number): Promise<ReturnProductsDto> {
    const product: product | null = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found.`);
    }

    return {
      data: [product],
      pagination: {
        total: 1,
        page: 0,
        limit: 1,
        totalPages: 0,
      },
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
   * @returns Lista con las variantes encontradas.
   */
  async getManyVariants(query: ProductsQueryDto): Promise<ReturnVariantsDto> {
    const { page = 1, limit = 10 } = query;

    const where: product_variantWhereInput = {
      ...this.buildProductVariantFilters(query),
      priority: { gt: 0 },
    };

    const variants = await this.prisma.product_variant.findMany({
      where,
      include: {
        product: true,
        image: true,
      },
    });

    const weightedVariants = variants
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

    const start = (page - 1) * limit;

    const data = selectedVariants.slice(start, start + limit).map(({ image, ...rest }) => ({
      ...rest,
      image: image
        ? {
            width: image.width,
            height: image.height,
            url: this.bucket.publicUrl(image.object_key),
          }
        : undefined,
      colors: colorsByProduct.get(rest.product_id) ?? [],
    }));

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
   * Busca en la base de datos una variante especifica.
   *
   * Utiliza el id como unico parametro del where para filtrado.
   *
   * @param id Id de la variante buscada.
   * @throws NotFoundException Cuando no se encuentra la variante buscada.
   * @returns Variante buscada.
   */
  async getOneVariant(id: number): Promise<ReturnVariantsDto> {
    const variant = await this.prisma.product_variant.findUnique({
      where: { id },
      include: {
        product: true,
        image: true,
      },
    });

    if (!variant) {
      throw new NotFoundException(`Variant with id ${id} not found.`);
    }

    // Traer los colores que tiene el producto de esta variante
    const colorRows = await this.prisma.product_variant.findMany({
      where: { product_id: variant.product_id },
      select: { color: true },
      distinct: ['color'],
    });
    const colors = colorRows.map((row) => row.color);

    const { image, ...rest } = variant;

    return {
      data: [
        {
          ...rest,
          image: image
            ? {
                width: image.width,
                height: image.height,
                url: this.bucket.publicUrl(image.object_key),
              }
            : undefined,
        },
      ],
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
   * Obtiene todas las variantes de un producto especifico.
   *
   * Hace una llamada a la base de datos usando prisma para obtener las variantes, filtra con where
   * todas las variantes que coincidan con el id del producto ingresado y que tengan prioridad
   * mayor a 0.
   *
   * @param id Id del producto.
   * @returns Todas las variantes del producto ingresado.
   */
  async getVariants(id: number): Promise<ReturnVariantsDto> {
    const variants = await this.prisma.product_variant.findMany({
      where: {
        product_id: id,
        priority: {
          gt: 0, // priority > 0
        },
      },
      include: {
        image: true,
      },
    });

    // Traer los colores que tiene el producto (distintos entre sus variantes)
    const colorRows = await this.prisma.product_variant.findMany({
      where: { product_id: id },
      select: { color: true },
      distinct: ['color'],
    });
    const colors = colorRows.map((row) => row.color);

    const data = variants.map(({ image, ...rest }) => ({
      ...rest,
      image: image
        ? {
            width: image.width,
            height: image.height,
            url: this.bucket.publicUrl(image.object_key),
          }
        : undefined,
    }));

    return {
      data,
      colors,
      pagination: {
        total: variants.length,
        page: 0,
        limit: variants.length,
        totalPages: 0,
      },
    };
  }
}

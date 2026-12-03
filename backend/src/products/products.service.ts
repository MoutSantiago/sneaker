import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReturnProductsDto } from './dto/return-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { product_variantWhereInput, productWhereInput } from '../generated/prisma/models';
import { product, product_variant } from '../generated/prisma/client';
import { color_t, product_type } from '../generated/prisma/enums';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { StorageService } from '../storage/storage.service';
import { ReturnFullPorductDto } from './dto/return-full-product.dto';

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
        color: color as color_t,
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
   * Busca en la base de datos mediante Prisma.
   *
   * Guarda toda la información de filtrado en una constante where, que luego
   * es usada para hacer la consulta a la base de datos.
   * Por ultimo genera una estructura de retorno con la lista de los productos
   * y con la información de paginación.
   *
   * @param query Queries de filtrado.
   * @returns Lista con los productos encontrados.
   */
  async getMany(query: ProductsQueryDto): Promise<ReturnProductsDto> {
    const {
      brand,
      size,
      color,
      minPrice,
      maxPrice,
      type,
      usage,
      sortBy = 'model',
      order = 'asc',
      page = 1,
      limit = 10,
    } = query;

    const where: productWhereInput = {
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

      ...((size !== undefined || color !== undefined) && {
        product_variant: {
          some: {
            ...(size !== undefined && { size }),
            ...(color && {
              color: color as color_t,
            }),
          },
        },
      }),

      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: minPrice }),
          ...(maxPrice !== undefined && { lte: maxPrice }),
        },
      }),
    };

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: {
          [sortBy]: order,
        },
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
   * @throws NotFoundException si el producto no se encuentra en la base de datos.
   * @returns DTO con los datos completos del producto: id, modelo, descripción, precio,
   * tipo, material, marca, variantes (con imagen), colores y talles.
   */
  async getOne(id: number): Promise<ReturnFullPorductDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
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

    const variants = product.product_variant.map((variant) => {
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
    });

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
      variants,
      colors,
      sizes,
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

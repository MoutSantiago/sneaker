import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReturnHeaderFiltersDto } from './dto/return-header-filters.dto';
import { product_type } from '../generated/prisma/enums';

/**
 * Servicio de las opciones de filtro del header.
 */
@Injectable()
export class HeaderFiltersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene los valores distintos de talle y color disponibles entre
   * las variantes de producto, para poblar los filtros del header.
   *
   * Los talles se devuelven como números y los colores como los valores
   * del enumerado `color_t` de la base de datos.
   *
   * @returns Talles y colores sin repetidos.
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
   * @returns Categorías, tipos, marcas, talles, colores y usos.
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

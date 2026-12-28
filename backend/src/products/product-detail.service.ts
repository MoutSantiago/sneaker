import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from './catalog.service';
import { VariantService } from './variant.service';
import { ReturnFullPorductDto } from './dto/return-full-product.dto';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { color_t } from '../generated/prisma/enums';

/**
 * Servicio del detalle: ficha de un producto y de una variante.
 */
@Injectable()
export class ProductDetailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly variants: VariantService,
  ) {}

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

    const variantsWithStock = await this.variants.enrichWithAvailableStock(product.product_variant);

    const variants = await this.catalog.markInCart(
      variantsWithStock.map((variant) => {
        const { image, ...rest } = variant;
        return {
          ...rest,
          image: this.catalog.toVariantImage(image),
        };
      }),
      userId,
    );

    const promotion = await this.catalog.getPromotionForProduct(product);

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

    const [variantWithStock] = await this.variants.enrichWithAvailableStock([variant]);

    const promotion = await this.catalog.getPromotionForProduct(variantWithStock.product);

    // Traer los colores que tiene el producto de esta variante
    const colorRows = await this.prisma.product_variant.findMany({
      where: { product_id: variantWithStock.product_id },
      select: { color: true },
      distinct: ['color'],
    });
    const colors = colorRows.map((row) => row.color);

    const { image, ...rest } = variantWithStock;

    const [data] = await this.catalog.markInCart(
      [
        {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: this.catalog.toVariantImage(image),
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
}

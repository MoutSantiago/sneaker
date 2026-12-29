import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
import { CatalogService } from './catalog.service';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { product, product_variant } from '../generated/prisma/client';
import { product_variantWhereInput } from '../generated/prisma/models';

/**
 * Objeto que tiene al menos id y stock, suficiente para
 * enriquecer con el stock disponible calculado por StockAvailabilityService.
 */
type HasIdAndStock = { id: number; stock: number };

/**
 * Servicio de variantes: listado aleatorio, similares y stock disponible.
 */
@Injectable()
export class VariantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stockAvailability: StockAvailabilityService,
    private readonly catalog: CatalogService,
  ) {}

  /**
   * Enriquece variantes con el stock disponible (stock de BD menos reservas
   * activas). Opcionalmente descarta las que quedan con 0 disponibles.
   *
   * @param variants - Variantes con id y stock
   * @param options.dropUnavailable - Si es true, quita variantes sin stock disponible
   * @returns Variantes con el campo `stock` reflejando el disponible
   */
  async enrichWithAvailableStock<T extends HasIdAndStock>(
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
      ...this.catalog.buildProductVariantFilters(query),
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
    const colorsByProduct = await this.catalog.loadColorsByProduct(productIds);

    // Calcular la promoción aplicable una sola vez por producto.
    const promotionByProduct = new Map<
      number,
      { sale_price: number; sale_percentage: number } | undefined
    >();
    for (const variant of selectedVariants) {
      if (!promotionByProduct.has(variant.product_id)) {
        promotionByProduct.set(
          variant.product_id,
          await this.catalog.getPromotionForProduct(variant.product),
        );
      }
    }

    const start = (page - 1) * limit;

    const data = await this.catalog.markInCart(
      selectedVariants.slice(start, start + limit).map(({ image, ...rest }) => {
        const promotion = promotionByProduct.get(rest.product_id);
        return {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: this.catalog.toVariantImage(image),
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
    const colorsByProduct = await this.catalog.loadColorsByProduct(productIds);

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
          await this.catalog.getPromotionForProduct(variant.product),
        );
      }
    }

    const data = await this.catalog.markInCart(
      selectedVariants.slice(start, start + limitVal).map(({ image, ...rest }) => {
        const promotion = promotionByProduct.get(rest.product_id);
        return {
          ...rest,
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: this.catalog.toVariantImage(image),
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
}

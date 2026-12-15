import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Calcula el stock disponible de una variante de producto,
 * descontando las unidades reservadas en carritos activos.
 */
@Injectable()
export class StockAvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Devuelve el stock disponible para cada variante indicada.
   * El disponible es el stock de BD menos las cantidades reservadas
   * con fecha de expiración aún vigente.
   *
   * @param variantIds - IDs de variantes a consultar
   * @returns Mapa de variantId -> stock disponible
   */
  async getAvailableStocks(variantIds: number[]): Promise<Map<number, number>> {
    if (variantIds.length === 0) {
      return new Map();
    }

    const now = new Date();

    const [variants, reservations] = await Promise.all([
      this.prisma.product_variant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, stock: true },
      }),
      this.prisma.cart_item.groupBy({
        by: ['product_variant_id'],
        where: {
          product_variant_id: { in: variantIds },
          reserve_expiration_date: { gt: now },
        },
        _sum: { quantity: true },
      }),
    ]);

    const reservedByVariant = new Map<number, number>();
    for (const row of reservations) {
      reservedByVariant.set(row.product_variant_id, row._sum.quantity ?? 0);
    }

    const available = new Map<number, number>();
    for (const variant of variants) {
      const reserved = reservedByVariant.get(variant.id) ?? 0;
      available.set(variant.id, variant.stock - reserved);
    }

    return available;
  }
}

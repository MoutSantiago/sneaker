import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const RESERVE_MS = 10 * 60 * 1000;

/**
 * Gestiona el carrito de compras del usuario: agregar variantes de producto,
 * controlar el stock y reservar unidades por un tiempo limitado.
 */
@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Agrega una variante de producto al carrito del usuario (aumenta la cantidad en 1).
   * Bloquea la variante durante la transacción para evitar problemas de concurrencia.
   *
   * @param variantId - ID de la variante de producto a agregar
   * @param userId - ID del usuario dueño del carrito
   * @returns El item del carrito creado o actualizado
   * @throws NotFoundException si la variante no existe
   * @throws ConflictException si no hay stock disponible
   */
  async addProduct(variantId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      // Bloquea la variante hasta que termine la transacción
      await tx.$queryRaw`SELECT id FROM product_variant WHERE id = ${variantId} FOR UPDATE`;

      const variant = await tx.product_variant.findUnique({
        where: { id: variantId },
        include: { product: true },
      });
      if (!variant) throw new NotFoundException(`Variante con id ${variantId} no encontrado.`);

      const cart = await tx.cart.upsert({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
      });

      const key = { cart_id: cart.id, product_variant_id: variantId };
      const item = await tx.cart_item.findUnique({
        where: { cart_id_product_variant_id: key },
      });

      const now = new Date();
      const others = await tx.cart_item.aggregate({
        where: {
          product_variant_id: variantId,
          cart_id: { not: cart.id },
          reserve_expiration_date: { gt: now },
        },
        _sum: { quantity: true },
      });

      const quantity = (item?.quantity ?? 0) + 1;
      if ((others._sum.quantity ?? 0) + quantity > variant.stock) {
        throw new ConflictException('No hay stock disponible');
      }

      const current = !!item?.reserve_expiration_date && item.reserve_expiration_date > now;
      const reserve = {
        quantity,
        reserve_date: now,
        reserve_expiration_date: new Date(now.getTime() + RESERVE_MS),
      };

      return tx.cart_item.upsert({
        where: { cart_id_product_variant_id: key },
        update: { ...reserve, ...(!current && { unit_price: variant.product.price }) },
        create: { ...key, ...reserve, unit_price: variant.product.price },
      });
    });
  }
}

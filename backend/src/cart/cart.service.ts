import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async addProduct(variantId: number, userId: number) {
    const variant = await this.prisma.product_variant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });
    if (!variant) throw new NotFoundException(`Variante con id ${variantId} no encontrada`);

    const cart = await this.prisma.cart.upsert({
      where: { user_id: userId },
      update: {},
      create: { user_id: userId },
    });

    await this.prisma.cart_item.upsert({
      where: {
        cart_id_product_variant_id: {
          cart_id: cart.id,
          product_variant_id: variantId,
        },
      },
      update: { quantity: { increment: 1 } },
      create: {
        cart_id: cart.id,
        product_variant_id: variantId,
        quantity: 1,
        unit_price: variant.product.price,
      },
    });
  }
}

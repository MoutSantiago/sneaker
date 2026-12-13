import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async addProduct(variantId: number, userId: number) {
    const variant = await this.prisma.product_variant.findUnique({ where: { id: variantId } });

    if (!variant) {
      throw new NotFoundException(`Variante con id ${variantId} no encontrada`);
    }
  }
}

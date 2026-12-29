import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
import { CatalogService } from '../products/catalog.service';
import { ReturnCart } from './dto/return-cart.dto';
import { ReturnShipment } from './dto/return-shipment.dto';
import type { Prisma } from '../generated/prisma/client';

const RESERVE_MS = 10 * 60 * 1000;
const BASE_SHIPMENT = 20000;

/**
 * Gestiona el carrito de compras del usuario: agregar variantes de producto,
 * controlar el stock y reservar unidades por un tiempo limitado.
 */
@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bucket: StorageService,
    private readonly stockAvailability: StockAvailabilityService,
    private readonly catalog: CatalogService,
  ) {}

  /**
   * Obtiene el carrito del usuario y lo crea si todavía no existe.
   *
   * @param client - Cliente de Prisma: el de una transacción o el general
   * @param userId - ID del usuario dueño del carrito
   * @param include - Relaciones a traer junto con el carrito (opcional)
   * @returns El carrito del usuario, con las relaciones pedidas
   */
  private getOrCreateCart<T extends Prisma.cartInclude = Record<never, never>>(
    client: Prisma.TransactionClient,
    userId: number,
    include?: T,
  ) {
    return client.cart.upsert({
      where: { user_id: userId },
      update: {},
      create: { user_id: userId },
      include,
    }) as unknown as Promise<Prisma.cartGetPayload<{ include: T }>>;
  }

  /**
   * Obtiene toda la información relevante del carrito de un cliente
   *
   * @param userId - ID del usuario propietario del carrito
   * @returns Precio total del carrito con todos sus items
   */
  async getCart(userId: number): Promise<ReturnCart> {
    const cart = await this.getOrCreateCart(this.prisma, userId, {
      cart_item: {
        include: {
          product_variant: {
            include: {
              image: true,
              product: {
                include: {
                  has_category: { include: { category: true } },
                  has_tag: { include: { tag: true } },
                  product_use: { include: { usage: true } },
                },
              },
            },
          },
        },
      },
    });

    const variantIds = cart.cart_item.map((item) => item.product_variant_id);
    const availableStocks = await this.stockAvailability.getAvailableStocks(variantIds);

    const itemsWithPromo = await Promise.all(
      cart.cart_item.map(async (item) => {
        const variant = item.product_variant;
        const stock = availableStocks.get(variant.id) ?? variant.stock;
        const promotion = await this.catalog.getPromotionForProduct(variant.product);
        return {
          ...variant,
          stock,
          quantity: item.quantity,
          unit_price: Number(item.unit_price.toString()),
          ...(promotion
            ? { sale_price: promotion.sale_price, sale_percentage: promotion.sale_percentage }
            : {}),
          image: variant.image
            ? {
                width: variant.image.width,
                height: variant.image.height,
                url: this.bucket.publicUrl(variant.image.object_key),
              }
            : undefined,
        };
      }),
    );

    const total_price = itemsWithPromo.reduce(
      (acc, item) => acc + item.quantity * item.unit_price,
      0,
    );

    return {
      id: cart.id,
      items: itemsWithPromo,
      total_price,
    };
  }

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

      const cart = await this.getOrCreateCart(tx, userId);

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

  /**
   * Reduce en 1 la cantidad de una variante en el carrito del usuario.
   * Si la cantidad es 1, elimina el ítem por completo del carrito.
   *
   * @param variantId - ID de la variante de producto a remover
   * @param userId - ID del usuario dueño del carrito
   * @returns El ítem actualizado o null si se eliminó
   * @throws NotFoundException si el carrito o el ítem no existen
   */
  async removeProduct(variantId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(tx, userId);

      const key = { cart_id: cart.id, product_variant_id: variantId };
      const item = await tx.cart_item.findUnique({
        where: { cart_id_product_variant_id: key },
      });
      if (!item) {
        throw new NotFoundException(`El producto con id ${variantId} no está en el carrito.`);
      }

      if (item.quantity > 1) {
        return tx.cart_item.update({
          where: { cart_id_product_variant_id: key },
          data: { quantity: item.quantity - 1 },
        });
      }

      return tx.cart_item.delete({ where: { cart_id_product_variant_id: key } });
    });
  }

  /**
   * Elimina completamente una variante del carrito del usuario,
   * sin importar la cantidad establecida.
   *
   * @param variantId - ID de la variante de producto a eliminar
   * @param userId - ID del usuario dueño del carrito
   * @throws NotFoundException si el ítem no está en el carrito
   */
  async deleteProduct(variantId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(tx, userId);

      const key = { cart_id: cart.id, product_variant_id: variantId };
      const item = await tx.cart_item.findUnique({
        where: { cart_id_product_variant_id: key },
      });
      if (!item) {
        throw new NotFoundException(`El producto con id ${variantId} no está en el carrito.`);
      }

      return tx.cart_item.delete({ where: { cart_id_product_variant_id: key } });
    });
  }

  /**
   * Vacía completamente el carrito del usuario autenticado, eliminando todos sus ítems.
   * Crea el carrito automáticamente si no existe.
   *
   * @param userId - ID del usuario dueño del carrito
   * @returns Resultado de la eliminación de los ítems
   */
  async emptyCart(userId: number) {
    const cart = await this.getOrCreateCart(this.prisma, userId);

    return this.prisma.cart_item.deleteMany({ where: { cart_id: cart.id } });
  }

  /**
   * @param userId - ID del usuario dueño del carrito
   * @returns Precio de envio del carrito
   */
  async shipment(userId: number): Promise<ReturnShipment> {
    const cart = await this.prisma.cart.findUnique({
      where: { user_id: userId },
      select: {
        total_price: true,
      },
    });

    const cartPrice = cart ? cart.total_price.toNumber() : 0;
    if (cartPrice >= 200000) return { shipment: 0 };

    return { shipment: BASE_SHIPMENT };
  }
}

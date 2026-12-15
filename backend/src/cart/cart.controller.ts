import { Controller, HttpCode, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/current-user.decorator';

/**
 * Controlador del carrito de compras.
 * Expone el endpoint para agregar productos al carrito del usuario autenticado.
 */
@Controller('cart')
export class CartController {
  constructor(private readonly service: CartService) {}

  /**
   * Agrega una variante de producto al carrito del usuario autenticado.
   *
   * @param variantId - ID de la variante de producto (ruta)
   * @param user - Datos del usuario autenticado (extraídos del JWT)
   * @returns 204 No Content si se agregó correctamente
   */
  @Put('/add/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async add(@Param('id', ParseIntPipe) variantId: number, @CurrentUser() user: JwtPayload) {
    await this.service.addProduct(variantId, user.sub);
  }
}

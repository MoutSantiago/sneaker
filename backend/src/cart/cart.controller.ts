import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/current-user.decorator';
import { ReturnCart } from './dto/return-cart.dto';
import { ReturnShipment } from './dto/return-shipment.dto';

/**
 * Controlador del carrito de compras.
 * Expone el endpoint para agregar productos al carrito del usuario autenticado.
 */
@Controller('cart')
export class CartController {
  constructor(private readonly service: CartService) {}

  /**
   * Obtiene el carrito de un ussuario autenticado.
   *
   * @param user - Datos del ususario autenticado (extraidos del JWT)
   * @returns 200 Y los datos del carrito
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  async get(@CurrentUser() user: JwtPayload): Promise<ReturnCart> {
    return await this.service.getCart(user.sub);
  }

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

  /**
   * Reduce en 1 la cantidad de una variante del carrito del usuario autenticado.
   * Si es el único ítem, lo elimina completamente del carrito.
   *
   * @param variantId - ID de la variante de producto (ruta)
   * @param user - Datos del usuario autenticado (extraídos del JWT)
   * @returns 204 No Content si se removió correctamente
   */
  @Delete('/remove/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id', ParseIntPipe) variantId: number, @CurrentUser() user: JwtPayload) {
    await this.service.removeProduct(variantId, user.sub);
  }

  /**
   * Elimina completamente una variante del carrito del usuario autenticado,
   * sin importar la cantidad establecida.
   *
   * @param variantId - ID de la variante de producto (ruta)
   * @param user - Datos del usuario autenticado (extraídos del JWT)
   * @returns 204 No Content si se eliminó correctamente
   */
  @Delete('/delete/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async delete(@Param('id', ParseIntPipe) variantId: number, @CurrentUser() user: JwtPayload) {
    await this.service.deleteProduct(variantId, user.sub);
  }

  /**
   * Vacía completamente el carrito especificado, eliminando todos sus ítems.
   *
   * @param cartId - ID del carrito a vaciar (ruta)
   * @param user - Datos del usuario autenticado (extraídos del JWT)
   * @returns 204 No Content si se vació correctamente
   */
  @Delete('/empty/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async empty(@Param('id', ParseIntPipe) cartId: number, @CurrentUser() user: JwtPayload) {
    await this.service.emptyCart(cartId, user.sub);
  }

  /**
   * Obtiene el precio de envio del carrito.
   *
   * @param user - Datos del ussuario autenticado (extraidos del JWT)
   * @return 200 Precio del envio
   */
  @Get('/shipment')
  @UseGuards(JwtAuthGuard)
  async shipment(@CurrentUser() user: JwtPayload): Promise<ReturnShipment> {
    return await this.service.shipment(user.sub);
  }
}

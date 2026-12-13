import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';

/**
 * Módulo del carrito de compras. Agrupa el controlador y el servicio del carrito.
 */
@Module({
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}

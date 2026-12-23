import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { AuthModule } from '../auth/auth.module';
import { ProductsModule } from '../products/products.module';
import { StorageModule } from '../storage/storage.module';
import { StockAvailabilityModule } from '../common/stock-availability.module';

/**
 * Módulo del carrito de compras. Agrupa el controlador y el servicio del carrito.
 */
@Module({
  imports: [AuthModule, ProductsModule, StorageModule, StockAvailabilityModule],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}

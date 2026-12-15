import { Module } from '@nestjs/common';
import { StockAvailabilityService } from './stock-availability.service';

/**
 * Provee StockAvailabilityService para calcular el stock disponible
 * de las variantes descontando las reservas activas del carrito.
 */
@Module({
  providers: [StockAvailabilityService],
  exports: [StockAvailabilityService],
})
export class StockAvailabilityModule {}

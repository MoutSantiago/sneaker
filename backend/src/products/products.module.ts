import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { StorageModule } from '../storage/storage.module';
import { StockAvailabilityModule } from '../common/stock-availability.module';

@Module({
  imports: [StorageModule, StockAvailabilityModule],
  providers: [ProductsService],
  controllers: [ProductsController],
})
export class ProductsModule {}

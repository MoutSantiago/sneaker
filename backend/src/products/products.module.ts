import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { HeaderFiltersService } from './header-filters.service';
import { ProductDetailService } from './product-detail.service';
import { VariantService } from './variant.service';
import { ProductsController } from './products.controller';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';
import { StockAvailabilityModule } from '../common/stock-availability.module';

@Module({
  imports: [AuthModule, StorageModule, StockAvailabilityModule],
  providers: [CatalogService, VariantService, ProductDetailService, HeaderFiltersService],
  controllers: [ProductsController],
  exports: [CatalogService],
})
export class ProductsModule {}

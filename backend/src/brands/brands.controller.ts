import { Controller, Get } from '@nestjs/common';
import { ReturnBrandDto } from './dto/return-brand.dto';
import { BrandsService } from './brands.service';

/**
 * Controlador de las marcas.
 */
@Controller('brands')
export class BrandsController {
  constructor(private readonly service: BrandsService) {}

  /**
   * Obtiene todas las marcas disponibles para filtrar.
   */
  @Get('')
  async getAll(): Promise<ReturnBrandDto[]> {
    return await this.service.getAll();
  }
}

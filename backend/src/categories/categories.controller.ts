import { Controller, Get } from '@nestjs/common';
import { ReturnCategoryDto } from './dto/return-category.dto';
import { CategoriesService } from './categories.service';

/**
 * Controlador de las categorías.
 */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  /**
   * Obtiene todas las categorías disponibles para filtrar.
   */
  @Get('')
  async getAll(): Promise<ReturnCategoryDto[]> {
    return await this.service.getAll();
  }
}

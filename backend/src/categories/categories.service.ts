import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReturnCategoryDto } from './dto/return-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene todas las categorías registradas en la base de datos.
   */
  async getAll(): Promise<ReturnCategoryDto[]> {
    const categories = await this.prisma.category.findMany({
      orderBy: { name: 'asc' },
    });

    return categories.map(({ id, name }) => ({ id, name }));
  }
}

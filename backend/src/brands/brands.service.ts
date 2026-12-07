import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReturnBrandDto } from './dto/return-brand.dto';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene todas las marcas registradas en la base de datos.
   */
  async getAll(): Promise<ReturnBrandDto[]> {
    const brands = await this.prisma.brand.findMany({
      orderBy: { name: 'asc' },
    });

    return brands.map(({ id, name }) => ({ id, name }));
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { ReturnSaleDto } from './dto/return-sale.dto';

/**
 * Servicio de promoción: CRUD de tablas `sale` y `sale_rule`.
 */
@Injectable()
export class SaleService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Crea una nueva promoción con sus reglas.
   *
   * @param data Datos de la promoción y sus reglas.
   * @returns La promoción creada.
   */
  async create(data: CreateSaleDto): Promise<ReturnSaleDto> {
    const sale = await this.prisma.sale.create({
      data: {
        title: data.title,
        description: data.description,
        discount_percentage: data.discount_percentage,
        ...(data.start_date !== undefined && { start_date: data.start_date }),
        end_date: data.end_date,
        sale_rule: {
          create: data.rules.map((rule) => ({
            type: rule.type,
            brand_id: rule.brand_id ?? null,
            usage_id: rule.usage_id ?? null,
            category_id: rule.category_id ?? null,
            tag_id: rule.tag_id ?? null,
          })),
        },
      },
      include: {
        sale_rule: true,
      },
    });

    return this.toReturnDto(sale);
  }

  /**
   * Modifica una promoción existente y reemplaza sus reglas.
   *
   * @param id ID de la promoción a modificar.
   * @param data Datos a actualizar.
   * @returns La promoción modificada.
   * @throws NotFoundException si la promoción no existe.
   */
  async update(id: number, data: UpdateSaleDto): Promise<ReturnSaleDto> {
    const existing = await this.prisma.sale.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Promoción con id ${id} no encontrada.`);
    }

    const sale = await this.prisma.sale.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.discount_percentage !== undefined && {
          discount_percentage: data.discount_percentage,
        }),
        ...(data.start_date !== undefined && { start_date: data.start_date }),
        ...(data.end_date !== undefined && { end_date: data.end_date }),
        ...(data.rules !== undefined && {
          sale_rule: {
            deleteMany: {},
            create: data.rules.map((rule) => ({
              type: rule.type,
              brand_id: rule.brand_id ?? null,
              usage_id: rule.usage_id ?? null,
              category_id: rule.category_id ?? null,
              tag_id: rule.tag_id ?? null,
            })),
          },
        }),
      },
      include: {
        sale_rule: true,
      },
    });

    return this.toReturnDto(sale);
  }

  /**
   * Elimina una promoción de la base de datos (sus reglas se borran en cascada).
   *
   * @param id ID de la promoción a eliminar.
   * @throws NotFoundException si la promoción no existe.
   */
  async delete(id: number): Promise<void> {
    const existing = await this.prisma.sale.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Promoción con id ${id} no encontrada.`);
    }

    await this.prisma.sale.delete({ where: { id } });
  }

  /**
   * Retorna promociones aleatorias, limitadas por `limit` (default 10).
   *
   * @param limit Cantidad máxima de promociones a retornar.
   * @returns Lista de promociones aleatorias.
   */
  async findManyRandom(limit = 10): Promise<ReturnSaleDto[]> {
    const sales = await this.prisma.sale.findMany({
      include: {
        sale_rule: true,
      },
    });

    // Mezcla aleatoria (Fisher-Yates) y aplica el límite.
    const shuffled = sales.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, limit).map((sale) => this.toReturnDto(sale));
  }

  /**
   * Convierte un registro de `sale` (con sus reglas) al DTO de respuesta.
   *
   * Se implementa como método privado para centralizar el mapeo de campos
   * (incluido el casteo de `sale_rule.type` al enum `sale_type`) y evitar
   * repetir la lógica en cada endpoint del controlador.
   *
   * @param sale - Registro de promoción con sus reglas incluidas.
   * @returns DTO de respuesta de la promoción.
   */
  private toReturnDto(sale: {
    id: number;
    title: string;
    description: string;
    discount_percentage: number;
    start_date: Date;
    end_date: Date;
    sale_rule: {
      id: number;
      type: string;
      brand_id: number | null;
      usage_id: number | null;
      category_id: number | null;
      tag_id: number | null;
    }[];
  }): ReturnSaleDto {
    return {
      id: sale.id,
      title: sale.title,
      description: sale.description,
      discount_percentage: sale.discount_percentage,
      start_date: sale.start_date,
      end_date: sale.end_date,
      rules: sale.sale_rule.map((rule) => ({
        id: rule.id,
        type: rule.type as import('../generated/prisma/enums').sale_type,
        brand_id: rule.brand_id,
        usage_id: rule.usage_id,
        category_id: rule.category_id,
        tag_id: rule.tag_id,
      })),
    };
  }
}

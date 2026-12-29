import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { SaleService } from './sale.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { ReturnSaleDto } from './dto/return-sale.dto';

/**
 * Controlador de gestión de promociones.
 * Endpoints sin autenticación para crear, modificar, eliminar y listar promociones.
 */
@Controller('sale')
export class SaleController {
  constructor(private readonly saleService: SaleService) {}

  /**
   * Crea una nueva promoción pasando los datos por body.
   *
   * @param dto Datos de la promoción y sus reglas.
   * @returns La promoción creada.
   */
  @Post('add')
  async create(@Body() dto: CreateSaleDto): Promise<ReturnSaleDto> {
    return await this.saleService.create(dto);
  }

  /**
   * Modifica una promoción pasándole los datos por body.
   *
   * @param id ID de la promoción a modificar.
   * @param dto Datos a actualizar.
   * @returns La promoción modificada.
   */
  @Patch('modify/:id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSaleDto,
  ): Promise<ReturnSaleDto> {
    return await this.saleService.update(id, dto);
  }

  /**
   * Elimina una promoción de la base de datos.
   *
   * @param id ID de la promoción a eliminar.
   */
  @Delete('delete/:id')
  @HttpCode(204)
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.saleService.delete(id);
  }

  /**
   * Retorna varias promociones aleatorias, limitadas mediante ?limit=10.
   *
   * @param limit Cantidad máxima de promociones a retornar (default 10).
   * @returns Lista de promociones aleatorias.
   */
  @Get()
  async findManyRandom(@Query('limit') limit?: number): Promise<ReturnSaleDto[]> {
    const limitVal = limit !== undefined ? Number(limit) : 10;
    return await this.saleService.findManyRandom(limitVal);
  }
}

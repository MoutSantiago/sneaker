import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ReturnProductsDto } from './dto/return-product.dto';
import { ReturnFullPorductDto } from './dto/return-full-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { ReturnFiltersDto } from './dto/return-filters.dto';
import { ReturnHeaderFiltersDto } from './dto/return-header-filters.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { ReturnFiltersDto } from './dto/return-filters.dto';

/**
 * Controlador de las rutas del CRUD de productos.
 */
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  /**
   * Busca varios productos en la base de datos.
   *
   * @param query Queries para el filtrado de prodctos.
   * @returns Lista de productos.
   */
  @Get()
  async getMany(@Query() query: CatalogQueryDto): Promise<ReturnProductsDto> {
    return await this.service.getMany(query);
  }

  /**
   * Busca productos por texto en su modelo o en el nombre de su marca.
   * Con un limit chico sirve también para las sugerencias de autocompletado.
   *
   * @param query - Texto de búsqueda (q) y datos de paginación.
   * @returns Lista de productos encontrados, vacía si no hay coincidencias.
   */
  @Get('search')
  async search(@Query() query: SearchProductsQueryDto): Promise<ReturnProductsDto> {
    return await this.service.search(query);
  }

  /**
   * Obtiene las opciones del panel de filtros del catálogo con su cantidad de productos.
   *
   * @param query Selección actual de filtros.
   * @returns Opciones con contadores, total de productos y límites de los rangos.
   */
  @Get('filters')
  async getFilters(@Query() query: CatalogQueryDto): Promise<ReturnFiltersDto> {
    return await this.service.getFilters(query);
  }

  /**
   * Busca varias variable sde producto aleatorias.
   *
   * @param query Queries de filtrado.
   * @returns Lista de variables de producto.
   */
  @Get('variants')
  async getManyVariants(@Query() query: ProductsQueryDto): Promise<ReturnVariantsDto> {
    return await this.service.getManyVariants(query);
  }

  /**
   * Obtiene los valores distintos de talle y color disponibles entre
   * las variantes de producto, para poblar los filtros del header.
   */
  @Get('filters')
  async getFilters(): Promise<ReturnFiltersDto> {
    return await this.service.getFilters();
  }

  /**
   * Obtiene de una sola consulta todas las opciones de filtro del header:
   * categorías, valores del enum `product_type`, marcas, talles, colores y usos.
   */
  @Get('header-filters')
  async getHeaderFilters(): Promise<ReturnHeaderFiltersDto> {
    return await this.service.getHeaderFilters();
  }

  /**
   * Busca una variante especifia a la base de datos.
   *
   * @param id Id de la variante buscada.
   * @returns La variante buscada.
   */
  @Get('variants/:id')
  async getOneVariant(@Param('id', ParseIntPipe) id: number): Promise<ReturnVariantsDto> {
    return await this.service.getOneVariant(id);
  }

  /**
   * Busca variantes de productos similares a uno dado.
   *
   * Los productos similares se determinan por compartir atributos como
   * tipo, marca, categoría, etiquetas, material y uso del producto fuente.
   * Devuelve máximo una variante por producto, ordenadas por peso ponderado.
   *
   * @param id Id del producto fuente.
   * @param limit Cantidad máxima de variantes a retornar.
   * @returns Lista de variantes de productos similares.
   */
  @Get(':id/similar-variants')
  async getSimilarVariants(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit') limit?: number,
  ): Promise<ReturnVariantsDto> {
    return await this.service.getSimilarVariants(id, limit);
  }

  /**
   * Busca un único producto mediante su id.
   *
   * @param id Id del producto buscado.
   * @returns DTO completo del producto encontrado: id, modelo, descripción, precio,
   * tipo, material, marca, variantes (con imagen), colores y talles.
   */
  @Get(':id')
  async getOne(@Param('id', ParseIntPipe) id: number): Promise<ReturnFullPorductDto> {
    return await this.service.getOne(id);
  }

  /**
   * Obtiene todas las variantes de un producto especifico.
   *
   * @param id Id del producto.
   * @returns Variantes del producto.
   */
  @Get(':id/variants')
  async getVariants(@Param('id', ParseIntPipe) id: number): Promise<ReturnVariantsDto> {
    return await this.service.getOneVariant(id);
  }
}

import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { HeaderFiltersService } from './header-filters.service';
import { ProductDetailService } from './product-detail.service';
import { VariantService } from './variant.service';
import { ReturnProductsDto } from './dto/return-product.dto';
import { ReturnFullPorductDto } from './dto/return-full-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ReturnVariantsDto } from './dto/return-variant.dto';
import { ReturnFiltersDto } from './dto/return-filters.dto';
import { ReturnHeaderFiltersDto } from './dto/return-header-filters.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/current-user.decorator';

/**
 * Controlador de las rutas del CRUD de productos.
 */
@Controller('products')
export class ProductsController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly detail: ProductDetailService,
    private readonly variants: VariantService,
    private readonly headerFilters: HeaderFiltersService,
  ) {}

  /**
   * Busca varios productos en la base de datos.
   *
   * @param query Queries para el filtrado de prodctos.
   * @param user - Usuario autenticado (opcional), para marcar productos en su carrito.
   * @returns Lista de productos.
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getMany(
    @Query() query: CatalogQueryDto,
    @CurrentUser() user: JwtPayload | undefined,
  ): Promise<ReturnProductsDto> {
    return await this.catalog.getMany(query, user?.sub);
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
    return await this.catalog.search(query);
  }

  /**
   * Obtiene las opciones del panel de filtros del catálogo con su cantidad de productos.
   *
   * @param query Selección actual de filtros.
   * @returns Opciones con contadores, total de productos y límites de los rangos.
   */
  @Get('filters')
  async getFilters(@Query() query: CatalogQueryDto): Promise<ReturnFiltersDto> {
    return await this.catalog.getFilters(query);
  }

  /**
   * Busca varias variable sde producto aleatorias.
   *
   * @param query Queries de filtrado.
   * @param user - Usuario autenticado (opcional), para marcar variantes en su carrito.
   * @returns Lista de variables de producto.
   */
  @Get('variants')
  @UseGuards(OptionalJwtAuthGuard)
  async getManyVariants(
    @Query() query: ProductsQueryDto,
    @CurrentUser() user: JwtPayload | undefined,
  ): Promise<ReturnVariantsDto> {
    return await this.variants.getManyVariants(query, user?.sub);
  }

  /**
   * Obtiene de una sola consulta todas las opciones de filtro del header:
   * categorías, valores del enum `product_type`, marcas, talles, colores y usos.
   */
  @Get('header-filters')
  async getHeaderFilters(): Promise<ReturnHeaderFiltersDto> {
    return await this.headerFilters.getHeaderFilters();
  }

  /**
   * Busca una variante especifia a la base de datos.
   *
   * @param id Id de la variante buscada.
   * @param user - Usuario autenticado (opcional), para marcar la variante en su carrito.
   * @returns La variante buscada.
   */
  @Get('variants/:id')
  @UseGuards(OptionalJwtAuthGuard)
  async getOneVariant(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload | undefined,
  ): Promise<ReturnVariantsDto> {
    return await this.detail.getOneVariant(id, user?.sub);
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
   * @param user - Usuario autenticado (opcional), para marcar variantes en su carrito.
   * @returns Lista de variantes de productos similares.
   */
  @Get(':id/similar-variants')
  @UseGuards(OptionalJwtAuthGuard)
  async getSimilarVariants(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit') limit?: number,
    @CurrentUser() user?: JwtPayload,
  ): Promise<ReturnVariantsDto> {
    return await this.variants.getSimilarVariants(id, limit, user?.sub);
  }

  /**
   * Busca un único producto mediante su id.
   *
   * @param id Id del producto buscado.
   * @param user - Usuario autenticado (opcional), para marcar variantes en su carrito.
   * @returns DTO completo del producto encontrado: id, modelo, descripción, precio,
   * tipo, material, marca, variantes (con imagen), colores y talles.
   */
  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async getOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload | undefined,
  ): Promise<ReturnFullPorductDto> {
    return await this.detail.getOne(id, user?.sub);
  }

  /**
   * Obtiene todas las variantes de un producto especifico.
   *
   * @param id Id del producto.
   * @param user - Usuario autenticado (opcional), para marcar variantes en su carrito.
   * @returns Variantes del producto.
   */
  @Get(':id/variants')
  @UseGuards(OptionalJwtAuthGuard)
  async getVariants(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload | undefined,
  ): Promise<ReturnVariantsDto> {
    return await this.detail.getOneVariant(id, user?.sub);
  }
}

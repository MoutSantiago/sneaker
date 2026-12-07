import { IsArray } from 'class-validator';

/**
 * DTO con los valores de filtro de variantes (talles y colores)
 * disponibles en la base de datos.
 */
export class ReturnFiltersDto {
  @IsArray()
  sizes: number[];

  @IsArray()
  colors: string[];
}

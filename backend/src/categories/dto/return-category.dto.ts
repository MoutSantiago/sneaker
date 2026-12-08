import { IsInt, IsNotEmpty, IsPositive, IsString } from 'class-validator';

/**
 * DTO con los datos de una categoría retornados al cliente.
 */
export class ReturnCategoryDto {
  @IsPositive()
  @IsInt()
  id: number;

  @IsString()
  @IsNotEmpty()
  name: string;
}

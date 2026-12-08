import { IsInt, IsNotEmpty, IsPositive, IsString } from 'class-validator';

/**
 * DTO con los datos de una marca retornados al cliente.
 */
export class ReturnBrandDto {
  @IsPositive()
  @IsInt()
  id: number;

  @IsString()
  @IsNotEmpty()
  name: string;
}

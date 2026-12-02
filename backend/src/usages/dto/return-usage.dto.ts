import { IsInt, IsNotEmpty, IsPositive, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ImageDto {
  @IsPositive()
  @IsInt()
  width: number | null;

  @IsPositive()
  @IsInt()
  height: number | null;

  @IsString()
  @IsNotEmpty()
  url: string;
}

/**
 * DTO con los datos de los usos retornados al cliente.
 */
export class ReturnUsageDto {
  @IsPositive()
  @IsInt()
  id: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @ValidateNested()
  @Type(() => ImageDto)
  image?: ImageDto;
}

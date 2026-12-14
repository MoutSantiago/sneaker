import { IsNumber, IsPositive } from 'class-validator';

/**
 * Datos de retorno con el precio de envio de un carrito.
 */
export class ReturnShipment {
  @IsNumber()
  @IsPositive()
  shipment: number;
}

import { Controller, HttpCode, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/current-user.decorator';

@Controller('cart')
export class CartController {
  constructor(private readonly service: CartService) {}

  @Put('/add/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async add(@Param('id', ParseIntPipe) variantId: number, @CurrentUser() user: JwtPayload) {}
}

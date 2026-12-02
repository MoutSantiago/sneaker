import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ReturnUsageDto } from './dto/return-usage.dto';
import { UsagesService } from './usages.service';

@Controller('usages')
export class UsagesController {
  constructor(private readonly service: UsagesService) {}

  @Get('')
  async getAll(): Promise<ReturnUsageDto[]> {
    return await this.service.getAll();
  }

  @Get('/:id')
  async getOne(@Param('id', ParseIntPipe) id: number): Promise<ReturnUsageDto> {
    return await this.service.getOne(id);
  }
}

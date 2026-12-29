import { Test, TestingModule } from '@nestjs/testing';
import { SaleController } from './sale.controller';
import { SaleService } from './sale.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { ReturnSaleDto } from './dto/return-sale.dto';

const mockSaleService = {
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  findManyRandom: jest.fn(),
};

describe('SaleController', () => {
  let controller: SaleController;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SaleController],
      providers: [{ provide: SaleService, useValue: mockSaleService }],
    }).compile();

    controller = module.get(SaleController);
  });

  const baseReturn: ReturnSaleDto = {
    id: 1,
    title: 'Verano 2024',
    description: 'Descuentos de verano',
    discount_percentage: 20,
    start_date: new Date('2024-01-01'),
    end_date: new Date('2024-12-31'),
    rules: [
      { id: 1, type: 'CATEGORY', brand_id: null, usage_id: null, category_id: 5, tag_id: null },
    ],
  };

  it('POST /sale/add should create a sale', async () => {
    const dto: CreateSaleDto = {
      title: 'Verano 2024',
      description: 'Descuentos de verano',
      discount_percentage: 20,
      start_date: new Date('2024-01-01'),
      end_date: new Date('2024-12-31'),
      rules: [{ type: 'CATEGORY', category_id: 5 }],
    };
    mockSaleService.create.mockResolvedValue(baseReturn);

    const result = await controller.create(dto);

    expect(mockSaleService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(baseReturn);
  });

  it('PATCH /sale/modify/:id should update a sale', async () => {
    const dto: UpdateSaleDto = { title: 'Otoño 2024' };
    const updated: ReturnSaleDto = {
      id: baseReturn.id,
      title: 'Otoño 2024',
      description: baseReturn.description,
      discount_percentage: baseReturn.discount_percentage,
      start_date: baseReturn.start_date,
      end_date: baseReturn.end_date,
      rules: baseReturn.rules,
    };
    mockSaleService.update.mockResolvedValue(updated);

    const result = await controller.update(1, dto);

    expect(mockSaleService.update).toHaveBeenCalledWith(1, dto);
    expect(result.title).toBe('Otoño 2024');
  });

  it('DELETE /sale/delete/:id should delete a sale', async () => {
    mockSaleService.delete.mockResolvedValue(undefined);

    await controller.delete(1);

    expect(mockSaleService.delete).toHaveBeenCalledWith(1);
  });

  it('GET /sale should return random sales with default limit 10', async () => {
    const sales = [baseReturn];
    mockSaleService.findManyRandom.mockResolvedValue(sales);

    const result = await controller.findManyRandom(undefined);

    expect(mockSaleService.findManyRandom).toHaveBeenCalledWith(10);
    expect(result).toEqual(sales);
  });

  it('GET /sale with ?limit=5 should pass 5 to the service', async () => {
    const sales = [baseReturn];
    mockSaleService.findManyRandom.mockResolvedValue(sales);

    const result = await controller.findManyRandom(5);

    expect(mockSaleService.findManyRandom).toHaveBeenCalledWith(5);
    expect(result).toEqual(sales);
  });
});

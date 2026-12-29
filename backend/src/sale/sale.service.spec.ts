import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SaleService } from './sale.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma = {
  sale: {
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
  },
};

describe('SaleService', () => {
  let service: SaleService;
  let _prisma: PrismaService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SaleService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(SaleService);
    _prisma = module.get(PrismaService);
  });

  const baseSale: any = {
    id: 1,
    title: 'Verano 2024',
    description: 'Descuentos de verano',
    discount_percentage: 20,
    start_date: new Date('2024-01-01'),
    end_date: new Date('2024-12-31'),
    sale_rule: [
      { id: 1, type: 'CATEGORY', brand_id: null, usage_id: null, category_id: 5, tag_id: null },
    ],
  };

  const createDto: CreateSaleDto = {
    title: 'Verano 2024',
    description: 'Descuentos de verano',
    discount_percentage: 20,
    start_date: new Date('2024-01-01'),
    end_date: new Date('2024-12-31'),
    rules: [
      { type: 'CATEGORY', category_id: 5 },
    ],
  };

  it('should create a sale with its rules', async () => {
    mockPrisma.sale.create.mockResolvedValue(baseSale);

    const result = await service.create(createDto);

    expect(mockPrisma.sale.create).toHaveBeenCalledWith({
      data: {
        title: 'Verano 2024',
        description: 'Descuentos de verano',
        discount_percentage: 20,
        start_date: createDto.start_date,
        end_date: createDto.end_date,
        sale_rule: {
          create: [
            {
              type: 'CATEGORY',
              brand_id: null,
              usage_id: null,
              category_id: 5,
              tag_id: null,
            },
          ],
        },
      },
      include: { sale_rule: true },
    });
    expect(result.id).toBe(1);
    expect(result.title).toBe('Verano 2024');
    expect(result.rules).toHaveLength(1);
  });

  it('should update a sale and replace its rules', async () => {
    const updateDto: UpdateSaleDto = {
      title: 'Otoño 2024',
      discount_percentage: 30,
      rules: [{ type: 'BRAND', brand_id: 2 }],
    };
    const updated: any = { ...baseSale, title: 'Otoño 2024', discount_percentage: 30 };

    mockPrisma.sale.findUnique.mockResolvedValue(baseSale);
    mockPrisma.sale.update.mockResolvedValue(updated);

    const result = await service.update(1, updateDto);

    expect(mockPrisma.sale.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        title: 'Otoño 2024',
        discount_percentage: 30,
        sale_rule: {
          deleteMany: {},
          create: [{ type: 'BRAND', brand_id: 2, usage_id: null, category_id: null, tag_id: null }],
        },
      },
      include: { sale_rule: true },
    });
    expect(result.title).toBe('Otoño 2024');
  });

  it('should throw NotFoundException when updating a non-existent sale', async () => {
    mockPrisma.sale.findUnique.mockResolvedValue(null);

    await expect(service.update(999, { title: 'Nuevo' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should delete a sale', async () => {
    mockPrisma.sale.findUnique.mockResolvedValue(baseSale);
    mockPrisma.sale.delete.mockResolvedValue(baseSale);

    await service.delete(1);

    expect(mockPrisma.sale.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('should throw NotFoundException when deleting a non-existent sale', async () => {
    mockPrisma.sale.findUnique.mockResolvedValue(null);

    await expect(service.delete(999)).rejects.toThrow(NotFoundException);
  });

  it('should return random sales limited by limit', async () => {
    const sales = [baseSale, { ...baseSale, id: 2 }];
    mockPrisma.sale.findMany.mockResolvedValue(sales);

    const result = await service.findManyRandom(1);

    expect(mockPrisma.sale.findMany).toHaveBeenCalledWith({
      include: { sale_rule: true },
    });
    expect(result.length).toBeLessThanOrEqual(1);
  });
});

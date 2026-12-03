jest.mock('@nestjs/common', () => ({
  Controller: (prefix: string) => (target: any) => {
    target.prefix = prefix;
  },
  Get: (path?: string) => (target: any, key: string) => {
    if (!target.routes) target.routes = {};
    target.routes[key] = { path: path ?? '', method: 'GET' };
  },
  Param: () => (_target: any, _key: string, _index: number) => {},
  ParseIntPipe: class ParseIntPipe {},
}));

// Mock completo de UsagesService para evitar cargar @nestjs/common y @prisma/client (ESM)
jest.mock('./usages.service', () => ({
  UsagesService: jest.fn(),
}));

import { UsagesController } from './usages.controller';
import { UsagesService } from './usages.service';

const mockService = {
  getAll: jest.fn(),
  getOne: jest.fn(),
};

describe('UsagesController', () => {
  let controller: UsagesController;

  const baseUsage = {
    id: 1,
    name: 'RUNNING',
    image_id: 1,
    image: {
      width: 600,
      height: 600,
      url: 'https://storage.example.com/usages/uuid123.webp',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (UsagesService as jest.Mock).mockImplementation(() => mockService);
    controller = new UsagesController(mockService as any);
  });

  describe('getAll', () => {
    it('should return all usages from the service', async () => {
      const usages = [baseUsage, { ...baseUsage, id: 2, name: 'TRAINING' }];
      mockService.getAll.mockResolvedValue(usages);

      const result = await controller.getAll();

      expect(mockService.getAll).toHaveBeenCalledTimes(1);
      expect(result).toEqual(usages);
    });

    it('should return empty array when service returns no usages', async () => {
      mockService.getAll.mockResolvedValue([]);

      const result = await controller.getAll();

      expect(result).toEqual([]);
    });
  });

  describe('getOne', () => {
    it('should return the usage by id', async () => {
      mockService.getOne.mockResolvedValue(baseUsage);

      const result = await controller.getOne('1');

      expect(mockService.getOne).toHaveBeenCalledWith('1');
      expect(result).toEqual(baseUsage);
    });

    it('should pass the parsed id to the service', async () => {
      mockService.getOne.mockResolvedValue(baseUsage);

      await controller.getOne('5');

      expect(mockService.getOne).toHaveBeenCalledWith('5');
    });
  });
});

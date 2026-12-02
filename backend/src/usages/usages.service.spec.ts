jest.mock('@nestjs/common', () => ({
  Injectable: () => () => {},
  NotFoundException: class NotFoundException extends Error {
    constructor(message?: string) {
      super(message);
      this.name = 'NotFoundException';
    }
  },
}));

// Mock de PrismaService para evitar cargar @prisma/client (ESM)
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

// Mock de StorageService para evitar cargar @nestjs/common y @aws-sdk (ESM)
jest.mock('../storage/storage.service', () => ({
  StorageService: jest.fn(),
}));

import { NotFoundException } from '@nestjs/common';
import { UsagesService } from './usages.service';

/**
 * Mock de PrismaService con solo los métodos que usa UsagesService.
 */
const mockPrisma = {
  usage: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
};

/**
 * Mock de StorageService con solo los métodos que usa UsagesService.
 */
const mockStorage = {
  upload: jest.fn(),
  delete: jest.fn(),
  publicUrl: jest.fn(),
};

describe('UsagesService', () => {
  let service: UsagesService;

  const baseUsage = {
    id: 1,
    name: 'RUNNING',
    image_id: 1,
  };

  const baseImage = {
    id: 1,
    object_key: 'usages/uuid123.webp',
    mime_type: 'image/webp',
    size_bytes: 4413,
    width: 600,
    height: 600,
    created_at: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.publicUrl.mockReturnValue('https://storage.example.com/usages/uuid123.webp');
    service = new UsagesService(
      mockPrisma as any,
      mockStorage as any,
    );
  });

  describe('getAll', () => {
    it('should return usages with images mapped to URL format', async () => {
      const usagesWithImage = [
        { ...baseUsage, image: { ...baseImage } },
        { ...baseUsage, id: 2, name: 'TRAINING', image_id: null, image: null },
      ];
      mockPrisma.usage.findMany.mockResolvedValue(usagesWithImage);

      const result = await service.getAll();

      expect(mockPrisma.usage.findMany).toHaveBeenCalledWith({
        include: { image: true },
      });
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: 1,
        name: 'RUNNING',
        image_id: 1,
        image: {
          width: 600,
          height: 600,
          url: expect.any(String),
        },
      });
      expect(result[1]).toEqual({
        id: 2,
        name: 'TRAINING',
        image_id: null,
        image: undefined,
      });
    });

    it('should call publicUrl for each usage that has an image', async () => {
      mockPrisma.usage.findMany.mockResolvedValue([
        { ...baseUsage, image: { ...baseImage } },
      ]);

      const result = await service.getAll();

      expect(mockStorage.publicUrl).toHaveBeenCalledWith('usages/uuid123.webp');
      expect(result[0].image?.url).toBe('https://storage.example.com/usages/uuid123.webp');
    });

    it('should return empty array when no usages exist', async () => {
      mockPrisma.usage.findMany.mockResolvedValue([]);

      const result = await service.getAll();

      expect(result).toEqual([]);
    });
  });

  describe('getOne', () => {
    it('should return the usage with its image when found', async () => {
      const usageWithImage = { ...baseUsage, image: { ...baseImage } };
      mockPrisma.usage.findUnique.mockResolvedValue(usageWithImage);

      const result = await service.getOne(1);

      expect(mockPrisma.usage.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { image: true },
      });
      expect(result).toEqual({
        id: 1,
        name: 'RUNNING',
        image_id: 1,
        image: {
          width: 600,
          height: 600,
          url: 'https://storage.example.com/usages/uuid123.webp',
        },
      });
    });

    it('should return usage without image when image is null', async () => {
      const usageWithoutImage = { ...baseUsage, image: null };
      mockPrisma.usage.findUnique.mockResolvedValue(usageWithoutImage);

      const result = await service.getOne(1);

      expect(result).toEqual({
        id: 1,
        name: 'RUNNING',
        image_id: 1,
        image: undefined,
      });
    });

    it('should throw NotFoundException when usage does not exist', async () => {
      mockPrisma.usage.findUnique.mockResolvedValue(null);

      await expect(service.getOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.getOne(999)).rejects.toThrow(
        'Usage with id 999 not found.',
      );
    });
  });
});

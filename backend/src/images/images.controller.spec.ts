import { Test, TestingModule } from '@nestjs/testing';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';
import { PrismaService } from '../prisma/prisma.service';

// Mock PrismaService - this is hoisted to the top
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    image: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  })),
}));

// Mock ImagesService - this is hoisted to the top
jest.mock('./images.service', () => ({
  ImagesService: jest.fn().mockImplementation(() => ({
    uploadImage: jest.fn().mockResolvedValue({
      key: 'products/test-key.webp',
      url: 'https://example.com/products/test-key.webp',
      width: 800,
      height: 600,
      size: 123456,
      id: 1,
    }),
    deleteImage: jest.fn().mockResolvedValue(undefined),
  })),
}));

describe('ImagesController', () => {
  let controller: ImagesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ImagesController],
      providers: [
        {
          provide: ImagesService,
          useValue: {
            uploadImage: jest.fn().mockResolvedValue({
              key: 'products/test-key.webp',
              url: 'https://example.com/products/test-key.webp',
              width: 800,
              height: 600,
              size: 123456,
              id: 1,
            }),
            deleteImage: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    controller = module.get<ImagesController>(ImagesController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

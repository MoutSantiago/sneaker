import { Test, TestingModule } from '@nestjs/testing';
import { ImagesController } from './images.controller';
import { StorageService } from '../storage/storage.service';

describe('ImagesController', () => {
  let controller: ImagesController;

  const mockStorageService = {
    upload: jest.fn().mockResolvedValue('products/test-key.webp'),
    delete: jest.fn().mockResolvedValue(undefined),
    publicUrl: jest.fn().mockReturnValue('https://example.com/products/test-key.webp'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ImagesController],
      providers: [
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
      ],
    }).compile();

    controller = module.get<ImagesController>(ImagesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

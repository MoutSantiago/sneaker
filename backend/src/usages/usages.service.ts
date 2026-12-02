import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { ReturnUsageDto } from './dto/return-usage.dto';

@Injectable()
export class UsagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bucket: StorageService,
  ) {}

  async getAll(): Promise<ReturnUsageDto[]> {
    const usages = await this.prisma.usage.findMany({
      include: {
        image: true,
      },
    });

    return usages.map(({ image, ...rest }) => ({
      ...rest,
      image: image
        ? {
            width: image.width,
            height: image.height,
            url: this.bucket.publicUrl(image.object_key),
          }
        : undefined,
    }));
  }

  async getOne(id: number): Promise<ReturnUsageDto> {
    const usage = await this.prisma.usage.findUnique({
      where: { id },
      include: {
        image: true,
      },
    });

    if (!usage) {
      throw new NotFoundException(`Usage with id ${id} not found.`);
    }

    const { image, ...rest } = usage;

    return {
      ...rest,
      image: image
        ? {
            width: image.width,
            height: image.height,
            url: this.bucket.publicUrl(image.object_key),
          }
        : undefined,
    } as ReturnUsageDto;
  }
}

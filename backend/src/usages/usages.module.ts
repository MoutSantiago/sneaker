import { Module } from '@nestjs/common';
import { UsagesController } from './usages.controller';
import { UsagesService } from './usages.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [UsagesController],
  providers: [UsagesService],
})
export class UsagesModule {}

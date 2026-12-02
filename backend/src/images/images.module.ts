import { Module } from '@nestjs/common';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';
import { StorageModule } from '../storage/storage.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Módulo de gestión de imágenes.
 * Agrupa el controlador de imágenes, el servicio de imágenes (lógica de negocio),
 * el servicio de almacenamiento y el servicio de Prisma para proporcionar
 * funcionalidad completa de subida, procesamiento, almacenamiento en OCI
 * Object Storage y persistencia en base de datos.
 *
 * @exports ImagesService - Para uso en otros módulos que necesiten operaciones de imágenes
 * @exports StorageService - Para uso en otros módulos que necesiten operaciones de almacenamiento
 */
@Module({
  imports: [StorageModule],
  controllers: [ImagesController],
  providers: [ImagesService, PrismaService],
  exports: [ImagesService, StorageModule],
})
export class ImagesModule {}

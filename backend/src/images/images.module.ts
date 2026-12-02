import { Module } from '@nestjs/common';
import { ImagesController } from './images.controller';
import { StorageService } from '../storage/storage.service';

/**
 * Módulo de gestión de imágenes.
 * Agrupa el controlador de imágenes y el servicio de almacenamiento
 * para proporcionar funcionalidad completa de subida, procesamiento
 * y eliminación de imágenes en Oracle Cloud Infrastructure Object Storage.
 *
 * @exports StorageService - Para uso en otros módulos que necesiten operaciones de almacenamiento
 */
@Module({
  controllers: [ImagesController],
  providers: [StorageService],
  exports: [StorageService],
})
export class ImagesModule {}

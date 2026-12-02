import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';

/**
 * Módulo de almacenamiento.
 * Provee el StorageService para que cualquier módulo pueda usarlo
 * para generar URLs públicas, subir y eliminar objetos en OCI Object Storage.
 */
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}

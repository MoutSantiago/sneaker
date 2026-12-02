import { Injectable } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

/**
 * Servicio de almacenamiento para Oracle Cloud Infrastructure Object Storage.
 * Utiliza el SDK de AWS S3 compatible con la API de OCI Object Storage
 * para realizar operaciones de subida, eliminación y generación de URLs públicas.
 *
 * Requiere las siguientes variables de entorno:
 * - OCI_BUCKET: Nombre del bucket en OCI
 * - OCI_REGION: Región de OCI (ej. us-ashburn-1)
 * - OCI_NAMESPACE: Namespace de OCI Object Storage
 * - OCI_ACCESS_KEY: Access Key para autenticación
 * - OCI_SECRET_KEY: Secret Key para autenticación
 *
 * @example
 * // Subir una imagen
 * const key = await storageService.upload(buffer, 'products');
 *
 * @example
 * // Obtener URL pública
 * const url = storageService.publicUrl(key);
 *
 * @example
 * // Eliminar una imagen
 * await storageService.delete(key);
 */
@Injectable()
export class StorageService {
  private readonly bucket = process.env.OCI_BUCKET!;

  private readonly s3 = new S3Client({
    region: process.env.OCI_REGION,
    endpoint: `https://${process.env.OCI_NAMESPACE}.compat.objectstorage.${process.env.OCI_REGION}.oraclecloud.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.OCI_ACCESS_KEY!,
      secretAccessKey: process.env.OCI_SECRET_KEY!,
    },
    // Las versiones nuevas del SDK agregan checksums por defecto
    // y el endpoint compatible de OCI puede rechazarlos.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });

  /**
   * Sube un buffer de imagen al bucket de OCI Object Storage.
   * Genera una clave única usando UUID y almacena la imagen como WebP
   * con cache control de 1 año (inmutable).
   *
   * @param buffer - Buffer de la imagen procesada (WebP)
   * @param folder - Carpeta de destino (products, avatars, posts)
   * @returns Clave única del objeto almacenado (ej: products/uuid.webp)
   */
  async upload(buffer: Buffer, folder: string): Promise<string> {
    const key = `${folder}/${randomUUID()}.webp`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return key;
  }

  /**
   * Elimina un objeto del bucket de OCI Object Storage.
   *
   * @param key - Clave completa del objeto a eliminar (ej: products/uuid.webp)
   * @returns Promise que se resuelve cuando la eliminación completa
   */
  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /**
   * Genera la URL pública para acceder a un objeto almacenado.
   * Construye la URL usando el patrón estándar de OCI Object Storage.
   *
   * @param key - Clave del objeto almacenado
   * @returns URL pública completa para acceder al objeto
   */
  publicUrl(key: string): string {
    return `https://objectstorage.${process.env.OCI_REGION}.oraclecloud.com/n/${process.env.OCI_NAMESPACE}/b/${this.bucket}/o/${key}`;
  }
}

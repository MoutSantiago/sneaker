import { Injectable, BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

// Type for Multer file (matches global Express.Multer.File)
interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_FOLDERS = ['products', 'avatars', 'posts'] as const;
type AllowedFolder = (typeof ALLOWED_FOLDERS)[number];

interface ProcessedImage {
  buffer: Buffer;
  width: number;
  height: number;
  size: number;
}

interface CreateImageData {
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Respuesta de la operación de subida de imagen.
 */
export interface ImageResponse {
  key: string;
  url: string;
  width: number;
  height: number;
  size: number;
  id: number;
}

/**
 * Servicio para la gestión de imágenes.
 * Encapsula la lógica de procesamiento de imágenes (sharp), almacenamiento en OCI Object Storage
 * y persistencia en base de datos (Prisma).
 */
@Injectable()
export class ImagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /**
   * Valida que la carpeta sea una de las permitidas.
   *
   * @param folder - Carpeta a validar
   * @throws BadRequestException si la carpeta no es permitida
   */
  private validateFolder(folder: string): asserts folder is AllowedFolder {
    if (!ALLOWED_FOLDERS.includes(folder as AllowedFolder)) {
      throw new BadRequestException('Carpeta no permitida');
    }
  }

  /**
   * Procesa una imagen con sharp: rota según EXIF, redimensiona a máximo 1600px
   * y convierte a WebP con calidad 80.
   *
   * @param buffer - Buffer de la imagen original
   * @returns Imagen procesada con buffer y metadatos
   * @throws BadRequestException si el archivo no es una imagen válida
   */
  async processImage(buffer: Buffer): Promise<ProcessedImage> {
    try {
      const processed = await sharp(buffer)
        .rotate() // respeta orientación EXIF
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });

      return {
        buffer: processed.data,
        width: processed.info.width,
        height: processed.info.height,
        size: processed.info.size,
      };
    } catch {
      throw new BadRequestException('El archivo no es una imagen válida');
    }
  }

  /**
   * Sube una imagen procesada al almacenamiento (OCI Object Storage).
   *
   * @param buffer - Buffer de la imagen procesada (WebP)
   * @param folder - Carpeta de destino
   * @returns Clave única del objeto almacenado
   */
  async uploadToStorage(buffer: Buffer, folder: AllowedFolder): Promise<string> {
    return this.storage.upload(buffer, folder);
  }

  /**
   * Guarda los metadatos de la imagen en la base de datos.
   *
   * @param data - Datos de la imagen a guardar
   * @returns Registro de imagen creado con su ID
   */
  async saveToDatabase(data: CreateImageData) {
    return this.prisma.image.create({
      data: {
        object_key: data.objectKey,
        mime_type: data.mimeType,
        size_bytes: data.sizeBytes,
        width: data.width,
        height: data.height,
      },
    });
  }

  /**
   * Elimina una imagen del almacenamiento y de la base de datos.
   *
   * @param folder - Carpeta donde se encuentra la imagen
   * @param id - ID de la imagen en la base de datos
   * @throws BadRequestException si la carpeta no es permitida o la imagen no existe
   */
  async deleteImage(folder: string, id: number): Promise<void> {
    this.validateFolder(folder);

    const image = await this.prisma.image.findUnique({
      where: { id },
    });

    if (!image) {
      throw new BadRequestException('Imagen no encontrada');
    }

    // Verificar que la imagen pertenece a la carpeta especificada
    const expectedKeyPrefix = `${folder}/`;
    if (!image.object_key.startsWith(expectedKeyPrefix)) {
      throw new BadRequestException('La imagen no pertenece a la carpeta especificada');
    }

    // Eliminar del almacenamiento
    await this.storage.delete(image.object_key);

    // Eliminar de la base de datos
    await this.prisma.image.delete({
      where: { id },
    });
  }

  /**
   * Flujo completo de subida de imagen: procesa, sube a storage y guarda en BD.
   *
   * @param file - Archivo de imagen subido
   * @param folder - Carpeta de destino
   * @returns Respuesta con datos de la imagen subida incluyendo ID de BD
   */
  async uploadImage(file: MulterFile, folder: string): Promise<ImageResponse> {
    this.validateFolder(folder);

    // 1. Procesar imagen con sharp
    const processed = await this.processImage(file.buffer);

    // 2. Subir a OCI Object Storage
    const key = await this.uploadToStorage(processed.buffer, folder as AllowedFolder);

    // 3. Guardar en base de datos
    const savedImage = await this.saveToDatabase({
      objectKey: key,
      mimeType: 'image/webp',
      sizeBytes: processed.size,
      width: processed.width,
      height: processed.height,
    });

    // 4. Retornar respuesta completa
    return {
      key,
      url: this.storage.publicUrl(key),
      width: processed.width,
      height: processed.height,
      size: processed.size,
      id: savedImage.id,
    };
  }
}

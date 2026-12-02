import {
  BadRequestException,
  Controller,
  Delete,
  HttpCode,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import sharp from 'sharp';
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
// import { JwtAuthGuard } from '../auth/jwt-auth.guard';

const ALLOWED_FOLDERS = ['products', 'avatars', 'posts']; // ajustá a tu app

/**
 * Controlador para la gestión de imágenes.
 * Proporciona endpoints para subir y eliminar imágenes procesadas
 * que se almacenan en Oracle Cloud Infrastructure Object Storage.
 *
 * @example
 * // Subir una imagen
 * POST /images?folder=products
 * Content-Type: multipart/form-data
 * Body: file (imagen)
 *
 * @example
 * // Eliminar una imagen
 * DELETE /images/products/uuid.webp
 */
@Controller('images')
// @UseGuards(JwtAuthGuard)   // importante: solo usuarios autenticados
export class ImagesController {
  /**
   * Crea una instancia del controlador de imágenes.
   *
   * @param storage - Servicio de almacenamiento para operaciones con OCI Object Storage
   */
  constructor(private readonly storage: StorageService) {}

  /**
   * Sube y procesa una imagen.
   * Valida el archivo, lo procesa con sharp (rotación EXIF, redimensionado a max 1600px,
   * conversión a WebP con calidad 80), y lo almacena en OCI Object Storage.
   *
   * @param file - Archivo de imagen subido (máximo 5MB)
   * @param folder - Carpeta de destino (products, avatars, posts)
   * @returns Objeto con key, URL pública, dimensiones y tamaño de la imagen procesada
   * @throws BadRequestException si la carpeta no es permitida o el archivo no es una imagen válida
   */
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    }),
  )
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 })],
      }),
    )
    file: MulterFile,
    @Query('folder') folder: string,
  ) {
    if (!ALLOWED_FOLDERS.includes(folder)) {
      throw new BadRequestException('Carpeta no permitida');
    }

    let processed: { data: Buffer; info: sharp.OutputInfo };
    try {
      // Si el archivo no es una imagen real, sharp lanza error.
      // Esto valida el contenido y no solo la extensión o el mimetype declarado.
      processed = await sharp(file.buffer)
        .rotate() // respeta orientación EXIF
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new BadRequestException('El archivo no es una imagen válida');
    }

    const key = await this.storage.upload(processed.data, folder);

    // TODO: guardar en Postgres (tabla images):
    // object_key = key, mime_type = 'image/webp',
    // size_bytes = processed.info.size,
    // width = processed.info.width, height = processed.info.height,
    // owner_id = req.user.id

    return {
      key,
      url: this.storage.publicUrl(key),
      width: processed.info.width,
      height: processed.info.height,
      size: processed.info.size,
    };
  }

  /**
   * Elimina una imagen del almacenamiento.
   * Nota: En producción se debería verificar que el usuario sea propietario
   * de la imagen antes de eliminarla (consultando la base de datos).
   *
   * @param folder - Carpeta donde se encuentra la imagen (products, avatars, posts)
   * @param id - Identificador único de la imagen (sin extensión)
   * @throws BadRequestException si la carpeta no es permitida
   */
  @Delete(':folder/:id')
  @HttpCode(204)
  async remove(@Param('folder') folder: string, @Param('id') id: string) {
    if (!ALLOWED_FOLDERS.includes(folder)) {
      throw new BadRequestException('Carpeta no permitida');
    }
    // Lo ideal: buscar el registro en Postgres por id, verificar que
    // pertenece al usuario, y recién ahí borrar el objeto por su object_key.
    await this.storage.delete(`${folder}/${id}.webp`);
  }
}

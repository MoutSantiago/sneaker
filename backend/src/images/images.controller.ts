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
import { ImagesService, ImageResponse } from './images.service';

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
 * DELETE /images/products/123
 */
@Controller('images')
// @UseGuards(JwtAuthGuard)   // importante: solo usuarios autenticados
export class ImagesController {
  /**
   * Crea una instancia del controlador de imágenes.
   *
   * @param imagesService - Servicio de imágenes con lógica de negocio completa
   */
  constructor(private readonly imagesService: ImagesService) {}

  /**
   * Sube y procesa una imagen.
   * Valida el archivo, lo procesa con sharp (rotación EXIF, redimensionado a max 1600px,
   * conversión a WebP con calidad 80), lo almacena en OCI Object Storage y guarda
   * los metadatos en la base de datos.
   *
   * @param file - Archivo de imagen subido (máximo 5MB)
   * @param folder - Carpeta de destino (products, avatars, posts)
   * @returns Objeto con key, URL pública, dimensiones, tamaño y ID de la imagen en BD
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
    return this.imagesService.uploadImage(file, folder);
  }

  /**
   * Elimina una imagen del almacenamiento y de la base de datos.
   * Busca la imagen por ID en la BD, verifica que pertenece a la carpeta especificada,
   * y elimina tanto el objeto en OCI como el registro en la BD.
   *
   * @param folder - Carpeta donde se encuentra la imagen (products, avatars, posts)
   * @param id - Identificador único de la imagen en la base de datos
   * @throws BadRequestException si la carpeta no es permitida o la imagen no existe
   */
  @Delete(':folder/:id')
  @HttpCode(204)
  async remove(@Param('folder') folder: string, @Param('id') id: string) {
    await this.imagesService.deleteImage(folder, parseInt(id, 10));
  }
}

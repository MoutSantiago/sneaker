import { apiPublic } from './axios/public';

/**
 * Sube una imagen al servidor.
 *
 * @param file - Archivo de imagen a subir
 * @param folder - Carpeta de destino (products, avatars, posts)
 * @returns Respuesta del servidor con key, url, width, height, size e id de la imagen
 * @throws Error si la subida falla
 */
export async function uploadImage(file: File, folder: string) {
  const form = new FormData();
  form.append('file', file);

  const res = await apiPublic.post('/images', form, {
    params: { folder },
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return res.data;
}

/**
 * Elimina una imagen del servidor.
 *
 * @param folder - Carpeta donde se encuentra la imagen (products, avatars, posts)
 * @param id - ID de la imagen en la base de datos
 * @throws Error si la eliminación falla
 */
export async function deleteImage(folder: string, id: number) {
  await apiPublic.delete(`/images/${folder}/${id}`);
}

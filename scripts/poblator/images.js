const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { randomUUID } = require('crypto');
const sharp = require('sharp');

const s3 = new S3Client({
  region: process.env.OCI_REGION,
  endpoint: `https://${process.env.OCI_NAMESPACE}.compat.objectstorage.${process.env.OCI_REGION}.oraclecloud.com`,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.OCI_ACCESS_KEY,
    secretAccessKey: process.env.OCI_SECRET_KEY,
  },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

const BUCKET = process.env.OCI_BUCKET;

/**
 * Calcula un color de texto con contraste suficiente sobre el color de fondo dado.
 * Utiliza la fórmula ITU-R BT.601 para estimar la luminancia relativa.
 *
 * @param {string} hex - Color hexadecimal sin '#' (ej: 'FF0000')
 * @returns {string} 'FFFFFF' (blanco) si el fondo es oscuro, o '000000' (negro) si es claro.
 */
function getContrastColor(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  // Luminancia relativa aproximada (fórmula ITU-R BT.601)
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance > 128 ? '000000' : 'FFFFFF';
}

/**
 * Descarga una imagen placeholder de placehold.co.
 * Utiliza el color hexadecimal para el fondo y un color contrastante para el texto.
 * El parametro `text` se muestra en la imagen y debe ser descriptivo (ej: 'zapatillas', 'medias').
 *
 * @param {string} hex - Color hexadecimal del fondo sin '#' (ej: 'FF0000')
 * @param {string} [text='placeholder'] - Texto descriptivo que se muestra en la imagen.
 * @returns {Promise<{ buffer: Buffer, contentType: string }>} Objeto con el buffer de la imagen y su tipo MIME base (sin charset).
 * @throws {Error} Si la descarga falla.
 */
async function downloadPlaceholder(hex, text = 'placeholder') {
  const textColor = getContrastColor(hex);
  const url = `https://placehold.co/600x600/${hex}/${textColor}?text=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Error descargando placeholder ${hex}: ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  // placehold.co devuelve content-type como "image/svg+xml; charset=utf-8".
  // Tomar solo el tipo MIME base (antes del punto y coma) para evitar
  // caracteres inválidos en la clave del objeto y en la URL.
  const rawContentType = res.headers.get('content-type') || 'image/png';
  const contentType = rawContentType.split(';')[0].trim();
  return { buffer, contentType };
}

/**
 * Sube una imagen al bucket de OCI Object Storage y guarda sus metadatos en la base de datos.
 * La imagen se convierte siempre a WebP con calidad 80 para coincidir con el backend.
 *
 * @param {import('pg').Client} client - Cliente de PostgreSQL conectado.
 * @param {Buffer} buffer - Buffer de la imagen original.
 * @param {string} mimeType - Tipo MIME original de la imagen (se reemplaza por 'image/webp' al guardar).
 * @param {string} folder - Carpeta de destino dentro del bucket (ej: 'products', 'usages').
 * @returns {Promise<number>} ID de la imagen insertada en la tabla 'image'.
 * @throws {Error} Si falla la subida a OCI o la inserción en la base de datos.
 */
async function uploadAndSave(client, buffer, mimeType, folder) {
  // Siempre convertir a WebP para coincidir con el backend (storage.service.ts)
  const processed = await sharp(buffer).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });

  const key = `${folder}/${randomUUID()}.webp`;
  const width = processed.info.width;
  const height = processed.info.height;

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: processed.data,
      ContentType: 'image/webp',
    }),
  );

  const result = await client.query(
    `INSERT INTO image (object_key, mime_type, size_bytes, width, height)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [key, 'image/webp', processed.data.length, width, height],
  );

  return result.rows[0].id;
}

module.exports = { downloadPlaceholder, uploadAndSave, getContrastColor };

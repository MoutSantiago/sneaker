const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { randomUUID } = require('crypto');
const { query } = require('./db');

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
 * Devuelve 'FFFFFF' (blanco) si el fondo es oscuro, o '000000' (negro) si es claro.
 *
 * @param hex - Color hexadecimal sin '#' (ej: 'FF0000')
 * @returns 'FFFFFF' o '000000'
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

async function downloadPlaceholder(hex) {
  const textColor = getContrastColor(hex);
  const url = `https://placehold.co/600x600/${hex}/${textColor}?text=placeholder`;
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

async function uploadAndSave(client, buffer, mimeType, folder) {
  const ext = mimeType.split('/')[1] || 'png';
  const key = `${folder}/${randomUUID()}.${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    })
  );

  const result = await client.query(
    `INSERT INTO image (object_key, mime_type, size_bytes, width, height)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [key, mimeType, buffer.length, null, null]
  );

  return result.rows[0].id;
}

module.exports = { downloadPlaceholder, uploadAndSave };

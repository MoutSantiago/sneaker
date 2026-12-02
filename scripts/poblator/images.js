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

async function downloadPlaceholder(hex) {
  const url = `https://placehold.co/600x600/${hex}/${hex}?text=placeholder`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Error descargando placeholder ${hex}: ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const contentType = res.headers.get('content-type') || 'image/png';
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

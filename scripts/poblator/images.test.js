// Mock de sharp antes de importar el módulo
jest.mock('sharp', () => {
  return jest.fn(() => ({
    webp: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue({
      data: Buffer.from('fake-webp-data'),
      info: { width: 600, height: 600, size: 1024 },
    }),
  }));
});

// Mock del cliente S3 - mockeamos la instancia.send
const mockSend = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: mockSend,
  })),
  PutObjectCommand: jest.fn((input) => input),
}));

// Mock de db
jest.mock('./db', () => ({
  query: jest.fn().mockResolvedValue({ rows: [{ id: 1 }] }),
}));

const { getContrastColor, downloadPlaceholder, uploadAndSave } = require('./images');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const sharp = require('sharp');
const { query } = require('./db');

describe('getContrastColor', () => {
  test('debe devolver blanco (FFFFFF) para colores oscuros', () => {
    expect(getContrastColor('000000')).toBe('FFFFFF'); // negro
    expect(getContrastColor('8B4513')).toBe('FFFFFF'); // marrón oscuro
    expect(getContrastColor('000080')).toBe('FFFFFF'); // azul marino oscuro
  });

  test('debe devolver negro (000000) para colores claros', () => {
    expect(getContrastColor('FFFFFF')).toBe('000000'); // blanco
    expect(getContrastColor('FFFF00')).toBe('000000'); // amarillo
    expect(getContrastColor('ADD8E6')).toBe('000000'); // azul claro
  });

  test('debe manejar colores con # al principio', () => {
    // Rojo brillante es oscuro en luminancia (ITU-R BT.601), texto blanco
    expect(getContrastColor('#FF0000')).toBe('FFFFFF');
    // Negro puro, texto blanco
    expect(getContrastColor('#000000')).toBe('FFFFFF');
  });

  test('debe devolver siempre blanco o negro', () => {
    const coloresPrueba = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', '808080', 'FFA500'];
    for (const hex of coloresPrueba) {
      const resultado = getContrastColor(hex);
      expect(resultado).toMatch(/^(FFFFFF|000000)$/);
    }
  });
});

describe('downloadPlaceholder', () => {
  const mockArrayBuffer = () => ({
    arrayBuffer: async () => new ArrayBuffer(8),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('debe descargar una imagen y retornar buffer y contentType', async () => {
    const mockRes = {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/svg+xml; charset=utf-8' }),
      ...mockArrayBuffer(),
    };
    global.fetch.mockResolvedValue(mockRes);

    const resultado = await downloadPlaceholder('FF0000');

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('placehold.co/600x600/FF0000/')
    );
    expect(Buffer.isBuffer(resultado.buffer)).toBe(true);
    expect(resultado.contentType).toBe('image/svg+xml');
  });

  test('debe limpiar el charset del content-type', async () => {
    const mockRes = {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/png; charset=utf-8' }),
      ...mockArrayBuffer(),
    };
    global.fetch.mockResolvedValue(mockRes);

    const resultado = await downloadPlaceholder('FFFFFF');

    expect(resultado.contentType).toBe('image/png');
  });

  test('debe lanzar error si la respuesta no es ok', async () => {
    const mockRes = {
      ok: false,
      status: 404,
    };
    global.fetch.mockResolvedValue(mockRes);

    await expect(downloadPlaceholder('FF0000')).rejects.toThrow(
      'Error descargando placeholder FF0000: 404'
    );
  });

  test('debe usar content-type image/png por defecto si no hay header', async () => {
    const mockRes = {
      ok: true,
      status: 200,
      headers: new Headers({}),
      ...mockArrayBuffer(),
    };
    global.fetch.mockResolvedValue(mockRes);

    const resultado = await downloadPlaceholder('FF0000');

    expect(resultado.contentType).toBe('image/png');
  });

  test('debe usar color de texto contrastante en la URL', async () => {
    const mockRes = {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/svg+xml; charset=utf-8' }),
      ...mockArrayBuffer(),
    };
    global.fetch.mockResolvedValue(mockRes);

    // Fondo negro -> texto blanco
    await downloadPlaceholder('000000');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://placehold.co/600x600/000000/FFFFFF?text=placeholder'
    );

    // Fondo blanco -> texto negro
    await downloadPlaceholder('FFFFFF');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://placehold.co/600x600/FFFFFF/000000?text=placeholder'
    );
  });
});

describe('uploadAndSave', () => {
  const mockClient = { query: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    mockClient.query.mockResolvedValue({ rows: [{ id: 42 }] });
    mockSend.mockResolvedValue({});
  });

  test('debe subir la imagen como WebP y guardar metadatos en BD', async () => {
    const buffer = Buffer.from('imagen-original');
    const resultado = await uploadAndSave(mockClient, buffer, 'image/svg+xml', 'products');

    expect(sharp).toHaveBeenCalledWith(buffer);
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        Bucket: process.env.OCI_BUCKET,
        Key: expect.stringMatching(/^products\/[0-9a-f-]+\.webp$/),
        Body: expect.any(Buffer),
        ContentType: 'image/webp',
      })
    );
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO image'),
      [expect.any(String), 'image/webp', expect.any(Number), 600, 600]
    );
    expect(resultado).toBe(42);
  });

  test('debe usar el ancho y alto reales de la imagen procesada', async () => {
    // Sobrescribir el mock de sharp para retornar dimensiones distintas
    sharp.mockImplementationOnce(() => ({
      webp: jest.fn().mockReturnThis(),
      toBuffer: jest.fn().mockResolvedValue({
        data: Buffer.from('webp-data'),
        info: { width: 800, height: 400, size: 2048 },
      }),
    }));

    const buffer = Buffer.from('imagen-original');
    await uploadAndSave(mockClient, buffer, 'image/png', 'usages');

    const callArgs = mockClient.query.mock.calls[0];
    expect(callArgs[1][3]).toBe(800); // width
    expect(callArgs[1][4]).toBe(400); // height
  });

  test('debe propagar errores si falla la subida a S3', async () => {
    mockSend.mockRejectedValueOnce(new Error('Error de red'));

    const buffer = Buffer.from('imagen-original');
    await expect(
      uploadAndSave(mockClient, buffer, 'image/png', 'products')
    ).rejects.toThrow('Error de red');
  });
});

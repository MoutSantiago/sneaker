import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import 'reflect-metadata';
import { CatalogQueryDto } from './catalog-query.dto';

/**
 * Convierte un objeto plano en el DTO y lo valida, igual que hace el
 * ValidationPipe global (primero transforma y después valida).
 *
 * @param plain Query params tal como llegarían en la URL.
 * @returns El DTO resultante y la lista de errores de validación.
 */
async function validateQuery(plain: Record<string, unknown>) {
  const dto = plainToInstance(CatalogQueryDto, plain);
  const errors = await validate(dto);
  return { dto, errors };
}

describe('CatalogQueryDto', () => {
  it('should accept an empty query and apply default page and limit', async () => {
    const { dto, errors } = await validateQuery({});

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(dto.brand).toBeUndefined();
  });

  it('should split a comma-separated value into a list', async () => {
    const { dto, errors } = await validateQuery({ brand: 'Nike,Adidas' });

    expect(errors).toHaveLength(0);
    expect(dto.brand).toEqual(['Nike', 'Adidas']);
  });

  it('should trim spaces and discard empty items', async () => {
    const { dto, errors } = await validateQuery({ color: ' black , ,white,' });

    expect(errors).toHaveLength(0);
    expect(dto.color).toEqual(['black', 'white']);
  });

  it('should accept a repeated query param as a list', async () => {
    const { dto, errors } = await validateQuery({ brand: ['Nike', 'Adidas,Puma'] });

    expect(errors).toHaveLength(0);
    expect(dto.brand).toEqual(['Nike', 'Adidas', 'Puma']);
  });

  it('should turn an empty value into an empty list', async () => {
    const { dto, errors } = await validateQuery({ brand: '' });

    expect(errors).toHaveLength(0);
    expect(dto.brand).toEqual([]);
  });

  it('should apply the list rule to usage and category', async () => {
    const { dto, errors } = await validateQuery({ usage: 'running,casual', category: 'Hombre' });

    expect(errors).toHaveLength(0);
    expect(dto.usage).toEqual(['running', 'casual']);
    expect(dto.category).toEqual(['Hombre']);
  });

  it('should accept a list of valid product types', async () => {
    const { dto, errors } = await validateQuery({ type: 'SHOE,SOCK' });

    expect(errors).toHaveLength(0);
    expect(dto.type).toEqual(['SHOE', 'SOCK']);
  });

  it('should reject an unknown product type', async () => {
    const { errors } = await validateQuery({ type: 'SHOE,BOOT' });

    expect(errors.map((error) => error.property)).toContain('type');
  });

  it('should reject a list param that is not text', async () => {
    const { errors } = await validateQuery({ brand: { a: 'b' } });

    expect(errors.map((error) => error.property)).toContain('brand');
  });

  it('should convert size and price ranges from strings to numbers', async () => {
    const { dto, errors } = await validateQuery({
      minSize: '38',
      maxSize: '44.5',
      minPrice: '10',
      maxPrice: '50',
    });

    expect(errors).toHaveLength(0);
    expect(dto.minSize).toBe(38);
    expect(dto.maxSize).toBe(44.5);
    expect(dto.minPrice).toBe(10);
    expect(dto.maxPrice).toBe(50);
  });

  it('should reject a range value that is not a number', async () => {
    const { errors } = await validateQuery({ minSize: 'abc' });

    expect(errors.map((error) => error.property)).toContain('minSize');
  });

  it('should reject an invalid sortBy and order', async () => {
    const { errors } = await validateQuery({ sortBy: 'stock', order: 'up' });

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['sortBy', 'order']),
    );
  });

  it('should reject page or limit lower than 1', async () => {
    const { errors } = await validateQuery({ page: '0', limit: '0' });

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['page', 'limit']),
    );
  });

  it('should accept a search text and trim its spaces', async () => {
    const { dto, errors } = await validateQuery({ q: '  nike air  ' });

    expect(errors).toHaveLength(0);
    expect(dto.q).toBe('nike air');
  });

  it('should reject a search text that is not a string', async () => {
    const { errors } = await validateQuery({ q: ['a', 'b'] });

    expect(errors.map((error) => error.property)).toContain('q');
  });
});

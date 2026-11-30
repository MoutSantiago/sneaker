import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import 'reflect-metadata';
import { SearchProductsQueryDto } from './search-products-query.dto';

/**
 * Convierte un objeto plano en el DTO y lo valida, igual que hace el
 * ValidationPipe global (primero transforma y después valida).
 *
 * @param plain Query params tal como llegarían en la URL.
 * @returns El DTO resultante y la lista de errores de validación.
 */
async function validateQuery(plain: Record<string, unknown>) {
  const dto = plainToInstance(SearchProductsQueryDto, plain);
  const errors = await validate(dto);
  return { dto, errors };
}

describe('SearchProductsQueryDto', () => {
  it('should accept a valid q and apply default page and limit', async () => {
    const { dto, errors } = await validateQuery({ q: 'nike' });

    expect(errors).toHaveLength(0);
    expect(dto.q).toBe('nike');
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
  });

  it('should trim spaces around q', async () => {
    const { dto, errors } = await validateQuery({ q: '  air max  ' });

    expect(errors).toHaveLength(0);
    expect(dto.q).toBe('air max');
  });

  it('should convert page and limit from strings to numbers', async () => {
    const { dto, errors } = await validateQuery({ q: 'nike', page: '2', limit: '5' });

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(5);
  });

  it('should reject a missing q', async () => {
    const { errors } = await validateQuery({});

    expect(errors.map((error) => error.property)).toContain('q');
  });

  it('should reject an empty q', async () => {
    const { errors } = await validateQuery({ q: '' });

    expect(errors.map((error) => error.property)).toContain('q');
  });

  it('should reject a q made only of spaces', async () => {
    const { errors } = await validateQuery({ q: '   ' });

    expect(errors.map((error) => error.property)).toContain('q');
  });

  it('should reject limit lower than 1', async () => {
    const { errors } = await validateQuery({ q: 'nike', limit: '0' });

    expect(errors.map((error) => error.property)).toContain('limit');
  });
});

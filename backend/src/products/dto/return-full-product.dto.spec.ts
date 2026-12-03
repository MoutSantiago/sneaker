import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import 'reflect-metadata';
import { ReturnFullPorductDto } from './return-full-product.dto';

type Variant = ReturnFullPorductDto extends { variants: infer V }
  ? V extends Array<infer E>
    ? E
    : never
  : never;

/**
 * Convierte un objeto plano en el DTO y lo valida, igual que hace el
 * ValidationPipe global (primero transforma y después valida).
 *
 * @param plain Datos del producto tal como llegarían desde la capa de persistencia.
 * @returns El DTO resultante y la lista de errores de validación.
 */
async function validateDto(plain: Record<string, unknown>) {
  const dto = plainToInstance(ReturnFullPorductDto, plain);
  const errors = await validate(dto);
  return { dto, errors };
}

describe('ReturnFullPorductDto', () => {
  const validPlain = {
    id: 1,
    model: 'Air Max 90',
    description: 'Zapatilla clásica de running',
    price: 120.5,
    type: 'SHOE',
    material: 'Cuero',
    brand: 'Nike',
    variants: [
      {
        id: 10,
        product_id: 1,
        color: 'black',
        size: 42,
        stock: 5,
        price: 120.5,
      },
    ],
    colors: ['black', 'white'],
    sizes: [40, 41, 42],
  };

  it('should accept a valid product and return no errors', async () => {
    const { dto, errors } = await validateDto(validPlain);

    expect(errors).toHaveLength(0);
    expect(dto.id).toBe(1);
    expect(dto.model).toBe('Air Max 90');
    expect(dto.price).toBe(120.5);
    expect(dto.type).toBe('SHOE');
    expect(dto.variants).toHaveLength(1);
    expect(dto.colors).toEqual(['black', 'white']);
    expect(dto.sizes).toEqual([40, 41, 42]);
  });

  it('should reject a missing id', async () => {
    const { errors } = await validateDto({ ...validPlain, id: undefined });
    expect(errors.map((error) => error.property)).toContain('id');
  });

  it('should reject a negative id', async () => {
    const { errors } = await validateDto({ ...validPlain, id: -1 });
    expect(errors.map((error) => error.property)).toContain('id');
  });

  it('should reject an empty model', async () => {
    const { errors } = await validateDto({ ...validPlain, model: '' });
    expect(errors.map((error) => error.property)).toContain('model');
  });

  it('should reject a negative price', async () => {
    const { errors } = await validateDto({ ...validPlain, price: -10 });
    expect(errors.map((error) => error.property)).toContain('price');
  });

  it('should reject an empty type', async () => {
    const { errors } = await validateDto({ ...validPlain, type: '' });
    expect(errors.map((error) => error.property)).toContain('type');
  });

  it('should reject variants when not an array', async () => {
    const { errors } = await validateDto({
      ...validPlain,
      variants: 'no-array',
    });
    expect(errors.map((error) => error.property)).toContain('variants');
  });

  it('should reject colors when not an array', async () => {
    const { errors } = await validateDto({
      ...validPlain,
      colors: 'no-array',
    });
    expect(errors.map((error) => error.property)).toContain('colors');
  });

  it('should reject sizes when not an array', async () => {
    const { errors } = await validateDto({
      ...validPlain,
      sizes: 'no-array',
    });
    expect(errors.map((error) => error.property)).toContain('sizes');
  });
});

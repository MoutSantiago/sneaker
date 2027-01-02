import { apiPublic } from '../axios/public';
import { getSales } from './sales';

jest.mock('../axios/public', () => ({
  apiPublic: {
    get: jest.fn(),
  },
}));

const mockApiPublic = apiPublic as jest.Mocked<typeof apiPublic>;

describe('lib/api/sales', () => {
  it('pide las promociones con el límite por defecto y las devuelve', async () => {
    const sales = [{ id: 1, title: 'Oferta Running' }];
    mockApiPublic.get.mockResolvedValue({ data: sales });

    const result = await getSales();

    expect(mockApiPublic.get).toHaveBeenCalledWith('/sale', { params: { limit: 100 } });
    expect(result).toEqual(sales);
  });

  it('devuelve un array vacío si la API falla', async () => {
    mockApiPublic.get.mockRejectedValue(new Error('Network error'));

    const result = await getSales();

    expect(result).toEqual([]);
  });
});

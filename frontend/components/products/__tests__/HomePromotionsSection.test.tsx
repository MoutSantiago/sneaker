import { render, screen } from '@testing-library/react';
import HomePromotionsSection from '../HomePromotionsSection';
import { getSales } from '@/lib/api/sales';
import type { Sale } from '@/types';

jest.mock('next/server', () => ({
  connection: jest.fn(),
}));
jest.mock('@/lib/api/sales', () => ({
  getSales: jest.fn(),
}));

const mockGetSales = getSales as jest.MockedFunction<typeof getSales>;

const runningSale: Sale = {
  id: 1,
  title: 'Oferta Running',
  description: 'Descuento en productos para running.',
  discount_percentage: 20,
  start_date: '2020-01-01T00:00:00.000Z',
  end_date: '2099-01-01T00:00:00.000Z',
  rules: [],
};

const expiredSale: Sale = {
  ...runningSale,
  id: 2,
  title: 'Oferta vencida',
  end_date: '2020-02-01T00:00:00.000Z',
};

describe('HomePromotionsSection', () => {
  it('muestra una card por cada promoción vigente', async () => {
    mockGetSales.mockResolvedValue([runningSale, expiredSale]);

    render(await HomePromotionsSection());

    expect(screen.getAllByTestId('sale-card')).toHaveLength(1);
    expect(screen.getByTestId('sale-card-title')).toHaveTextContent('Oferta Running');
    expect(screen.getByTestId('sale-card-percentage')).toHaveTextContent('(20% OFF)');
  });

  it('muestra un mensaje si no hay promociones vigentes', async () => {
    mockGetSales.mockResolvedValue([expiredSale]);

    render(await HomePromotionsSection());

    expect(screen.getByText('No hay promociones vigentes.')).toBeInTheDocument();
    expect(screen.queryByTestId('carousel')).not.toBeInTheDocument();
  });
});

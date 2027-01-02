import { connection } from 'next/server';
import Carousel from '@/components/Carousel';
import SaleCard from './SaleCard';
import { getSales } from '@/lib/api/sales';
import { getActiveSales } from '@/lib/promotions';

/**
 * Carrusel de promociones vigentes de la página de inicio.
 * Es un componente de servidor: pide las promociones en cada visita.
 *
 * @returns {Promise<JSX.Element>} Carrusel de promociones o mensaje si no hay vigentes.
 */
export default async function HomePromotionsSection() {
  await connection();
  const sales = getActiveSales(await getSales());

  if (sales.length === 0) {
    return <p className='text-secondary'>No hay promociones vigentes.</p>;
  }

  return (
    <Carousel gap={16}>
      {sales.map((sale) => (
        <SaleCard
          key={sale.id}
          id={sale.id}
          title={sale.title}
          percentage={sale.discount_percentage}
          description={sale.description}
          image=''
        />
      ))}
    </Carousel>
  );
}

import ProductCard from '@/components/products/product_card';
import SaleCard from '@/components/products/sale_card';

export default function Home() {
  return (
    <main>
      <ProductCard
        id={1}
        model='Zapas fachas'
        description='Las zapas mas fachas que existen epico.'
        price={12.99}
        colors={['red', 'green', 'grey']}
        image='hola'
        sale={10}
        stock={20}
      />
      <SaleCard
        id={1}
        title='Promoción'
        description='Descuento en zapatillas de tractor. Descuento en zapatillas de tractor. Descuento en zapatillas de tractor. Descuento en zapatillas de tractor. Descuento en zapatillas de tractor.'
        image='hola'
        percentage={20}
      />
    </main>
  );
}

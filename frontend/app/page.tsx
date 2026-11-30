import ProductCard from '@/components/products/product_card';
import SaleCard from '@/components/products/sale_card';
import ComboCard from '@/components/products/combo_card';
import UsageCard from '@/components/usage_card';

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
      <ComboCard
        id={1}
        title='Combo 1'
        price={10.99}
        description='Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito Combo fachero facehrito'
        images={['1', '2']}
      />
      <UsageCard id={1} title='Basquet' image='1' />
    </main>
  );
}

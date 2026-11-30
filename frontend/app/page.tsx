import ProductCard from '@/components/product_card';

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
    </main>
  );
}

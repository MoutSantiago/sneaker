import VerticalProductCard from '@/components/products/VerticalPorductCard';

export default function Product() {
  return (
    <main>
      <VerticalProductCard
        id={1}
        model='Modelo'
        description='Descripción'
        price={9.99}
        colors={['red', 'green', 'gray']}
      />
    </main>
  );
}

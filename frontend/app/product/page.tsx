import VerticalProductCard from '@/components/products/VerticalPorductCard';
import Review from '@/components/Review';

export default function Product() {
  return (
    <main>
      {/* <VerticalProductCard
        id={1}
        model='Modelo'
        description='Descripción'
        price={9.99}
        colors={['red', 'green', 'gray']}
      /> */}
      <Review name='Axel Sandillu' text='Mu piola' date={new Date()} stars={5} />
    </main>
  );
}

import { ProductCard } from './ProductCard';
import { Product } from '../../../shared/types';

interface ProductGridProps {
  title: string;
  products: Product[];
  id?: string;
  user?: any;
  userFavorites?: string[];
  onFavoriteChange?: (productId: string, isFavorited: boolean) => void;
}

export function ProductGrid({ title, products, id, user, userFavorites = [], onFavoriteChange }: ProductGridProps) {
  return (
    <section id={id} className="max-w-6xl mx-auto px-4 sm:px-6 my-8 sm:my-12">
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-center mb-6 sm:mb-8 bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent">
        {title}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-12 sm:mb-16">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isFavorited={userFavorites.includes(product.id)}
            user={user}
            onFavorite={(productId) => {
              const isFavorited = !userFavorites.includes(productId);
              onFavoriteChange?.(productId, isFavorited);
            }}
          />
        ))}
      </div>
    </section>
  );
}
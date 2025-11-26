import { ShoppingCart } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Link } from 'react-router-dom';
import { Product } from '../types'; // 1. Importar el tipo correcto

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const handleButtonClick = (e: React.MouseEvent) => {
    // Detenemos la propagación para que al hacer clic en el botón
    // no se active el Link de la tarjeta completa.
    e.stopPropagation();
    e.preventDefault();
    onAddToCart(product);
  };

  return (
    <Link to={`/product/${product.id}`} className="block bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow group">
      <div className="flex flex-col h-full">
        <div className="relative aspect-square overflow-hidden bg-gray-100">
          <ImageWithFallback
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <span className="absolute top-3 right-3 bg-amber-700 text-white px-3 py-1 rounded-full text-sm">
            {product.category}
          </span>
        </div>
        <div className="p-4 flex flex-col flex-grow">
          <h3 className="text-gray-900 mb-2 font-semibold">{product.name}</h3>
          <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-grow">{product.description}</p>
          <div className="flex items-center justify-between mt-auto">
            <span className="text-amber-700 font-bold text-lg">${product.price.toFixed(2)}</span>
            <button
              onClick={handleButtonClick}
              className="bg-amber-700 text-white px-4 py-2 rounded-lg hover:bg-amber-800 transition-colors flex items-center gap-2 z-10"
            >
              <ShoppingCart className="w-4 h-4" />
              Añadir
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}

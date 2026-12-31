'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import colorStyles from '@/components/products/Colors.module.css';
import placeholder from '@/public/placeholder.webp';
import { Product, ProductVariant } from '@/types';
import { addToCart } from '@/lib/api/cart';
import { getFullProductWithCart } from '@/lib/api/products';
import ProductTypeIcon from '@/components/products/ProductTypeIcon';
import { getActivePromotion } from '@/lib/promotions';
import type { ProductType } from '@/types';

/**
 * Propiedades del componente ProductClient.
 */
type ProductClientProps = {
  /** Datos completos del producto obtenidos del servidor. */
  product: Product;
  /** Color inicial seleccionado (viene de los query params). Opcional. */
  initialColor?: string;
  /** Talle inicial seleccionado (viene de los query params). Opcional. */
  initialSize?: number;
};

/**
 * Componente cliente del detalle de producto.
 *
 * Maneja con `useState` la selección interactiva de color y talle. Al
 * inicializarse, si los query params no coinciden con ninguna variante se
 * usa la primera disponible. Al cambiar de color o talle, intenta mantener
 * el otro valor si existe una variante que coincida con ambos; de lo
 * contrario, toma la primera variante del nuevo valor y ajusta el otro
 * campo en consecuencia.
 *
 * @param product - Datos completos del producto.
 * @param initialColor - Color inicial seleccionado (opcional).
 * @param initialSize - Talle inicial seleccionado (opcional).
 * @returns El JSX de la sección del producto con sus variantes, colores y talles.
 */
export default function ProductClient({ product, initialColor, initialSize }: ProductClientProps) {
  const variants = product.variants;
  const initialSelection = useMemo(() => {
    if (variants.length === 0) {
      return { color: initialColor, size: initialSize };
    }

    const exact = variants.find((v) => v.color === initialColor && Number(v.size) === initialSize);

    if (exact) {
      return { color: initialColor, size: initialSize };
    } else if (initialColor) {
      // Si hay color inicial pero no hay talle (o no hay coincidencia exacta),
      // tomar la primera variante con ese color.
      const byColor = variants.find((v) => v.color === initialColor);
      if (byColor) {
        return { color: initialColor, size: Number(byColor.size) };
      } else {
        return { color: variants[0].color, size: Number(variants[0].size) };
      }
    } else if (initialSize !== undefined) {
      // Si hay talle inicial pero no hay color, tomar la primera variante con ese talle.
      const bySize = variants.find((v) => Number(v.size) === initialSize);
      if (bySize) {
        return { color: bySize.color, size: initialSize };
      } else {
        return { color: variants[0].color, size: Number(variants[0].size) };
      }
    } else {
      return { color: variants[0].color, size: Number(variants[0].size) };
    }
  }, [variants, initialColor, initialSize]);

  const [selectedColor, setSelectedColor] = useState<string | undefined>(initialSelection.color);
  const [selectedSize, setSelectedSize] = useState<number | undefined>(initialSelection.size);

  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Obtiene las variantes con el campo inCart desde el cliente (puede leer el token de auth).
  const [variantsWithCart, setVariantsWithCart] = useState<
    (ProductVariant & { inCart?: boolean })[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    getFullProductWithCart(product.id).then((data) => {
      if (!cancelled && data?.variants) {
        setVariantsWithCart(data.variants);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  /**
   * Devuelve las variantes enriquecidas con inCart si se pudo obtener, o las variantes
   * originales del servidor si no.
   */
  const effectiveVariants = useMemo(
    () => (variantsWithCart.length > 0 ? variantsWithCart : variants),
    [variantsWithCart, variants],
  );

  const selectedVariant = effectiveVariants.find(
    (v) => v.color === selectedColor && Number(v.size) === selectedSize,
  );

  const handleAddToCart = useCallback(async () => {
    if (!selectedVariant) return;
    setAdding(true);
    setError(null);
    try {
      await addToCart(selectedVariant.id);
      // Actualiza la variante local para que el botón cambie inmediatamente a "Ver en carrito".
      setVariantsWithCart((prev) =>
        prev.map((v) => (v.id === selectedVariant!.id ? { ...v, inCart: true } : v)),
      );
    } catch (err) {
      const e = err as { response?: { status?: number } };
      if (e?.response?.status === 409) {
        setError('No hay stock disponible para este producto.');
      } else if (e?.response?.status === 401) {
        router.push('/login');
      } else {
        setError('No se pudo agregar el producto al carrito.');
      }
    } finally {
      setAdding(false);
    }
  }, [selectedVariant, router]);

  /**
   * Selecciona un color.
   *
   * Si hay varias variantes con ese color, intenta mantener el talle
   * actualmente seleccionado. Si no existe ninguna variante con ese color
   * y talle, toma la primera variante de ese color y actualiza el talle
   * al que tiene.
   *
   * @param color - Color a seleccionar.
   */
  const handleSelectColor = (color: string) => {
    const byColor = variants.filter((v) => v.color === color);
    if (byColor.length === 0) return;

    const withCurrentSize = byColor.find((v) => Number(v.size) === selectedSize);
    const chosen = withCurrentSize ?? byColor[0];

    setSelectedColor(color);
    setSelectedSize(Number(chosen.size));
  };

  /**
   * Selecciona un talle.
   *
   * Si hay varias variantes con ese talle, intenta mantener el color
   * actualmente seleccionado. Si no existe ninguna variante con ese talle
   * y color, toma la primera variante de ese talle y actualiza el color
   * al que tiene.
   *
   * @param size - Talle a seleccionar.
   */
  const handleSelectSize = (size: number) => {
    const bySize = variants.filter((v) => Number(v.size) === size);
    if (bySize.length === 0) return;

    const withCurrentColor = bySize.find((v) => v.color === selectedColor);
    const chosen = withCurrentColor ?? bySize[0];

    setSelectedSize(size);
    setSelectedColor(chosen.color);
  };

  /**
   * Precio de la variante seleccionada, o del producto si no hay variante seleccionada.
   */
  const variantPrice = selectedVariant?.price
    ? Number(selectedVariant.price).toFixed(2)
    : Number(product.price).toFixed(2);

  const activePromotion = getActivePromotion(variantPrice, product);

  const typeParser = (type: string) => {
    switch (type) {
      case 'SHOE':
        return 'zapatillas';
      case 'SHOELACE':
        return 'cordón';
      case 'INSOLE':
        return 'plantilla';
      case 'SOCK':
        return 'medias';
    }
  };

  /**
   * Tags del producto: una con el usage y el resto con las tags y categories.
   */
  const productTags = [
    ...(product.type ? [typeParser(product.type)] : []),
    ...(product.usages ?? []),
    ...(product.tags ?? []),
    ...(product.categories ?? []),
  ];

  return (
    <section className={styles['product']}>
      <picture className={styles['product__picture']}>
        <Image
          className={styles['product__image']}
          src={selectedVariant?.image?.url ?? placeholder ?? '/placeholder.webp'}
          alt={product.model}
          width={selectedVariant?.image?.width ?? undefined}
          height={selectedVariant?.image?.height ?? undefined}
          priority
        />
      </picture>
      <div className={styles['product__info']}>
        <section className={styles['info__details']}>
          <h3 className={styles['title']}>{product.model}</h3>
          <div className={styles['tags']}>
            {productTags.map((tag, index) => (
              <span key={index} className='tag'>
                {tag}
              </span>
            ))}
          </div>
          <p className={styles['description']}>{product.description}</p>
          <div className={styles['other__details']}>
            <p>Marca: {`${product.brand}`}</p>
            <p>Material: {product.material}</p>
            {selectedVariant && <p>Stock disponible: {selectedVariant.stock}</p>}
          </div>
          {activePromotion ? (
            <div className={styles['promo']} data-testid='detail-promo'>
              <span className={styles['promo__tag']}>
                <span className={styles['promo__hole']} aria-hidden='true'></span>
                <ProductTypeIcon type={product.type as ProductType} />
                <strong>{`-${activePromotion.percentage}%`}</strong>
              </span>
              <span className={styles['price']}>${activePromotion.salePrice.toFixed(2)}</span>
              <del className={styles['promo__original']}>${variantPrice}</del>
            </div>
          ) : (
            <span className={styles['price']}>${variantPrice}</span>
          )}
        </section>

        <section>
          <h4 className={styles['subtitle']}>Color:</h4>
          <div className={styles['colors']}>
            {product.colors.map((color) => (
              <div
                key={color}
                onClick={() => handleSelectColor(color)}
                className={
                  selectedColor === color
                    ? `${styles['color__wrapper']} ${styles['color--selected']}`
                    : styles['color__wrapper']
                }
              >
                <span
                  className={`${styles.color} ${
                    colorStyles[`color--${color}` as keyof typeof colorStyles]
                  }`}
                ></span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h4 className={styles['subtitle']}>Talle:</h4>
          <div className={styles['sizes']}>
            {product.sizes.map((size) => (
              <button
                key={size}
                onClick={() => handleSelectSize(size)}
                className={
                  selectedSize === size
                    ? `${styles['size']} ${styles['size--selected']}`
                    : styles['size']
                }
              >
                {size}
              </button>
            ))}
          </div>
        </section>

        <section className={styles['buttons']}>
          {selectedVariant?.inCart ? (
            <Link
              href='/cart'
              className={styles['button--in-cart']}
              data-testid='product-add-to-cart'
              aria-label='Ver en carrito'
            >
              <span className={`icon ${styles['icon--cart']}`}></span>
              Ver en carrito
            </Link>
          ) : (
            <button
              type='button'
              onClick={handleAddToCart}
              disabled={adding || !selectedVariant}
              data-testid='product-add-to-cart'
            >
              <span className={`icon ${styles['icon--cart']}`}></span>
              {adding ? 'Agregando…' : 'Agregar al carrito'}
            </button>
          )}
          <button>
            <span className={`icon ${styles['icon--favorite']}`}></span>
            Agregar a favoritos
          </button>
        </section>

        {error && (
          <p className={styles['feedback--error']} role='alert' data-testid='product-add-error'>
            {error}
          </p>
        )}
      </div>
    </section>
  );
}

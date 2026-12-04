import AddToCartButton from "@/components/menu/AddToCartButton";

export default function MenuItemTile({onAddToCart, ...item}) {
  const {image, description, name, basePrice, sizes, extraIngredientPrices} = item;
  const hasSizesOrExtras = sizes?.length > 0 || extraIngredientPrices?.length > 0;

  return (
    <div className="bg-white p-5 rounded-xl border border-stone-200/80 hover:border-stone-300 transition-colors duration-150 flex flex-col h-full">
      <div className="relative h-40 mb-4 rounded-lg bg-stone-50 flex items-center justify-center p-3 overflow-hidden">
        {image ? (
          <img
            src={image}
            className="h-full w-full object-contain"
            alt={name}
          />
        ) : (
          <span className="text-xs text-stone-400">Sin imagen</span>
        )}
      </div>

      <div className="flex-grow flex flex-col">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <h4 className="font-medium text-base text-stone-900 leading-snug">
            {name}
          </h4>
          <span className="font-mono text-sm font-medium text-stone-900 tabular-nums shrink-0">
            Bs {basePrice}
          </span>
        </div>
        {description && (
          <p className="text-stone-500 text-xs line-clamp-2 leading-relaxed mb-4">
            {description}
          </p>
        )}
      </div>

      <div className="mt-auto pt-3 border-t border-stone-100 w-full">
        <AddToCartButton
          image={image}
          hasSizesOrExtras={hasSizesOrExtras}
          onClick={onAddToCart}
          basePrice={basePrice}
        />
      </div>
    </div>
  );
}

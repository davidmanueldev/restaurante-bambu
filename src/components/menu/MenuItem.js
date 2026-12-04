import {CartContext} from "@/components/AppContext";
import MenuItemTile from "@/components/menu/MenuItemTile";
import Image from "next/image";
import {useContext, useState} from "react";
import FlyingButton from "react-flying-item";

export default function MenuItem(menuItem) {
  const {
    image, name, description, basePrice,
    sizes, extraIngredientPrices,
  } = menuItem;
  const [selectedSize, setSelectedSize] = useState(sizes?.[0] || null);
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [showPopup, setShowPopup] = useState(false);
  const {addToCart} = useContext(CartContext);

  async function handleAddToCartButtonClick() {
    const hasOptions = (sizes?.length || 0) > 0 || (extraIngredientPrices?.length || 0) > 0;
    if (hasOptions && !showPopup) {
      setShowPopup(true);
      return;
    }
    addToCart(menuItem, selectedSize, selectedExtras);
    await new Promise(resolve => setTimeout(resolve, 600));
    setShowPopup(false);
  }

  function handleExtraThingClick(extraThing) {
    setSelectedExtras(prev => {
      const exists = prev.find(e => e._id === extraThing._id);
      if (exists) {
        return prev.filter(e => e._id !== extraThing._id);
      }
      return [...prev, extraThing];
    });
  }

  let selectedPrice = Number(basePrice || 0);
  if (selectedSize) {
    selectedPrice += Number(selectedSize.price || 0);
  }
  if (selectedExtras?.length > 0) {
    for (const extra of selectedExtras) {
      selectedPrice += Number(extra.price || 0);
    }
  }

  return (
    <>
      {showPopup && (
        <div
          onClick={() => setShowPopup(false)}
          className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-[100] p-4"
        >
          <div
            onClick={ev => ev.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden border border-stone-200 flex flex-col md:flex-row max-h-[90vh]"
          >
            {/* Image Section */}
            <div className="md:w-5/12 bg-stone-50 flex items-center justify-center p-6 relative min-h-[220px] md:min-h-0 border-b md:border-b-0 md:border-r border-stone-100">
              <div className="relative w-full h-full min-h-[180px]">
                {image && (
                  <Image
                    src={image}
                    alt={name}
                    fill
                    sizes="(max-width: 768px) 100vw, 40vw"
                    className="object-contain"
                  />
                )}
              </div>
            </div>

            {/* Content Section */}
            <div className="md:w-7/12 p-6 flex flex-col overflow-y-auto">
              <div className="mb-5">
                <h2 className="text-xl font-medium text-stone-900 tracking-tight mb-1.5">{name}</h2>
                {description && (
                  <p className="text-stone-500 text-xs leading-relaxed">
                    {description}
                  </p>
                )}
              </div>

              <div className="space-y-5 flex-grow">
                {sizes?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-stone-700 mb-2">
                      Tamaño de porción
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {sizes.map(size => (
                        <button
                          type="button"
                          key={size._id}
                          onClick={() => setSelectedSize(size)}
                          className={`!flex !flex-col !items-start p-3 rounded-lg border transition-colors text-xs ${
                            selectedSize?.name === size.name
                              ? 'border-primary-600 bg-primary-50/50 text-stone-900'
                              : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                          }`}
                        >
                          <span className="font-medium">{size.name}</span>
                          <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                            Bs {Number(basePrice || 0) + Number(size.price || 0)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {extraIngredientPrices?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-stone-700 mb-2">
                      Extras opcionales
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {extraIngredientPrices.map(extra => {
                        const active = selectedExtras.find(e => e._id === extra._id);
                        return (
                          <button
                            type="button"
                            key={extra._id}
                            onClick={() => handleExtraThingClick(extra)}
                            className={`!flex !flex-col !items-start p-3 rounded-lg border transition-colors text-xs ${
                              active
                                ? 'border-primary-600 bg-primary-50/50 text-stone-900'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                            }`}
                          >
                            <span className="font-medium">{extra.name}</span>
                            <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                              + Bs {extra.price}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-stone-100">
                <div className="flex justify-between items-baseline mb-4">
                  <span className="text-xs text-stone-500">Total</span>
                  <span className="text-xl font-medium font-mono text-stone-900 tabular-nums">
                    Bs {selectedPrice}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowPopup(false)}
                    className="px-4 py-2.5 text-xs font-medium text-stone-600 border border-stone-200 hover:bg-stone-50 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <div className="grow">
                    <FlyingButton targetTop={'5%'} targetLeft={'95%'} src={image}>
                      <div
                        className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center text-sm whitespace-nowrap cursor-pointer"
                        onClick={handleAddToCartButtonClick}
                      >
                        Añadir al carrito
                      </div>
                    </FlyingButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <MenuItemTile
        onAddToCart={handleAddToCartButtonClick}
        {...menuItem}
      />
    </>
  );
}

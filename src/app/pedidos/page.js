'use client';
import {CartContext} from "@/components/AppContext";
import Image from "next/image";
import {useContext, useEffect, useState} from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

export default function PedidosPage() {
  const {addToCart} = useContext(CartContext);
  const router = useRouter();

  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [totalPlates, setTotalPlates] = useState(null);
  const [activePlate, setActivePlate] = useState(0);
  const [plates, setPlates] = useState([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then(res => res.json()),
      fetch('/api/menu-items').then(res => res.json()),
    ])
      .then(([cats, items]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setMenuItems(Array.isArray(items) ? items : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function handleTotalPlatesChange(num) {
    setTotalPlates(num);
    const initialPlates = Array.from({length: num}).map((_, i) => ({
      id: `plate-${Date.now()}-${i}`,
      numCarnes: 1,
      carnes: [],
      guarnicion: null,
    }));
    setPlates(initialPlates);
    setActivePlate(0);
  }

  function getPlatePrice(plate) {
    let price = 0;
    if (plate.carnes?.length > 0) {
      price += plate.carnes.reduce((acc, carne) => acc + (carne.basePrice || 0), 0);
    }
    if (plate.guarnicion) {
      price += (plate.guarnicion.basePrice || 0);
    }
    return price;
  }

  function handleMeatSelection(item) {
    setPlates(prev => {
      const newPlates = [...prev];
      const plate = { ...newPlates[activePlate] };
      plate.carnes = [...plate.carnes];

      const alreadySelected = plate.carnes.find(c => c._id === item._id);

      if (alreadySelected) {
        plate.carnes = plate.carnes.filter(c => c._id !== item._id);
      } else {
        if (plate.carnes.length < plate.numCarnes) {
          plate.carnes.push(item);
        } else {
          toast.error(`Solo puedes seleccionar ${plate.numCarnes} carne(s) para este plato`);
        }
      }
      newPlates[activePlate] = plate;
      return newPlates;
    });
  }

  function handleSideSelection(item) {
    setPlates(prev => {
      const newPlates = [...prev];
      const plate = { ...newPlates[activePlate] };
      plate.guarnicion = item;
      newPlates[activePlate] = plate;
      return newPlates;
    });
  }

  function handleNumCarnesChange(num) {
    setPlates(prev => {
      const newPlates = [...prev];
      const plate = { ...newPlates[activePlate] };
      plate.numCarnes = num;
      if (plate.carnes.length > num) {
        plate.carnes = plate.carnes.slice(0, num);
      }
      newPlates[activePlate] = plate;
      return newPlates;
    });
  }

  function isPlateComplete(plate) {
    return plate.carnes.length === plate.numCarnes && plate.guarnicion !== null;
  }

  function allPlatesComplete() {
    if (!plates || plates.length === 0) return false;
    return plates.every(isPlateComplete);
  }

  function handleCheckout() {
    if (!allPlatesComplete()) {
      toast.error('Completa la configuración de todos los platos');
      return;
    }

    plates.forEach((plate) => {
      const product = {
        _id: plate.id,
        name: `Plato ${plate.numCarnes} ${plate.numCarnes === 1 ? 'carne' : 'carnes'}`,
        basePrice: getPlatePrice(plate),
        image: '/carne.png',
        description: `Carnes: ${plate.carnes.map(c => c.name).join(', ')} · Guarnición: ${plate.guarnicion.name}`,
        isPlate: true,
        plateConfig: plate,
      };
      addToCart(product);
    });

    toast.success('Platos añadidos al carrito');
    router.push('/cart');
  }

  if (loading) {
    return <div className="text-center py-20 text-sm text-stone-500">Cargando menú...</div>;
  }

  const mainCategoriesIds = categories.filter(c => c.type === 'main' || !c.type).map(c => c._id);
  const sideCategoriesIds = categories.filter(c => c.type === 'side').map(c => c._id);

  const carnes = menuItems.filter(i => mainCategoriesIds.includes(i.category));
  const guarniciones = menuItems.filter(i => sideCategoriesIds.includes(i.category));

  if (totalPlates === null) {
    return (
      <section className="mt-8 mb-24 max-w-xl mx-auto">
        <p className="text-xs font-medium text-stone-500 mb-1">Paso 1 de 2</p>
        <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900 mb-2">
          Arma tu pedido
        </h1>
        <p className="text-sm text-stone-500 mb-8">
          Indica cuántos platos deseas preparar para configurar cada uno.
        </p>

        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handleTotalPlatesChange(num)}
              className="bg-white border border-stone-200 hover:border-primary-600 hover:bg-primary-50/30 py-6 rounded-xl text-2xl font-medium font-mono tabular-nums text-stone-900 transition-colors"
            >
              {num}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Paso 2 de 2</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Configura tus platos
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setTotalPlates(null)}
          className="text-xs font-medium text-stone-600 hover:text-stone-900 border border-stone-200 bg-white px-3.5 py-2 rounded-lg self-start sm:self-auto"
        >
          Cambiar cantidad ({totalPlates})
        </button>
      </div>

      <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-6 items-start">
        {/* Left: Configurator */}
        <div className="bg-white p-6 rounded-xl border border-stone-200/80 space-y-8">
          {/* Plate Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 border-b border-stone-100">
            {plates.map((plate, index) => {
              const complete = isPlateComplete(plate);
              return (
                <button
                  type="button"
                  key={plate.id}
                  onClick={() => setActivePlate(index)}
                  className={`whitespace-nowrap px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activePlate === index
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${complete ? 'bg-primary-500' : 'bg-stone-400'}`} />
                  Plato {index + 1}
                </button>
              );
            })}
          </div>

          {/* 1. Size */}
          <div>
            <h2 className="text-sm font-medium text-stone-900 mb-3">1. Cantidad de carnes</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {[1, 2, 3].map(num => (
                <button
                  type="button"
                  key={num}
                  onClick={() => handleNumCarnesChange(num)}
                  className={`py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                    plates[activePlate].numCarnes === num
                      ? 'border-primary-600 bg-primary-50/50 text-stone-900'
                      : 'border-stone-200 text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {num} {num === 1 ? 'carne' : 'carnes'}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Meats */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-sm font-medium text-stone-900">
                2. Selecciona {plates[activePlate].numCarnes} {plates[activePlate].numCarnes === 1 ? 'carne' : 'carnes'}
              </h2>
              <span className="text-xs font-mono text-stone-400 tabular-nums">
                {plates[activePlate].carnes.length}/{plates[activePlate].numCarnes}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {carnes.map(item => {
                const isSelected = plates[activePlate].carnes.some(c => c._id === item._id);
                return (
                  <button
                    type="button"
                    key={item._id}
                    onClick={() => handleMeatSelection(item)}
                    className={`!flex !flex-col !items-center rounded-xl p-3 border transition-colors text-center ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50/40'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <div className="h-16 w-full relative mb-2">
                      <Image
                        src={item.image || '/carne.png'}
                        fill
                        sizes="120px"
                        alt={item.name}
                        className="object-contain"
                      />
                    </div>
                    <span className="font-medium text-xs text-stone-900">{item.name}</span>
                    <span className="font-mono text-[11px] text-stone-500 tabular-nums mt-0.5">Bs {item.basePrice}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Sides */}
          <div>
            <h2 className="text-sm font-medium text-stone-900 mb-3">3. Elige 1 guarnición</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {guarniciones.map(item => {
                const isSelected = plates[activePlate].guarnicion?._id === item._id;
                return (
                  <button
                    type="button"
                    key={item._id}
                    onClick={() => handleSideSelection(item)}
                    className={`!flex !flex-col !items-center rounded-xl p-3 border transition-colors text-center ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50/40'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <div className="h-16 w-full relative mb-2">
                      <Image
                        src={item.image || '/sallad1.png'}
                        fill
                        sizes="120px"
                        alt={item.name}
                        className="object-contain"
                      />
                    </div>
                    <span className="font-medium text-xs text-stone-900">{item.name}</span>
                    <span className="font-mono text-[11px] text-stone-500 tabular-nums mt-0.5">Bs {item.basePrice}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Ticket Summary */}
        <div className="lg:sticky lg:top-6 bg-stone-900 rounded-2xl p-6 text-stone-100">
          <h2 className="text-base font-medium text-white mb-4">Resumen del pedido</h2>

          <div className="divide-y divide-stone-800 max-h-[380px] overflow-y-auto mb-5 pr-1">
            {plates.map((plate, index) => (
              <div key={plate.id} className="py-3 first:pt-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-white inline-flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${isPlateComplete(plate) ? 'bg-primary-500' : 'bg-amber-500'}`} />
                    Plato {index + 1}
                  </span>
                  <span className="font-mono text-xs text-stone-300 tabular-nums">Bs {getPlatePrice(plate)}</span>
                </div>

                <div className="text-xs text-stone-400 space-y-0.5 pl-3.5">
                  <p>
                    Carnes: {plate.carnes.length > 0 ? plate.carnes.map(c => c.name).join(', ') : 'Pendiente'}
                  </p>
                  <p>
                    Guarnición: {plate.guarnicion ? plate.guarnicion.name : 'Pendiente'}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-stone-800">
            <div className="flex justify-between items-baseline mb-4">
              <span className="text-xs text-stone-400">Total estimado</span>
              <span className="text-2xl font-medium font-mono tabular-nums text-white">
                Bs {plates.reduce((acc, p) => acc + getPlatePrice(p), 0)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={!allPlatesComplete()}
              className="w-full bg-primary-600 hover:bg-primary-500 disabled:bg-stone-800 disabled:text-stone-500 text-white font-medium py-3 rounded-lg transition-colors"
            >
              Continuar al pago
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

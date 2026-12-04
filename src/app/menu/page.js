'use client';
import SectionHeaders from "@/components/layout/SectionHeaders";
import MenuItem from "@/components/menu/MenuItem";
import {useEffect, useState} from "react";

export default function MenuPage() {
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [searchPhrase, setSearchPhrase] = useState('');
  const [recommendations, setRecommendations] = useState(null);

  useEffect(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setCategories(data); })
      .catch(() => {});
    fetch('/api/menu-items')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setMenuItems(data); })
      .catch(() => {});
    fetch('/api/recommendations')
      .then(res => res.json())
      .then(data => setRecommendations(data))
      .catch(() => {});
  }, []);

  const filteredItems = menuItems.filter(item =>
    item.name.toLowerCase().includes(searchPhrase.toLowerCase())
  );

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <SectionHeaders mainHeader="Nuestro menú" subHeader="Carta completa" />

        <div className="w-full md:w-80 relative mb-8">
          <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-stone-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Buscar plato"
            className="!mb-0 !pl-10 !pr-9"
            value={searchPhrase}
            onChange={ev => setSearchPhrase(ev.target.value)}
          />
          {searchPhrase && (
            <button
              type="button"
              onClick={() => setSearchPhrase('')}
              className="absolute inset-y-0 right-2 !p-1.5 text-stone-400 hover:text-stone-700"
              aria-label="Limpiar búsqueda"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Recomendaciones */}
      {recommendations?.recommendations?.length > 0 && !searchPhrase && (
        <div className="mb-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-stone-200/80 pb-3 mb-6">
            <h3 className="text-lg font-medium text-stone-900">
              {recommendations.source === 'personal' ? 'Recomendado para ti' : 'Lo más pedido'}
            </h3>
            <span className="text-xs text-stone-500">
              {recommendations.source === 'personal' ? 'Basado en tus pedidos' : 'Popular hoy'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.recommendations.slice(0, 3).map(item => (
              <MenuItem key={item._id} {...item} />
            ))}
          </div>
        </div>
      )}

      {categories?.length > 0 && categories.map(c => {
        const categoryItems = filteredItems.filter(item => item.category === c._id);
        if (categoryItems.length === 0) return null;

        return (
          <div key={c._id} className="mb-14">
            <div className="flex items-baseline justify-between gap-4 border-b border-stone-200/80 pb-3 mb-6">
              <h3 className="text-lg font-medium text-stone-900">{c.name}</h3>
              <span className="text-xs font-mono text-stone-400 tabular-nums">
                {categoryItems.length} {categoryItems.length === 1 ? 'opción' : 'opciones'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryItems.map(item => (
                <MenuItem key={item._id} {...item} />
              ))}
            </div>
          </div>
        );
      })}

      {filteredItems.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl border border-stone-200">
          <h3 className="text-base font-medium text-stone-900 mb-1">Sin resultados</h3>
          <p className="text-sm text-stone-500 mb-4">No encontramos platos con ese nombre.</p>
          <button
            type="button"
            onClick={() => setSearchPhrase('')}
            className="text-sm font-medium text-primary-700 hover:text-primary-800"
          >
            Ver todo el menú
          </button>
        </div>
      )}
    </section>
  );
}

'use client';
import UserTabs from "@/components/layout/UserTabs";
import {useProfile} from "@/components/UseProfile";
import {redirect} from "next/navigation";
import {useEffect, useState} from "react";
import toast from "react-hot-toast";

function getElapsedMinutes(createdAt) {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (diff < 60) return `${diff} min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h}h ${m}m`;
}

function renderItemSummary(product) {
  if (product.plateConfig) {
    const carnes = product.plateConfig.carnes?.map(c => c.name).join(' + ') || 'Sin carne';
    const guar = product.plateConfig.guarnicion?.name || 'Sin guarnición';
    return `${product.name}: ${carnes} con ${guar}`;
  }
  const qty = product.quantity && product.quantity > 1 ? `${product.quantity}x ` : '';
  const size = product.size?.name ? ` (${product.size.name})` : '';
  return `${qty}${product.name}${size}`;
}

export default function KitchenPage() {
  const {data: profile, loading} = useProfile();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function loadOrders(silent = false) {
    if (!silent) setLoadingOrders(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
        setLastUpdated(new Date());
      }
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  }

  useEffect(() => {
    if (!loading) {
      if (!profile?.admin) {
        redirect('/');
        return;
      }
      loadOrders(false);
    }
  }, [loading, profile]);

  useEffect(() => {
    if (!autoRefresh || loading || !profile?.admin) return;
    const interval = setInterval(() => loadOrders(true), 8000);
    return () => clearInterval(interval);
  }, [autoRefresh, loading, profile]);

  async function moveOrder(_id, status) {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({_id, status}),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders(prev => prev.map(o => (o._id === _id ? updated : o)));
      const labels = {
        PREPARING: 'Comanda en preparación',
        READY: 'Comanda lista para entregar',
        DELIVERED: 'Comanda entregada',
      };
      toast.success(labels[status] || 'Estado actualizado');
    } else {
      toast.error('No se pudo actualizar la comanda');
    }
  }

  if (loading || loadingOrders) {
    return (
      <section className="mt-4 max-w-7xl mx-auto">
        <UserTabs isAdmin={true} />
        <div className="py-20 text-center text-sm text-stone-500">Cargando pantalla de cocina...</div>
      </section>
    );
  }

  const pendingOrders   = orders.filter(o => (o.status || 'PENDING') === 'PENDING');
  const preparingOrders = orders.filter(o => o.status === 'PREPARING');
  const readyOrders     = orders.filter(o => o.status === 'READY');

  const columns = [
    {
      id: 'PENDING',
      title: 'Pendientes',
      dotCls: 'bg-amber-500',
      items: pendingOrders,
      nextStatus: 'PREPARING',
      nextLabel: 'Iniciar preparación',
      btnCls: 'bg-stone-900 hover:bg-stone-800 text-white',
    },
    {
      id: 'PREPARING',
      title: 'En preparación',
      dotCls: 'bg-[#c2410c]',
      items: preparingOrders,
      nextStatus: 'READY',
      nextLabel: 'Marcar listo',
      btnCls: 'bg-primary-600 hover:bg-primary-700 text-white',
    },
    {
      id: 'READY',
      title: 'Listos para entregar',
      dotCls: 'bg-primary-600',
      items: readyOrders,
      nextStatus: 'DELIVERED',
      nextLabel: 'Entregado',
      btnCls: 'bg-white border border-stone-300 hover:bg-stone-50 text-stone-900',
    },
  ];

  return (
    <section className="mt-4 mb-24 max-w-7xl mx-auto">
      <UserTabs isAdmin={true} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Cocina</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Tablero de comandas
          </h1>
        </div>
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          {lastUpdated && (
            <span className="text-xs font-mono text-stone-400 tabular-nums">
              {lastUpdated.toLocaleTimeString('es-BO')}
            </span>
          )}
          <button
            onClick={() => setAutoRefresh(v => !v)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${autoRefresh ? 'bg-primary-600' : 'bg-stone-300'}`} />
            {autoRefresh ? 'En vivo' : 'Pausado'}
          </button>
          <button
            onClick={() => loadOrders(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-900 hover:bg-stone-800 text-white"
          >
            Actualizar
          </button>
        </div>
      </div>

      {/* 3-Column KDS Board */}
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {columns.map(col => (
          <div key={col.id} className="bg-stone-100/70 rounded-xl p-4 border border-stone-200/80 min-h-[420px]">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-200/80">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dotCls}`} />
                <h2 className="text-sm font-medium text-stone-900">{col.title}</h2>
              </div>
              <span className="text-xs font-mono text-stone-500 tabular-nums">{col.items.length}</span>
            </div>

            {col.items.length === 0 ? (
              <div className="text-center py-12 text-stone-400 text-xs">
                Sin comandas en esta etapa
              </div>
            ) : (
              <div className="space-y-3">
                {col.items.map(order => {
                  const products = Array.isArray(order.cartProducts)
                    ? order.cartProducts
                    : Object.values(order.cartProducts || {});

                  return (
                    <div
                      key={order._id}
                      className="bg-white rounded-xl p-4 border border-stone-200/90 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-stone-900">
                          {order.orderNumber || `#${order._id.slice(-5).toUpperCase()}`}
                        </span>
                        <span className="text-xs font-mono text-stone-400 tabular-nums">
                          {getElapsedMinutes(order.createdAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                        <span className="font-medium text-stone-800">
                          {order.orderType === 'DINE_IN' && order.tableNumber
                            ? `Mesa ${order.tableNumber}`
                            : `Para llevar${order.selectedTime ? ` · ${order.selectedTime}` : ''}`}
                        </span>
                        <span className={order.paid ? 'text-primary-700 font-medium' : 'text-amber-700 font-medium'}>
                          {order.paid ? 'Pagado' : 'Pendiente pago'}
                        </span>
                      </div>

                      <ul className="space-y-1 text-sm text-stone-800 border-t border-b border-stone-100 py-2.5">
                        {products.map((p, idx) => (
                          <li key={idx} className="leading-snug">
                            {renderItemSummary(p)}
                          </li>
                        ))}
                      </ul>

                      {order.notes && (
                        <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200/70 px-3 py-2 rounded-lg">
                          Nota: {order.notes}
                        </p>
                      )}

                      <button
                        onClick={() => moveOrder(order._id, col.nextStatus)}
                        className={`w-full py-2 rounded-lg font-medium text-xs transition-colors ${col.btnCls}`}
                      >
                        {col.nextLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

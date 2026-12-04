'use client';
import UserTabs from "@/components/layout/UserTabs";
import {useProfile} from "@/components/UseProfile";
import {dbTimeForHuman} from "@/libs/datetime";
import Link from "next/link";
import {useEffect, useState} from "react";
import toast from "react-hot-toast";

const ORDER_STATUS = {
  PENDING:   { label: 'Pendiente',      cls: 'bg-amber-100 text-amber-800' },
  PREPARING: { label: 'En preparación', cls: 'bg-orange-100 text-orange-800' },
  READY:     { label: 'Listo',          cls: 'bg-emerald-100 text-emerald-800' },
  DELIVERED: { label: 'Entregado',      cls: 'bg-blue-100 text-blue-800' },
  CANCELLED: { label: 'Cancelado',      cls: 'bg-red-100 text-red-700' },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const {data: profile} = useProfile();

  useEffect(() => {
    fetchOrders();
  }, []);

  function fetchOrders() {
    setLoadingOrders(true);
    fetch('/api/orders').then(res => {
      res.json().then(data => {
        setOrders(Array.isArray(data) ? data.reverse() : []);
        setLoadingOrders(false);
      });
    });
  }

  async function updateOrder(_id, payload) {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({_id, ...payload}),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders(prev => prev.map(o => (o._id === _id ? updated : o)));
      toast.success('Pedido actualizado');
    } else {
      toast.error('No se pudo actualizar el pedido');
    }
  }

  return (
    <section className="mt-8 mb-24 max-w-4xl mx-auto">
      <UserTabs isAdmin={profile.admin} />
      <div className="mt-8">
        {loadingOrders && (
          <div className="text-center py-12 text-gray-400">Cargando pedidos...</div>
        )}
        {!loadingOrders && orders.length === 0 && (
          <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-3xl">
            No hay pedidos registrados todavía.
          </div>
        )}
        {orders?.length > 0 && orders.map(order => {
          const statusKey = order.status || 'PENDING';
          const statusMeta = ORDER_STATUS[statusKey] || ORDER_STATUS.PENDING;
          const itemsList = Array.isArray(order.cartProducts)
            ? order.cartProducts
            : Object.values(order.cartProducts || {});

          return (
            <div
              key={order._id}
              className="bg-white mb-3 p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4"
            >
              <div className="grow space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {order.orderNumber && (
                    <span className="font-mono text-xs font-bold bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
                      {order.orderNumber}
                    </span>
                  )}
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${order.paid ? 'bg-emerald-500 text-white' : 'bg-red-400 text-white'}`}>
                    {order.paid ? 'Pagado' : 'No Pagado'}
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusMeta.cls}`}>
                    {statusMeta.label}
                  </span>
                  {order.orderType === 'DINE_IN' && order.tableNumber ? (
                    <span className="text-xs font-medium bg-stone-100 text-stone-700 px-2.5 py-0.5 rounded tabular-nums">
                      Mesa {order.tableNumber}
                    </span>
                  ) : (
                    <span className="text-xs font-medium bg-stone-100 text-stone-500 px-2.5 py-0.5 rounded tabular-nums">
                      Para llevar{order.selectedTime ? ` · ${order.selectedTime}` : ''}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 items-center">
                  <div className="font-semibold text-sm text-gray-800">{order.userEmail}</div>
                  <div className="text-gray-400 text-xs">{dbTimeForHuman(order.createdAt)}</div>
                </div>

                <div className="text-gray-500 text-xs">
                  {itemsList.map(p => `${p.quantity && p.quantity > 1 ? `${p.quantity}x ` : ''}${p.name}`).join(', ')}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center shrink-0">
                {profile.admin && (
                  <>
                    <select
                      value={statusKey}
                      onChange={e => updateOrder(order._id, {status: e.target.value})}
                      className="text-xs font-semibold border border-gray-200 rounded-full px-3 py-2 bg-gray-50 cursor-pointer"
                    >
                      <option value="PENDING">Pendiente</option>
                      <option value="PREPARING">En preparación</option>
                      <option value="READY">Listo</option>
                      <option value="DELIVERED">Entregado</option>
                      <option value="CANCELLED">Cancelado</option>
                    </select>
                    {!order.paid && (
                      <button
                        onClick={() => updateOrder(order._id, {paid: true})}
                        className="px-3 py-2 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Marcar Pagado
                      </button>
                    )}
                  </>
                )}
                <Link
                  href={'/orders/' + order._id}
                  className="px-4 py-2 rounded-full text-xs font-bold border border-gray-200 hover:bg-gray-100 text-gray-700"
                >
                  Ver detalle
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

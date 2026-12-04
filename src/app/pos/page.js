'use client';
import UserTabs from "@/components/layout/UserTabs";
import {useProfile} from "@/components/UseProfile";
import Image from "next/image";
import {redirect} from "next/navigation";
import {useEffect, useMemo, useState} from "react";
import toast from "react-hot-toast";

export default function PosPage() {
  const {data: profile, loading} = useProfile();
  const [activeTab, setActiveTab] = useState('pos');

  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');

  const [orderType, setOrderType] = useState('DINE_IN');
  const [tableNumber, setTableNumber] = useState('1');
  const [ticket, setTicket] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [markPaid, setMarkPaid] = useState(true);
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function fetchPosData() {
    setLoadingData(true);
    try {
      const [cats, items, tbls, ords] = await Promise.all([
        fetch('/api/categories').then(r => r.json()),
        fetch('/api/menu-items').then(r => r.json()),
        fetch('/api/tables').then(r => r.json()),
        fetch('/api/orders').then(r => r.json()),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setMenuItems(Array.isArray(items) ? items : []);
      setTables(Array.isArray(tbls) ? tbls : []);
      setOrders(Array.isArray(ords) ? ords.reverse() : []);
      if (Array.isArray(tbls) && tbls.length > 0) {
        setTableNumber(String(tbls[0].number));
      }
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (!loading) {
      if (!profile?.admin) {
        redirect('/');
        return;
      }
      fetchPosData();
    }
  }, [loading, profile]);

  function addToTicket(item) {
    setTicket(prev => {
      const idx = prev.findIndex(p => p._id === item._id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {...copy[idx], quantity: copy[idx].quantity + 1};
        return copy;
      }
      return [
        ...prev,
        {
          _id: item._id,
          name: item.name,
          basePrice: Number(item.basePrice || 0),
          image: item.image || '/carne.png',
          quantity: 1,
        },
      ];
    });
  }

  function updateQty(id, delta) {
    setTicket(prev =>
      prev
        .map(p => (p._id === id ? {...p, quantity: p.quantity + delta} : p))
        .filter(p => p.quantity > 0)
    );
  }

  const ticketTotal = useMemo(
    () => ticket.reduce((sum, p) => sum + Number(p.basePrice || 0) * Number(p.quantity || 1), 0),
    [ticket]
  );

  async function handleSubmitOrder() {
    if (ticket.length === 0) {
      toast.error('Agrega productos a la comanda primero');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          cartProducts: ticket,
          orderType,
          tableNumber: orderType === 'DINE_IN' ? Number(tableNumber) : null,
          paymentMethod,
          paid: markPaid,
          customerEmail,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'No se pudo registrar la comanda');
        return;
      }

      toast.success(`Comanda ${data.orderNumber} enviada a cocina`);
      setTicket([]);
      setNotes('');
      setCustomerEmail('');
      setOrders(prev => [data, ...prev]);
    } catch {
      toast.error('Error de conexión al registrar la comanda');
    } finally {
      setSubmitting(false);
    }
  }

  async function markOrderPaid(_id) {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({_id, paid: true}),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders(prev => prev.map(o => (o._id === _id ? updated : o)));
      toast.success('Cobro registrado en caja');
    }
  }

  const todayStats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayOrders = orders.filter(o => new Date(o.createdAt) >= startOfToday && o.status !== 'CANCELLED');

    function calcTotal(order) {
      if (typeof order.total === 'number' && order.total > 0) return order.total;
      const items = Array.isArray(order.cartProducts)
        ? order.cartProducts
        : Object.values(order.cartProducts || {});
      return items.reduce((s, p) => s + Number(p.basePrice || 0) * Number(p.quantity || 1), 0);
    }

    let paidTotal = 0;
    let pendingTotal = 0;
    const byMethod = {cash: 0, card: 0, qr_simple: 0, other: 0};

    todayOrders.forEach(o => {
      const t = calcTotal(o);
      if (o.paid) paidTotal += t;
      else pendingTotal += t;

      if (o.paymentMethod === 'cash') byMethod.cash += t;
      else if (o.paymentMethod === 'card' || o.paymentMethod === 'total' || o.paymentMethod === 'advance') byMethod.card += t;
      else if (o.paymentMethod === 'qr_simple') byMethod.qr_simple += t;
      else byMethod.other += t;
    });

    return {
      todayOrders,
      count: todayOrders.length,
      paidTotal,
      pendingTotal,
      grandTotal: paidTotal + pendingTotal,
      byMethod,
      calcTotal,
    };
  }, [orders]);

  if (loading || loadingData) {
    return (
      <section className="mt-4 max-w-7xl mx-auto">
        <UserTabs isAdmin={true} />
        <div className="py-20 text-center text-sm text-stone-500">Cargando punto de venta...</div>
      </section>
    );
  }

  const filteredItems = menuItems.filter(item => {
    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesSearch = !search.trim() || item.name?.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const paymentLabels = {
    cash: 'Efectivo',
    card: 'Tarjeta',
    qr_simple: 'QR Simple',
    total: 'Tarjeta',
    advance: 'Adelanto 30%',
  };

  return (
    <section className="mt-4 mb-24 max-w-7xl mx-auto">
      <UserTabs isAdmin={true} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Operaciones en caja</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Punto de venta
          </h1>
        </div>

        <div className="inline-flex bg-stone-100 p-1 rounded-lg border border-stone-200/80 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'pos'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Toma de pedidos
          </button>
          <button
            onClick={() => setActiveTab('caja')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors tabular-nums ${
              activeTab === 'caja'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Caja del día ({todayStats.count})
          </button>
        </div>
      </div>

      {activeTab === 'pos' && (
        <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-6 items-start">
          {/* Product Selector */}
          <div className="bg-white rounded-xl p-5 border border-stone-200/80">
            <div className="mb-4">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar producto"
                className="!mb-0"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-4">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors tabular-nums ${
                  selectedCategory === 'ALL'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Todos ({menuItems.length})
              </button>
              {categories.map(cat => (
                <button
                  key={cat._id}
                  onClick={() => setSelectedCategory(cat._id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat._id
                      ? 'bg-primary-600 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto pr-1">
              {filteredItems.map(item => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => addToTicket(item)}
                  className="!flex !flex-col !items-stretch text-left p-3 rounded-xl border border-stone-200 hover:border-stone-400 bg-white transition-colors"
                >
                  <div className="w-full h-20 bg-stone-50 rounded-lg overflow-hidden mb-2 flex items-center justify-center">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        width={80}
                        height={80}
                        className="object-contain w-full h-full"
                      />
                    ) : (
                      <span className="text-xs text-stone-400">Sin imagen</span>
                    )}
                  </div>
                  <p className="font-medium text-sm text-stone-900 leading-snug line-clamp-2">{item.name}</p>
                  <p className="text-stone-600 font-mono text-xs tabular-nums mt-1">Bs {item.basePrice}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Active Comanda */}
          <div className="bg-stone-900 rounded-2xl p-6 text-stone-100 lg:sticky lg:top-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-medium text-white">Comanda activa</h2>
              {ticket.length > 0 && (
                <button
                  onClick={() => setTicket([])}
                  className="!p-0 text-xs text-stone-400 hover:text-stone-200 font-medium"
                >
                  Limpiar
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 mb-4 bg-stone-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setOrderType('DINE_IN')}
                className={`py-2 rounded-md text-xs font-medium transition-colors ${
                  orderType === 'DINE_IN' ? 'bg-stone-700 text-white' : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                En mesa
              </button>
              <button
                type="button"
                onClick={() => setOrderType('TAKEOUT')}
                className={`py-2 rounded-md text-xs font-medium transition-colors ${
                  orderType === 'TAKEOUT' ? 'bg-stone-700 text-white' : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Para llevar
              </button>
            </div>

            {orderType === 'DINE_IN' && (
              <div className="mb-4">
                <label className="!text-stone-400">Mesa asignada</label>
                <select
                  value={tableNumber}
                  onChange={e => setTableNumber(e.target.value)}
                  className="!mb-0 !bg-stone-800 !border-stone-700 !text-white text-sm"
                >
                  {tables.map(t => (
                    <option key={t._id} value={t.number}>
                      Mesa {t.number} — {t.location} ({t.capacity} pers.)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Ticket items */}
            <div className="space-y-2 max-h-56 overflow-y-auto mb-4 pr-1">
              {ticket.length === 0 ? (
                <div className="text-center py-8 text-stone-500 text-xs border border-dashed border-stone-700 rounded-xl">
                  Selecciona productos para armar la comanda
                </div>
              ) : (
                ticket.map(item => (
                  <div key={item._id} className="flex items-center justify-between gap-2 bg-stone-800/80 px-3 py-2.5 rounded-lg">
                    <div className="min-w-0">
                      <p className="font-medium text-xs text-white truncate">{item.name}</p>
                      <p className="text-[11px] font-mono text-stone-400 tabular-nums">Bs {item.basePrice}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item._id, -1)}
                        className="w-6 h-6 !p-0 rounded bg-stone-700 hover:bg-stone-600 text-white text-xs"
                      >
                        -
                      </button>
                      <span className="font-mono text-xs w-5 text-center tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item._id, 1)}
                        className="w-6 h-6 !p-0 rounded bg-primary-600 hover:bg-primary-500 text-white text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Payment method */}
            <div className="mb-4">
              <label className="!text-stone-400">Método de pago</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  {id: 'cash', label: 'Efectivo'},
                  {id: 'card', label: 'Tarjeta'},
                  {id: 'qr_simple', label: 'QR Simple'},
                ].map(m => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${
                      paymentMethod === m.id
                        ? 'bg-primary-600 text-white'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="Correo del cliente (opcional, suma puntos)"
                className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500 !text-xs !py-2"
              />
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Notas para cocina"
                className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500 !text-xs !py-2"
              />
              <label className="!flex items-center gap-2 !text-xs !text-stone-300 !font-normal cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={markPaid}
                  onChange={e => setMarkPaid(e.target.checked)}
                  className="rounded accent-primary-600"
                />
                Cobrado en caja
              </label>
            </div>

            <div className="pt-4 border-t border-stone-800">
              <div className="flex justify-between items-baseline mb-4">
                <span className="text-xs text-stone-400">Total comanda</span>
                <span className="text-2xl font-medium font-mono tabular-nums text-white">Bs {ticketTotal}</span>
              </div>
              <button
                type="button"
                disabled={ticket.length === 0 || submitting}
                onClick={handleSubmitOrder}
                className="w-full bg-primary-600 hover:bg-primary-500 disabled:bg-stone-800 disabled:text-stone-500 text-white font-medium py-3 rounded-lg transition-colors"
              >
                {submitting ? 'Enviando...' : 'Enviar comanda a cocina'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'caja' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Ventas del día</p>
              <p className="text-3xl font-medium text-stone-900 tabular-nums mt-2">Bs {todayStats.grandTotal}</p>
              <p className="text-xs text-stone-500 mt-1 tabular-nums">{todayStats.count} comandas</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Cobrado en caja</p>
              <p className="text-3xl font-medium text-primary-700 tabular-nums mt-2">Bs {todayStats.paidTotal}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Por cobrar</p>
              <p className="text-3xl font-medium text-amber-700 tabular-nums mt-2">Bs {todayStats.pendingTotal}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500 mb-2">Desglose por método</p>
              <div className="text-xs text-stone-600 space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span>Efectivo</span>
                  <span className="font-mono text-stone-900">Bs {todayStats.byMethod.cash}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tarjeta</span>
                  <span className="font-mono text-stone-900">Bs {todayStats.byMethod.card}</span>
                </div>
                <div className="flex justify-between">
                  <span>QR Simple</span>
                  <span className="font-mono text-stone-900">Bs {todayStats.byMethod.qr_simple}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200/80">
            <div className="px-6 py-4 border-b border-stone-100">
              <h2 className="text-sm font-medium text-stone-900">Comandas registradas hoy</h2>
            </div>
            {todayStats.todayOrders.length === 0 ? (
              <p className="text-center py-10 text-xs text-stone-400">Sin comandas registradas hoy.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {todayStats.todayOrders.map(o => (
                  <div key={o._id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-stone-600">
                          {o.orderNumber || o._id.slice(-6)}
                        </span>
                        <span className="text-xs font-medium text-stone-900">
                          {o.orderType === 'DINE_IN' && o.tableNumber ? `Mesa ${o.tableNumber}` : 'Para llevar'}
                        </span>
                        <span className="text-xs font-mono text-stone-400 tabular-nums">
                          {new Date(o.createdAt).toLocaleTimeString('es-BO', {hour: '2-digit', minute: '2-digit'})}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {paymentLabels[o.paymentMethod] || o.paymentMethod || 'Sin método'} · {o.status || 'PENDING'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm font-medium text-stone-900 tabular-nums">
                        Bs {todayStats.calcTotal(o)}
                      </span>
                      {o.paid ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-primary-700 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
                          Pagado
                        </span>
                      ) : (
                        <button
                          onClick={() => markOrderPaid(o._id)}
                          className="text-xs font-medium bg-primary-600 hover:bg-primary-700 text-white px-3 py-1.5 rounded-lg"
                        >
                          Cobrar
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

'use client';
import UserTabs from "@/components/layout/UserTabs";
import {useProfile} from "@/components/UseProfile";
import {redirect} from "next/navigation";
import {useEffect, useState} from "react";
import toast from "react-hot-toast";

const STATUS_META = {
  PENDING:   { label: 'Pendiente',  dot: 'bg-amber-500',   text: 'text-amber-800' },
  CONFIRMED: { label: 'Confirmada', dot: 'bg-primary-600', text: 'text-primary-800' },
  COMPLETED: { label: 'Completada', dot: 'bg-stone-500',   text: 'text-stone-700' },
  CANCELLED: { label: 'Cancelada',  dot: 'bg-red-500',     text: 'text-red-700' },
  NO_SHOW:   { label: 'No asistió', dot: 'bg-stone-400',   text: 'text-stone-500' },
};

export default function AdminReservationsPage() {
  const {data: profile, loading} = useProfile();
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [section, setSection] = useState('reservations');
  const [loadingData, setLoadingData] = useState(true);

  const [newNumber, setNewNumber] = useState('');
  const [newCapacity, setNewCapacity] = useState('4');
  const [newLocation, setNewLocation] = useState('Salón Principal');

  async function fetchAll() {
    setLoadingData(true);
    try {
      const [rRes, tRes] = await Promise.all([
        fetch('/api/reservations?scope=all'),
        fetch('/api/tables?all=1'),
      ]);
      setReservations(await rRes.json());
      setTables(await tRes.json());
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
      fetchAll();
    }
  }, [loading, profile]);

  async function updateStatus(_id, status) {
    const res = await fetch('/api/reservations', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({_id, status}),
    });
    if (res.ok) {
      toast.success(`Estado actualizado a ${STATUS_META[status]?.label || status}`);
      setReservations(prev => prev.map(r => (r._id === _id ? {...r, status} : r)));
    } else {
      toast.error('Error al actualizar estado');
    }
  }

  async function handleAddTable(e) {
    e.preventDefault();
    const res = await fetch('/api/tables', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        number: Number(newNumber),
        capacity: Number(newCapacity),
        location: newLocation,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || 'No se pudo agregar la mesa');
      return;
    }
    toast.success(`Mesa ${data.number} agregada`);
    setNewNumber('');
    fetchAll();
  }

  async function toggleTableActive(table) {
    const res = await fetch('/api/tables', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        _id: table._id,
        capacity: table.capacity,
        location: table.location,
        active: !table.active,
      }),
    });
    if (res.ok) {
      toast.success(`Mesa ${table.number} ${!table.active ? 'activada' : 'desactivada'}`);
      fetchAll();
    }
  }

  if (loading || loadingData) {
    return (
      <section className="mt-4 max-w-6xl mx-auto">
        <UserTabs isAdmin={true} />
        <div className="py-20 text-center text-sm text-stone-500">Cargando reservaciones...</div>
      </section>
    );
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  const stats = {
    total: reservations.length,
    pending: reservations.filter(r => r.status === 'PENDING').length,
    confirmed: reservations.filter(r => r.status === 'CONFIRMED').length,
    today: reservations.filter(r => r.date === todayISO && ['PENDING', 'CONFIRMED'].includes(r.status)).length,
  };

  const filtered = filter === 'ALL' ? reservations : reservations.filter(r => r.status === filter);

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      <UserTabs isAdmin={true} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Administración</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Reservaciones y mesas
          </h1>
        </div>

        <div className="inline-flex bg-stone-100 p-1 rounded-lg border border-stone-200/80 self-start sm:self-auto">
          <button
            onClick={() => setSection('reservations')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors tabular-nums ${
              section === 'reservations'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Reservaciones ({reservations.length})
          </button>
          <button
            onClick={() => setSection('tables')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors tabular-nums ${
              section === 'tables'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Mesas ({tables.length})
          </button>
        </div>
      </div>

      {section === 'reservations' && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Total registradas</p>
              <p className="text-3xl font-medium text-stone-900 tabular-nums mt-2">{stats.total}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Pendientes</p>
              <p className="text-3xl font-medium text-amber-700 tabular-nums mt-2">{stats.pending}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Confirmadas</p>
              <p className="text-3xl font-medium text-primary-700 tabular-nums mt-2">{stats.confirmed}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Activas hoy</p>
              <p className="text-3xl font-medium text-stone-900 tabular-nums mt-2">{stats.today}</p>
            </div>
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap gap-1.5">
            {[
              {id: 'ALL', label: 'Todas'},
              {id: 'PENDING', label: 'Pendientes'},
              {id: 'CONFIRMED', label: 'Confirmadas'},
              {id: 'COMPLETED', label: 'Completadas'},
              {id: 'CANCELLED', label: 'Canceladas'},
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === f.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Reservations list */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-sm text-stone-400 border border-stone-200/80">
              No hay reservaciones en esta categoría.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-stone-200/80 divide-y divide-stone-100">
              {filtered.map(res => {
                const meta = STATUS_META[res.status] || STATUS_META.PENDING;
                return (
                  <div
                    key={res._id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-1">
                        <span className="font-mono text-xs text-stone-500">{res.reservationCode}</span>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                        <span className="text-xs font-medium text-stone-700 bg-stone-100 px-2 py-0.5 rounded tabular-nums">
                          Mesa {res.tableNumber}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-stone-900 tabular-nums">
                        {res.customerName} · {res.date} a las {res.timeSlot}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                        {res.partySize} personas · {res.phone} · {res.userEmail}
                      </p>
                      {res.notes && (
                        <p className="text-xs text-stone-500 mt-1">Nota: {res.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {res.status === 'PENDING' && (
                        <button
                          onClick={() => updateStatus(res._id, 'CONFIRMED')}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary-600 hover:bg-primary-700 text-white"
                        >
                          Confirmar
                        </button>
                      )}
                      {['PENDING', 'CONFIRMED'].includes(res.status) && (
                        <>
                          <button
                            onClick={() => updateStatus(res._id, 'COMPLETED')}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-900 hover:bg-stone-800 text-white"
                          >
                            Completar
                          </button>
                          <button
                            onClick={() => updateStatus(res._id, 'NO_SHOW')}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-200 text-stone-600 hover:bg-stone-50"
                          >
                            No asistió
                          </button>
                          <button
                            onClick={() => updateStatus(res._id, 'CANCELLED')}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-200 text-red-600 hover:bg-red-50"
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'tables' && (
        <div className="grid lg:grid-cols-[0.85fr_1.15fr] gap-6 items-start">
          <form onSubmit={handleAddTable} className="bg-white rounded-xl p-6 border border-stone-200/80 space-y-3">
            <h2 className="text-sm font-medium text-stone-900 mb-2">Nueva mesa</h2>
            <div>
              <label>Número de mesa</label>
              <input
                type="number"
                min={1}
                required
                value={newNumber}
                onChange={e => setNewNumber(e.target.value)}
                placeholder="9"
                className="!mb-0"
              />
            </div>
            <div>
              <label>Capacidad (personas)</label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={newCapacity}
                onChange={e => setNewCapacity(e.target.value)}
                className="!mb-0"
              />
            </div>
            <div>
              <label>Ubicación</label>
              <select
                value={newLocation}
                onChange={e => setNewLocation(e.target.value)}
                className="!mb-0"
              >
                <option value="Salón Principal">Salón Principal</option>
                <option value="Terraza">Terraza</option>
                <option value="Zona VIP">Zona VIP</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 rounded-lg mt-2"
            >
              Crear mesa
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-3">
            {tables.map(t => (
              <div
                key={t._id}
                className={`p-4 rounded-xl border ${
                  t.active ? 'bg-white border-stone-200/80' : 'bg-stone-50 border-stone-200/60 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-sm text-stone-900 tabular-nums">Mesa {t.number}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                    <span className={`w-1.5 h-1.5 rounded-full ${t.active ? 'bg-primary-600' : 'bg-stone-300'}`} />
                    {t.active ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mb-3 tabular-nums">
                  {t.location} · {t.capacity} personas
                </p>
                <button
                  onClick={() => toggleTableActive(t)}
                  className="w-full py-1.5 rounded-lg text-xs font-medium border border-stone-200 text-stone-700 hover:bg-stone-50"
                >
                  {t.active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

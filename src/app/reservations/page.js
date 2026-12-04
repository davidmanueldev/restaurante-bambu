'use client';
import {useProfile} from "@/components/UseProfile";
import {useSession} from "next-auth/react";
import {useEffect, useState} from "react";
import toast from "react-hot-toast";

const TIME_SLOTS = [
  '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '16:00', '17:00', '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00',
];

const STATUS_META = {
  PENDING:   { label: 'Pendiente',  dot: 'bg-amber-500',   text: 'text-amber-800' },
  CONFIRMED: { label: 'Confirmada', dot: 'bg-primary-600', text: 'text-primary-800' },
  COMPLETED: { label: 'Completada', dot: 'bg-stone-500',   text: 'text-stone-700' },
  CANCELLED: { label: 'Cancelada',  dot: 'bg-red-500',     text: 'text-red-700' },
  NO_SHOW:   { label: 'No asistió', dot: 'bg-stone-400',   text: 'text-stone-500' },
};

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ReservationsPage() {
  const {data: session} = useSession();
  const {data: profile} = useProfile();

  const [activeTab, setActiveTab] = useState('new');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState('19:00');
  const [partySize, setPartySize] = useState(2);

  const [tables, setTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(true);
  const [selectedTableId, setSelectedTableId] = useState(null);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCreated, setLastCreated] = useState(null);

  const [myReservations, setMyReservations] = useState([]);
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    if (session?.user?.name && !customerName) setCustomerName(session.user.name);
    if (session?.user?.email && !email) setEmail(session.user.email);
  }, [session]);

  useEffect(() => {
    if (profile?.phone && !phone) setPhone(profile.phone);
    if (profile?.name && !customerName) setCustomerName(profile.name);
  }, [profile]);

  useEffect(() => {
    setLoadingTables(true);
    setSelectedTableId(null);
    fetch(`/api/tables?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}`)
      .then(res => res.json())
      .then(data => {
        setTables(Array.isArray(data) ? data : []);
        setLoadingTables(false);
      })
      .catch(() => setLoadingTables(false));
  }, [date, timeSlot]);

  function loadMyReservations() {
    setLoadingMine(true);
    fetch('/api/reservations')
      .then(res => res.json())
      .then(data => {
        setMyReservations(Array.isArray(data) ? data : []);
        setLoadingMine(false);
      })
      .catch(() => setLoadingMine(false));
  }

  useEffect(() => {
    if (activeTab === 'mine' && session?.user?.email) {
      loadMyReservations();
    }
  }, [activeTab, session]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedTableId) {
      toast.error('Selecciona una mesa disponible');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          tableId: selectedTableId,
          date,
          timeSlot,
          partySize,
          customerName,
          email,
          phone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'No se pudo crear la reservación');
        return;
      }

      setLastCreated(data);
      setNotes('');
      setSelectedTableId(null);
      toast.success(`Mesa ${data.tableNumber} reservada (${data.reservationCode})`);

      const tRes = await fetch(`/api/tables?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}`);
      setTables(await tRes.json());
    } catch {
      toast.error('Error de conexión al reservar');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelReservation(id) {
    const res = await fetch('/api/reservations', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({_id: id, status: 'CANCELLED'}),
    });
    if (res.ok) {
      toast.success('Reservación cancelada');
      loadMyReservations();
    } else {
      toast.error('No se pudo cancelar la reservación');
    }
  }

  const selectedTable = tables.find(t => t._id === selectedTableId);

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      {/* Header + Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Restaurante Bambú</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Reservación de mesas
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Consulta la disponibilidad en tiempo real y reserva tu mesa según fecha, horario y comensales.
          </p>
        </div>

        <div className="inline-flex bg-stone-100 p-1 rounded-lg border border-stone-200/80 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('new')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'new'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Nueva reservación
          </button>
          <button
            onClick={() => setActiveTab('mine')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'mine'
                ? 'bg-white text-stone-900 shadow-sm border border-stone-200/60'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            Mis reservaciones
          </button>
        </div>
      </div>

      {activeTab === 'new' && (
        <div className="space-y-6">
          {lastCreated && (
            <div className="bg-white border border-primary-600/30 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-primary-600 mt-1.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    Reservación registrada
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                    Mesa {lastCreated.tableNumber} · {lastCreated.date} a las {lastCreated.timeSlot} · {lastCreated.partySize} personas
                  </p>
                </div>
              </div>
              <div className="bg-stone-50 px-3.5 py-2 rounded-lg border border-stone-200 text-right">
                <span className="block text-[11px] text-stone-500">Código</span>
                <span className="font-mono font-medium text-sm text-stone-900">{lastCreated.reservationCode}</span>
              </div>
            </div>
          )}

          {/* Step 1: Filters */}
          <div className="bg-white rounded-xl p-6 border border-stone-200/80">
            <h2 className="text-sm font-medium text-stone-900 mb-4">1. Fecha, horario y comensales</h2>
            <div className="grid sm:grid-cols-3 gap-5">
              <div>
                <label>Fecha</label>
                <input
                  type="date"
                  min={getTodayISO()}
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="!mb-0"
                />
              </div>

              <div>
                <label>Horario</label>
                <select
                  value={timeSlot}
                  onChange={e => setTimeSlot(e.target.value)}
                  className="!mb-0"
                >
                  {TIME_SLOTS.map(slot => (
                    <option key={slot} value={slot}>{slot} hrs</option>
                  ))}
                </select>
              </div>

              <div>
                <label>Comensales</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                    <button
                      type="button"
                      key={n}
                      onClick={() => {
                        setPartySize(n);
                        setSelectedTableId(null);
                      }}
                      className={`!px-0 py-2 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                        partySize === n
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-6 items-start">
            {/* Step 2: Table Map */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="text-sm font-medium text-stone-900">2. Mesas disponibles</h2>
                <div className="flex items-center gap-4 text-xs text-stone-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-600" /> Disponible
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Ocupada
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-stone-300" /> Menor capacidad
                  </span>
                </div>
              </div>

              {loadingTables ? (
                <div className="py-12 text-center text-xs text-stone-400">
                  Consultando disponibilidad...
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {tables.map(table => {
                    const fits = table.capacity >= partySize;
                    const selectable = table.available && fits;
                    const isSelected = selectedTableId === table._id;

                    return (
                      <button
                        type="button"
                        key={table._id}
                        disabled={!selectable}
                        onClick={() => setSelectedTableId(table._id)}
                        className={`!block text-left p-4 rounded-xl border transition-colors ${
                          isSelected
                            ? 'border-primary-600 bg-primary-50/40 ring-1 ring-primary-600/20'
                            : selectable
                              ? 'border-stone-200 bg-white hover:border-stone-400'
                              : 'border-stone-200/60 bg-stone-50 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-medium text-sm text-stone-900 tabular-nums">
                            Mesa {table.number}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                !table.available
                                  ? 'bg-red-500'
                                  : !fits
                                    ? 'bg-stone-300'
                                    : 'bg-primary-600'
                              }`}
                            />
                            {!table.available
                              ? 'Ocupada'
                              : !fits
                                ? `Máx. ${table.capacity}`
                                : isSelected
                                  ? 'Seleccionada'
                                  : 'Disponible'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-stone-500">
                          <span>{table.location}</span>
                          <span className="font-mono tabular-nums">{table.capacity} pers.</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Booking Form */}
            <div className="bg-stone-900 rounded-2xl p-6 text-stone-100">
              <h2 className="text-sm font-medium text-white mb-1">3. Datos de contacto</h2>
              <p className="text-xs text-stone-400 mb-5 tabular-nums">
                {selectedTable
                  ? `Mesa ${selectedTable.number} (${selectedTable.location}) · ${date} · ${timeSlot}`
                  : 'Selecciona una mesa disponible para continuar'}
              </p>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="!text-stone-300">Nombre completo</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    placeholder="María López"
                    className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500"
                  />
                </div>

                <div>
                  <label className="!text-stone-300">Correo electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500"
                  />
                </div>

                <div>
                  <label className="!text-stone-300">Teléfono</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="71234567"
                    className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500"
                  />
                </div>

                <div>
                  <label className="!text-stone-300">Notas adicionales</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Cumpleaños, silla para niño, alergias"
                    className="!mb-0 !bg-stone-800 !border-stone-700 !text-white placeholder:!text-stone-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!selectedTableId || submitting}
                  className="w-full mt-2 bg-primary-600 hover:bg-primary-500 disabled:bg-stone-800 disabled:text-stone-500 text-white font-medium py-3 rounded-lg transition-colors"
                >
                  {submitting ? 'Reservando...' : 'Confirmar reservación'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'mine' && (
        <div className="max-w-3xl">
          {!session?.user?.email ? (
            <div className="bg-white rounded-xl p-8 text-center border border-stone-200">
              <p className="text-sm text-stone-600 mb-4">
                Inicia sesión para consultar o cancelar tus reservaciones.
              </p>
              <a
                href="/login"
                className="inline-flex bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
              >
                Iniciar sesión
              </a>
            </div>
          ) : loadingMine ? (
            <div className="py-12 text-center text-xs text-stone-400">Cargando reservaciones...</div>
          ) : myReservations.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center border border-stone-200 text-sm text-stone-500">
              No tienes reservaciones registradas.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-stone-200/80 divide-y divide-stone-100">
              {myReservations.map(res => {
                const meta = STATUS_META[res.status] || STATUS_META.PENDING;
                return (
                  <div
                    key={res._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-mono text-xs text-stone-500">{res.reservationCode}</span>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-stone-900 tabular-nums">
                        Mesa {res.tableNumber} · {res.date} a las {res.timeSlot}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                        {res.partySize} personas · Tel. {res.phone}
                        {res.notes ? ` · ${res.notes}` : ''}
                      </p>
                    </div>
                    {['PENDING', 'CONFIRMED'].includes(res.status) && (
                      <button
                        onClick={() => handleCancelReservation(res._id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-200 text-stone-600 hover:text-red-600 hover:border-red-200 transition-colors shrink-0"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

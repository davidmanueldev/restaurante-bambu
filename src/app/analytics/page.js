'use client';
import UserTabs from "@/components/layout/UserTabs";
import { useProfile } from "@/components/UseProfile";
import { redirect } from "next/navigation";
import { useEffect, useState } from "react";

function StatCard({ label, value, sub, highlight = false }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-stone-200/80">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-stone-500">{label}</span>
        {highlight && <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />}
      </div>
      <div className="text-3xl font-medium tracking-tight text-stone-900 tabular-nums mt-2">
        {value}
      </div>
      {sub && <div className="text-xs text-stone-500 mt-1.5 tabular-nums">{sub}</div>}
    </div>
  );
}

function TrendDelta({ trend, changePercent }) {
  if (trend === "up") {
    return (
      <span className="text-xs font-medium text-primary-700 font-mono tabular-nums">
        +{changePercent}% vs semana anterior
      </span>
    );
  }
  if (trend === "down") {
    return (
      <span className="text-xs font-medium text-red-600 font-mono tabular-nums">
        -{changePercent}% vs semana anterior
      </span>
    );
  }
  return <span className="text-xs text-stone-400">Sin cambio vs semana anterior</span>;
}

function DemandMeter({ level }) {
  const meta = {
    high:   { width: "w-4/5", bar: "bg-primary-600", dot: "bg-primary-600", label: "Alta" },
    medium: { width: "w-2/5", bar: "bg-amber-600",   dot: "bg-amber-600",   label: "Media" },
    low:    { width: "w-1/6", bar: "bg-stone-300",   dot: "bg-stone-300",   label: "Baja" },
  }[level] || { width: "w-1/6", bar: "bg-stone-300", dot: "bg-stone-300", label: "Baja" };

  return (
    <div className="flex items-center gap-3 flex-1">
      <div className="flex-1 bg-stone-100 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full ${meta.bar} ${meta.width}`} />
      </div>
      <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 w-16 justify-end shrink-0">
        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
        {meta.label}
      </span>
    </div>
  );
}

function HeatCell({ value }) {
  const tone =
    value > 75 ? "bg-primary-700" :
    value > 50 ? "bg-primary-500" :
    value > 25 ? "bg-primary-300" :
    value > 0  ? "bg-primary-100" : "bg-stone-100";
  return <div className={`w-6 h-6 rounded ${tone} shrink-0`} title={`${value}%`} />;
}

export default function AnalyticsPage() {
  const { data: profile, loading } = useProfile();
  const [analytics, setAnalytics] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!loading) {
      if (!profile?.admin) {
        redirect("/");
        return;
      }
      Promise.all([
        fetch("/api/analytics").then(r => r.json()),
        fetch("/api/predictions").then(r => r.json()),
      ]).then(([a, p]) => {
        setAnalytics(a);
        setPredictions(p);
        setLoadingData(false);
      });
    }
  }, [loading, profile]);

  if (loading || loadingData) {
    return (
      <section className="mt-4 max-w-6xl mx-auto">
        <UserTabs isAdmin={true} />
        <div className="py-20 text-center text-sm text-stone-500">
          Cargando analítica...
        </div>
      </section>
    );
  }

  const { kpis, topItems, topCustomers, ordersByHour, paymentBreakdown } = analytics;
  const { trending, hourlyPredictions, heatmap, dayOfWeekData, currentHour, dataQuality } = predictions;

  const activeHours = Array.from({ length: 12 }, (_, i) => i + 11);
  const displayHours = ordersByHour
    .map((count, hour) => ({ hour, count }))
    .filter(({ hour }) => hour >= 10 && hour <= 22);
  const maxHourCount = Math.max(...displayHours.map(h => h.count), 1);

  const paymentLabels = {
    total: "Tarjeta (pago total)",
    advance: "Adelanto 30%",
    cash: "Efectivo",
    card: "Tarjeta (Red Enlace)",
    qr_simple: "QR Simple",
  };

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      <UserTabs isAdmin={true} />

      {/* Page Header + Segmented Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Restaurante Bambú</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            Analítica de demanda
          </h1>
          <div className="flex items-center gap-2 mt-2 text-xs text-stone-500">
            <span className={`w-1.5 h-1.5 rounded-full ${dataQuality.hasEnoughData ? "bg-primary-600" : "bg-amber-600"}`} />
            <span>{dataQuality.message}</span>
            <span className="text-stone-300">·</span>
            <span className="font-mono tabular-nums">{dataQuality.totalOrders} pedidos analizados</span>
          </div>
        </div>

        <div className="inline-flex bg-stone-100 p-1 rounded-lg border border-stone-200/80 self-start sm:self-auto">
          {[
            { id: "overview", label: "Resumen" },
            { id: "predictions", label: "Predicciones" },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 ${
                activeTab === tab.id
                  ? "bg-white text-stone-900 shadow-sm border border-stone-200/60"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: RESUMEN */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 4 Quiet Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Pedidos totales"
              value={kpis.totalOrders}
              sub={`${kpis.todayOrders} hoy · ${kpis.weekOrders} esta semana`}
            />
            <StatCard
              label="Ingresos acumulados"
              value={`Bs ${kpis.totalRevenue}`}
              sub={`Bs ${kpis.todayRevenue} hoy`}
              highlight={true}
            />
            <StatCard
              label="Clientes únicos"
              value={kpis.uniqueCustomers}
              sub="Con al menos un pedido"
            />
            <StatCard
              label="Platos activos"
              value={kpis.totalMenuItems}
              sub="Disponibles en carta"
            />
          </div>

          {/* Primary Asymmetric Grid: Main Chart (2/3) + Ranked List (1/3) */}
          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {/* Hero Chart: Pedidos por hora */}
            <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-stone-200/80 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-base font-medium text-stone-900">Pedidos por hora del día</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Distribución histórica entre las 10:00 y 22:00</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-stone-500 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-primary-600" />
                  Hora actual ({currentHour}:00)
                </span>
              </div>

              <div className="relative h-56 flex items-end gap-2 pt-6 pb-2 border-b border-stone-200">
                {/* Muted horizontal gridlines */}
                <div className="pointer-events-none absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between">
                  <div className="border-t border-dashed border-stone-100 w-full" />
                  <div className="border-t border-dashed border-stone-100 w-full" />
                  <div className="border-t border-dashed border-stone-100 w-full" />
                </div>

                {displayHours.map(({ hour, count }) => {
                  const pct = Math.max((count / maxHourCount) * 100, count > 0 ? 6 : 0);
                  const isCurrent = hour === currentHour;
                  return (
                    <div key={hour} className="relative z-10 flex flex-col items-center justify-end gap-1.5 flex-1 h-full">
                      <span className="text-[11px] font-mono tabular-nums text-stone-500 h-4">
                        {count > 0 ? count : ""}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t transition-colors duration-150 ${
                            isCurrent ? "bg-primary-600" : "bg-stone-300 hover:bg-stone-400"
                          }`}
                          style={{ height: `${pct}%`, minHeight: count > 0 ? "4px" : "0" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-2">
                {displayHours.map(({ hour }) => {
                  const isCurrent = hour === currentHour;
                  return (
                    <div
                      key={hour}
                      className={`flex-1 text-center text-[11px] font-mono tabular-nums ${
                        isCurrent ? "text-primary-700 font-medium" : "text-stone-400"
                      }`}
                    >
                      {hour}h
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ranked List: Platos más pedidos */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80">
              <h2 className="text-base font-medium text-stone-900 mb-1">Platos más pedidos</h2>
              <p className="text-xs text-stone-500 mb-5">Participación por frecuencia</p>

              {topItems.length === 0 ? (
                <p className="text-xs text-stone-400 py-8 text-center">Sin datos registrados</p>
              ) : (
                <div className="space-y-4">
                  {topItems.slice(0, 6).map((item, i) => {
                    const maxCount = topItems[0]?.count || 1;
                    const pct = Math.round((item.count / maxCount) * 100);
                    return (
                      <div key={item.id}>
                        <div className="flex items-baseline justify-between gap-2 mb-1.5">
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="text-xs font-mono text-stone-400 w-4 tabular-nums">
                              {i + 1}.
                            </span>
                            <span className="text-sm text-stone-800 truncate">{item.name}</span>
                          </div>
                          <span className="text-xs font-mono text-stone-500 tabular-nums shrink-0">
                            {item.count}
                          </span>
                        </div>
                        <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${i === 0 ? "bg-primary-600" : "bg-stone-400"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Secondary Row: Day of Week + Customers & Payment Methods */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Pedidos por día de semana */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80">
              <h2 className="text-base font-medium text-stone-900 mb-1">Demanda por día de la semana</h2>
              <p className="text-xs text-stone-500 mb-6">Comparación semanal histórica</p>
              <div className="grid grid-cols-7 gap-3">
                {dayOfWeekData.map((d) => {
                  const max = Math.max(...dayOfWeekData.map(x => x.count), 1);
                  const pct = Math.round((d.count / max) * 100);
                  const isToday = d.name === ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"][new Date().getDay()];
                  return (
                    <div key={d.name} className="flex flex-col items-center gap-2">
                      <span className="text-xs font-mono tabular-nums text-stone-500">{d.count}</span>
                      <div className="w-full bg-stone-100 rounded-md overflow-hidden h-24 flex items-end">
                        <div
                          className={`w-full rounded-t ${isToday ? "bg-primary-600" : "bg-stone-300"}`}
                          style={{ height: `${pct}%`, minHeight: d.count > 0 ? "4px" : "0" }}
                        />
                      </div>
                      <span className={`text-xs font-medium ${isToday ? "text-primary-700" : "text-stone-500"}`}>
                        {d.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clientes frecuentes + Métodos de pago */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80 space-y-6">
              <div>
                <h2 className="text-base font-medium text-stone-900 mb-1">Clientes frecuentes</h2>
                <p className="text-xs text-stone-500 mb-4">Mayor recurrencia de pedidos</p>
                {topCustomers.length === 0 ? (
                  <p className="text-xs text-stone-400">Sin datos registrados</p>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {topCustomers.map((c) => (
                      <div key={c.email} className="py-2 flex items-center justify-between gap-3">
                        <span className="text-sm text-stone-700 truncate">{c.email}</span>
                        <span className="text-xs font-mono text-stone-500 tabular-nums shrink-0">
                          {c.count} {c.count === 1 ? "pedido" : "pedidos"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-stone-100">
                <h3 className="text-sm font-medium text-stone-900 mb-3">Métodos de pago</h3>
                <div className="space-y-2.5">
                  {Object.entries(paymentBreakdown).map(([method, count]) => {
                    const total = Object.values(paymentBreakdown).reduce((s, v) => s + v, 0);
                    const pct = Math.round((count / total) * 100);
                    return (
                      <div key={method} className="flex items-center gap-3">
                        <span className="text-xs text-stone-600 w-36 truncate">
                          {paymentLabels[method] || method}
                        </span>
                        <div className="flex-1 bg-stone-100 rounded-full h-1.5 overflow-hidden">
                          <div className="h-full bg-stone-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-mono text-stone-500 w-10 text-right tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PREDICCIONES */}
      {activeTab === "predictions" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Demanda esperada próximas horas */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80">
              <div className="flex items-baseline justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-medium text-stone-900">Demanda esperada</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Ventana operativa de las próximas 2 horas</p>
                </div>
                <span className="text-xs font-mono text-stone-600 bg-stone-100 px-2.5 py-1 rounded-md tabular-nums shrink-0">
                  {currentHour}:00 – {(currentHour + 2) % 24}:00
                </span>
              </div>

              {hourlyPredictions.length === 0 ? (
                <p className="text-xs text-stone-400 py-8 text-center">
                  Se necesitan al menos 5 pedidos con horario registrado
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {hourlyPredictions.map((item) => (
                    <div key={item.id} className="py-3 flex items-center gap-4">
                      <div className="w-40 min-w-0">
                        <p className="text-sm font-medium text-stone-800 truncate">{item.name}</p>
                        {item.basePrice > 0 && (
                          <p className="text-xs font-mono text-stone-400 tabular-nums">Bs {item.basePrice}</p>
                        )}
                      </div>
                      <DemandMeter level={item.demandLevel} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tendencias */}
            <div className="bg-white rounded-xl p-6 border border-stone-200/80">
              <h2 className="text-base font-medium text-stone-900 mb-0.5">Tendencias de la semana</h2>
              <p className="text-xs text-stone-500 mb-5">Últimos 3 días comparados con los 7 días anteriores</p>

              {trending.length === 0 ? (
                <p className="text-xs text-stone-400 py-8 text-center">Sin suficientes datos de tendencias</p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {trending.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-800 truncate">{item.name}</p>
                        <p className="text-xs text-stone-400 font-mono tabular-nums">
                          {item.recentCount} recientes · {item.olderCount} anteriores
                        </p>
                      </div>
                      <TrendDelta trend={item.trend} changePercent={Math.abs(item.changePercent)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Heatmap */}
          {heatmap.length > 0 && (
            <div className="bg-white rounded-xl p-6 border border-stone-200/80 overflow-x-auto">
              <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-medium text-stone-900">Mapa de calor por hora</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Intensidad de pedidos por plato entre las 11:00 y 22:00</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-stone-400">
                  <span>Menor</span>
                  {[0, 25, 50, 75, 100].map(v => <HeatCell key={v} value={v} />)}
                  <span>Mayor</span>
                </div>
              </div>

              <div className="min-w-[540px]">
                <div className="flex items-center gap-1.5 mb-2 ml-40">
                  {activeHours.map(h => (
                    <div
                      key={h}
                      className={`w-6 text-center text-[11px] font-mono tabular-nums ${
                        h === currentHour ? "text-primary-700 font-medium" : "text-stone-400"
                      }`}
                    >
                      {h}
                    </div>
                  ))}
                </div>

                {heatmap.map((item) => (
                  <div key={item.id} className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-40 text-xs text-stone-600 truncate pr-3 text-right shrink-0">
                      {item.name}
                    </span>
                    {activeHours.map(h => (
                      <HeatCell key={h} value={item.hours[h]} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

'use client';
import {useSession} from "next-auth/react";
import {redirect} from "next/navigation";
import {useEffect, useState} from "react";
import UserTabs from "@/components/layout/UserTabs";
import Image from "next/image";
import toast from "react-hot-toast";

export default function RecompensasPage() {
  const session = useSession();
  const [points, setPoints] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [catalog, setCatalog] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const {status} = session;

  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/rewards')
        .then(res => res.json())
        .then(data => {
          setPoints(data.points || 0);
          setIsAdmin(Boolean(data.admin));
          setCatalog(data.catalog || []);
          setRedemptions(data.redemptions || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else if (status === 'unauthenticated') {
      redirect('/login');
    }
  }, [status]);

  if (loading) {
    return (
      <section className="mt-4 max-w-5xl mx-auto">
        <div className="py-20 text-center text-sm text-stone-500">Cargando recompensas...</div>
      </section>
    );
  }

  async function handleRedeem(reward) {
    if (points < reward.points || redeemingId) {
      toast.error('Puntos insuficientes');
      return;
    }

    setRedeemingId(reward.id);
    try {
      const res = await fetch('/api/rewards', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({rewardId: reward.id}),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'No se pudo completar el canje');
        return;
      }

      setPoints(data.points);
      setRedemptions(prev => [data.redemption, ...prev]);
      toast.success(`Canje registrado: ${reward.name} (${data.redemption.code})`);
    } catch {
      toast.error('Error de conexión al canjear');
    } finally {
      setRedeemingId(null);
    }
  }

  return (
    <section className="mt-4 mb-24 max-w-5xl mx-auto">
      <UserTabs isAdmin={isAdmin} />

      <div className="mb-6">
        <p className="text-xs font-medium text-stone-500 mb-1">Fidelización</p>
        <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
          Bambú Rewards
        </h1>
      </div>

      {/* Points Card — clean warm charcoal surface, no blobs */}
      <div className="bg-stone-900 text-white rounded-2xl p-6 md:p-8 border border-stone-800 flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium text-stone-400 mb-2">Saldo disponible</p>
          <div className="text-4xl md:text-5xl font-medium tracking-tight font-mono tabular-nums">
            {points} <span className="text-base font-sans text-stone-400">pts</span>
          </div>
        </div>
        <p className="text-xs text-stone-400 max-w-xs">
          Acumulas 1 punto por cada Bs 1 consumido en tus pedidos presenciales y en línea.
        </p>
      </div>

      {/* Catalog */}
      <div className="mb-10">
        <h2 className="text-base font-medium text-stone-900 mb-4">Catálogo de premios</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {catalog.map(reward => {
            const canRedeem = points >= reward.points;
            const isBusy = redeemingId === reward.id;
            return (
              <div
                key={reward.id}
                className="bg-white rounded-xl p-5 border border-stone-200/80 flex items-center gap-4"
              >
                <div className="w-16 h-16 bg-stone-50 rounded-lg p-1.5 shrink-0 border border-stone-100">
                  <Image
                    src={reward.image}
                    alt={reward.name}
                    width={64}
                    height={64}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="grow min-w-0">
                  <h3 className="font-medium text-sm text-stone-900 truncate">{reward.name}</h3>
                  <p className="text-xs font-mono text-stone-500 tabular-nums mt-0.5 mb-3">
                    {reward.points} pts
                  </p>
                  <button
                    onClick={() => handleRedeem(reward)}
                    disabled={!canRedeem || isBusy}
                    className={`w-full py-2 rounded-lg text-xs font-medium transition-colors ${
                      canRedeem && !isBusy
                        ? 'bg-primary-600 hover:bg-primary-700 text-white'
                        : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {isBusy ? 'Canjeando...' : canRedeem ? 'Canjear premio' : 'Puntos insuficientes'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Redemption History */}
      <div>
        <h2 className="text-base font-medium text-stone-900 mb-4">Historial de canjes</h2>
        {redemptions.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-xs text-stone-400 border border-stone-200/80">
            Aún no tienes premios canjeados.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200/80 divide-y divide-stone-100">
            {redemptions.map((item) => (
              <div
                key={item._id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-stone-900">{item.rewardName}</p>
                  <p className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                    {new Date(item.createdAt).toLocaleString('es-BO')} · -{item.pointsSpent} pts
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-stone-700 bg-stone-100 px-2.5 py-1 rounded-md border border-stone-200/80">
                    {item.code}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                    <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'DELIVERED' ? 'bg-primary-600' : 'bg-amber-500'}`} />
                    {item.status === 'DELIVERED' ? 'Entregado' : 'Pendiente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

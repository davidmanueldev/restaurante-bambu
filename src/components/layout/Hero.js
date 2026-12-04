import Right from "@/components/icons/Right";
import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero md:mt-6 mb-20">
      <div className="py-8 md:py-16">
        <p className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
          El Alto, La Paz · Todos los días de 11:00 a 22:00
        </p>
        <h1 className="text-4xl md:text-6xl font-medium tracking-tight leading-[1.06] text-stone-900">
          Parrilla al carbón,
          <br />
          <span className="text-primary-700">servida al punto.</span>
        </h1>
        <p className="mt-6 mb-8 text-stone-600 text-base md:text-lg leading-relaxed max-w-lg">
          En The Grill Bambú preparas tu plato eligiendo carnes y guarnición, reservas tu mesa en línea o pides para recoger sin esperas.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/pedidos"
            className="inline-flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-5 py-3 rounded-lg text-sm font-medium transition-colors duration-150 active:scale-[0.98]"
          >
            Armar pedido
            <Right className="w-4 h-4" />
          </Link>
          <Link
            href="/reservations"
            className="inline-flex items-center justify-center gap-2 border border-stone-200 bg-white hover:bg-stone-50 text-stone-800 px-5 py-3 rounded-lg text-sm font-medium transition-colors duration-150 active:scale-[0.98]"
          >
            Reservar mesa
          </Link>
        </div>
      </div>

      <div className="relative hidden md:block h-[460px] w-full rounded-2xl bg-stone-100/80 border border-stone-200/80 overflow-hidden">
        <Image
          src="/carne.png"
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          alt="Corte a la parrilla de Restaurante Bambú"
          className="object-contain p-8"
          priority
        />
      </div>
    </section>
  );
}

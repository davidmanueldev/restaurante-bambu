import Whatsapp from "@/components/icons/Whatsapp";
import Hero from "@/components/layout/Hero";
import HomeMenu from "@/components/layout/HomeMenu";

export default function Home() {
  return (
    <>
      <Hero />
      <HomeMenu />

      <section className="my-20" id="about">
        <div className="bg-stone-900 text-stone-100 rounded-2xl p-8 md:p-14 border border-stone-800">
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div>
              <p className="text-xs font-medium text-stone-400 mb-2">
                Nuestra historia
              </p>
              <h2 className="text-3xl md:text-4xl font-medium tracking-tight leading-tight text-white">
                Cocina al carbón en El Alto
              </h2>
            </div>
            <div className="text-stone-300 text-sm md:text-base leading-relaxed space-y-4">
              <p>
                En <span className="font-medium text-white">The Grill Bambú</span> preparamos cortes de res, pollo al spiedo y broaster al momento, con guarniciones hechas cada día.
              </p>
              <p>
                Puedes reservar mesa antes de llegar, armar tu plato a medida desde la web o acumular puntos en cada compra con Bambú Rewards.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="my-20 py-14 px-6 bg-white rounded-2xl border border-stone-200/80 text-center" id="contact">
        <p className="text-xs font-medium text-stone-500 mb-1">Atención directa</p>
        <h2 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900 mb-3">
          Consultas y pedidos especiales
        </h2>
        <p className="text-stone-500 max-w-lg mx-auto mb-8 text-sm md:text-base">
          Si coordinas un pedido grupal o tienes dudas sobre tu reservación, escríbenos por WhatsApp.
        </p>
        <div className="flex justify-center">
          <a
            className="inline-flex items-center justify-center gap-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm px-6 py-3 rounded-lg transition-colors duration-150"
            href="https://api.whatsapp.com/send?phone=59162294912&text=Hola%2C%20tengo%20una%20consulta%20con%20mi%20pedido"
            target="_blank"
            rel="noreferrer"
          >
            <Whatsapp className="w-5 h-5" />
            <span className="font-mono tabular-nums">+591 62294912</span>
          </a>
        </div>
      </section>
    </>
  );
}

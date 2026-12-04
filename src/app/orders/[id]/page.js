'use client';
import {CartContext, cartProductPrice} from "@/components/AppContext";
import AddressInputs from "@/components/layout/AddressInputs";
import CartProduct from "@/components/menu/CartProduct";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useContext, useEffect, useState} from "react";

const STATUS_LABELS = {
  PENDING:   { label: 'Pendiente',      dot: 'bg-amber-500' },
  PREPARING: { label: 'En preparación', dot: 'bg-[#c2410c]' },
  READY:     { label: 'Listo',          dot: 'bg-primary-600' },
  DELIVERED: { label: 'Entregado',      dot: 'bg-stone-500' },
  CANCELLED: { label: 'Cancelado',      dot: 'bg-red-500' },
};

const PAYMENT_LABELS = {
  qr_simple: 'QR Simple (Bolivia)',
  total: 'Tarjeta (pago total)',
  advance: 'Tarjeta (adelanto 30%)',
  cash: 'Efectivo al recoger',
  card: 'Tarjeta',
};

export default function OrderPage() {
  const {clearCart} = useContext(CartContext);
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const {id} = useParams();

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.href.includes('clear-cart=1')) {
      clearCart();
    }
    if (id) {
      setLoadingOrder(true);
      fetch('/api/orders?_id=' + id)
        .then(res => res.json())
        .then(orderData => {
          setOrder(orderData);
          setLoadingOrder(false);
        })
        .catch(() => setLoadingOrder(false));
    }
  }, [id]);

  let subtotal = 0;
  const products = order?.cartProducts
    ? (Array.isArray(order.cartProducts) ? order.cartProducts : Object.values(order.cartProducts))
    : [];

  for (const product of products) {
    subtotal += cartProductPrice(product) * Number(product.quantity || 1);
  }

  const hasCardFee = order?.paymentMethod === 'total' || order?.paymentMethod === 'advance';
  const fee = hasCardFee ? 5 : 0;
  const statusMeta = STATUS_LABELS[order?.status || 'PENDING'] || STATUS_LABELS.PENDING;

  return (
    <section className="max-w-3xl mx-auto mt-4 mb-24">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">Comprobante de pedido</p>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
            {order?.orderNumber ? `Orden ${order.orderNumber}` : 'Detalle del pedido'}
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Gracias por tu pedido. Te notificaremos cuando esté listo.
          </p>
        </div>
        <Link
          href="/orders"
          className="text-xs font-medium text-stone-600 hover:text-stone-900 border border-stone-200 bg-white px-3.5 py-2 rounded-lg self-start sm:self-auto"
        >
          Ver todos mis pedidos
        </Link>
      </div>

      {loadingOrder && (
        <div className="py-16 text-center text-sm text-stone-500">Cargando pedido...</div>
      )}

      {order && (
        <div className="grid md:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
          <div className="bg-white rounded-xl p-6 border border-stone-200/80">
            <div className="flex flex-wrap items-center gap-3 pb-4 mb-4 border-b border-stone-100 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-stone-800">
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
              <span className="text-stone-300">·</span>
              <span className={order.paid ? 'text-primary-700 font-medium' : 'text-amber-700 font-medium'}>
                {order.paid ? 'Pagado' : 'Pendiente de pago'}
              </span>
              {order.paymentMethod && (
                <>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-500">{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</span>
                </>
              )}
            </div>

            <div>
              {products.map((product, i) => (
                <CartProduct key={product._id || i} product={product} />
              ))}
            </div>

            <div className="pt-4 mt-2 border-t border-stone-100 space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-stone-900">Bs {subtotal}</span>
              </div>
              {fee > 0 && (
                <div className="flex justify-between text-stone-500">
                  <span>Procesamiento tarjeta</span>
                  <span className="font-mono tabular-nums text-stone-900">Bs {fee}</span>
                </div>
              )}
              <div className="flex justify-between font-medium text-stone-900 pt-1.5 border-t border-stone-100">
                <span>Total</span>
                <span className="font-mono tabular-nums">Bs {subtotal + fee}</span>
              </div>
              {order.qrReference && (
                <div className="flex justify-between text-xs text-stone-500 pt-2">
                  <span>Referencia QR</span>
                  <span className="font-mono text-stone-700">{order.qrReference}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-stone-200/80">
            <h2 className="text-sm font-medium text-stone-900 mb-3">Datos de entrega</h2>
            {order.selectedTime && (
              <p className="text-xs text-stone-500 mb-3 tabular-nums">
                Horario programado: <span className="font-medium text-stone-900">{order.selectedTime}</span>
              </p>
            )}
            <AddressInputs disabled={true} addressProps={order} />
          </div>
        </div>
      )}
    </section>
  );
}

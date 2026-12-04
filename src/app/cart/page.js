'use client';
import {CartContext, cartProductPrice} from "@/components/AppContext";
import Trash from "@/components/icons/Trash";
import AddressInputs from "@/components/layout/AddressInputs";
import QrCodeSvg from "@/components/QrCodeSvg";
import {useProfile} from "@/components/UseProfile";
import Image from "next/image";
import {useContext, useEffect, useState} from "react";
import toast from "react-hot-toast";

export default function CartPage() {
  const {cartProducts, removeCartProduct} = useContext(CartContext);
  const [address, setAddress] = useState({});
  const {data: profileData} = useProfile();
  const [timeSlots, setTimeSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('qr_simple'); // 'qr_simple', 'qr_advance', 'total', 'advance', 'cash'
  const [qrModal, setQrModal] = useState(null);
  const [verifyingQr, setVerifyingQr] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.href.includes('canceled=1')) {
        toast.error('El pago no se completó');
      }
    }

    const slots = [];
    let d = new Date();
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15 + 30);
    const end = new Date();
    end.setHours(22, 0, 0, 0);

    if (d.getHours() < 11) {
      d.setHours(11, 30, 0, 0);
    }

    while (d <= end) {
      slots.push(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
      d.setMinutes(d.getMinutes() + 15);
    }
    setTimeSlots(slots.length > 0 ? slots : ['Cerrado por hoy']);
  }, []);

  useEffect(() => {
    if (profileData?.city || profileData?.phone) {
      const {phone, streetAddress, city, postalCode, country} = profileData;
      setAddress({phone, streetAddress, city, postalCode, country});
    }
  }, [profileData]);

  let subtotal = 0;
  for (const p of cartProducts) {
    subtotal += cartProductPrice(p);
  }

  const isLargeOrder = cartProducts.length >= 3;
  const advanceAmount = Math.round(subtotal * 0.3);
  const isAdvanceSelected = paymentMethod === 'advance' || paymentMethod === 'qr_advance';
  const amountToPay = isAdvanceSelected ? advanceAmount : subtotal;
  const processingFee = paymentMethod === 'total' || paymentMethod === 'advance' ? 5 : 0;

  useEffect(() => {
    if (isLargeOrder && paymentMethod === 'cash') {
      setPaymentMethod('qr_advance');
    }
  }, [isLargeOrder, paymentMethod]);

  function handleAddressChange(propName, value) {
    setAddress(prevAddress => ({...prevAddress, [propName]: value}));
  }

  async function proceedToCheckout(ev) {
    ev.preventDefault();
    if (!selectedTime || selectedTime === 'Cerrado por hoy') {
      toast.error('Selecciona un horario de entrega o recogida válido');
      return;
    }

    // 1. QR Simple (Bolivia - Sandbox)
    if (paymentMethod === 'qr_simple' || paymentMethod === 'qr_advance') {
      const promise = fetch('/api/payments/qr', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          address,
          cartProducts,
          selectedTime,
          isLargeOrder,
          isAdvance: paymentMethod === 'qr_advance',
        }),
      }).then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error al generar QR');
        setQrModal(data);
        return data;
      });

      await toast.promise(promise, {
        loading: 'Generando código QR Simple...',
        success: 'Código QR generado',
        error: 'No se pudo generar el código QR',
      });
      return;
    }

    // 2. Efectivo al recoger
    if (paymentMethod === 'cash') {
      const promise = new Promise((resolve, reject) => {
        fetch('/api/orders/checkout', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            address,
            cartProducts,
            selectedTime,
            paymentMethod,
            isLargeOrder,
          }),
        }).then(async (response) => {
          if (response.ok) {
            const order = await response.json();
            resolve();
            window.location = `/orders/${order._id}?clear-cart=1`;
          } else {
            reject();
          }
        });
      });

      await toast.promise(promise, {
        loading: 'Registrando pedido...',
        success: 'Pedido confirmado',
        error: 'Error al registrar pedido',
      });
      return;
    }

    // 3. Tarjeta (Stripe Checkout - Test Mode)
    const promise = new Promise((resolve, reject) => {
      fetch('/api/checkout', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          address,
          cartProducts,
          selectedTime,
          paymentMethod,
          isLargeOrder,
        }),
      }).then(async (response) => {
        if (response.ok) {
          resolve();
          window.location = await response.json();
        } else {
          reject();
        }
      });
    });

    await toast.promise(promise, {
      loading: 'Conectando con pasarela de tarjeta...',
      success: 'Redirigiendo al pago',
      error: 'No se pudo iniciar el pago con tarjeta',
    });
  }

  async function handleVerifyQr() {
    if (!qrModal || verifyingQr) return;
    setVerifyingQr(true);
    try {
      const res = await fetch('/api/payments/qr/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          orderId: qrModal.orderId,
          qrReference: qrModal.qrReference,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        toast.error(data.error || 'No se pudo verificar el pago QR');
        return;
      }

      toast.success(
        data.pointsAwarded > 0
          ? `Pago QR confirmado (+${data.pointsAwarded} pts Bambú Rewards)`
          : 'Pago QR confirmado'
      );
      window.location = `/orders/${qrModal.orderId}?clear-cart=1`;
    } catch {
      toast.error('Error de conexión al verificar el pago');
    } finally {
      setVerifyingQr(false);
    }
  }

  if (cartProducts?.length === 0) {
    return (
      <section className="mt-10 mb-24 max-w-md mx-auto text-center">
        <p className="text-xs font-medium text-stone-500 mb-1">Checkout</p>
        <h1 className="text-2xl font-medium text-stone-900 mb-6">Carrito de compras</h1>
        <div className="bg-white rounded-xl p-8 border border-stone-200">
          <p className="text-sm text-stone-500 mb-5">Tu carrito está vacío.</p>
          <a
            href="/menu"
            className="inline-flex bg-primary-600 hover:bg-primary-700 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
          >
            Explorar menú
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-4 mb-24 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-xs font-medium text-stone-500 mb-1">Checkout</p>
        <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-stone-900">
          Revisa tu pedido
        </h1>
      </div>

      <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
        {/* Left: Cart Items */}
        <div className="bg-white p-6 rounded-xl border border-stone-200/80 space-y-5">
          <h2 className="text-base font-medium text-stone-900">Platos seleccionados</h2>

          <div className="divide-y divide-stone-100">
            {cartProducts.map((product, index) => (
              <div key={index} className="flex gap-4 items-center py-4 first:pt-0 last:pb-0">
                <div className="w-16 h-16 bg-stone-50 rounded-lg p-1.5 shrink-0 border border-stone-100">
                  <Image width={64} height={64} src={product.image || '/carne.png'} alt={product.name} className="w-full h-full object-contain" />
                </div>
                <div className="grow min-w-0">
                  <h3 className="font-medium text-sm text-stone-900 truncate">{product.name}</h3>
                  {product.description && (
                    <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">{product.description}</p>
                  )}
                  {product.size && (
                    <p className="text-xs text-stone-600 mt-0.5">Tamaño: {product.size.name}</p>
                  )}
                  {product.extras?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {product.extras.map(e => (
                        <span key={e._id} className="px-2 py-0.5 bg-stone-100 rounded text-[11px] text-stone-600">
                          {e.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0 flex items-center gap-3">
                  <div className="font-mono font-medium text-sm text-stone-900 tabular-nums">
                    Bs {cartProductPrice(product)}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartProduct(index)}
                    className="!p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    aria-label="Eliminar producto"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-stone-100 space-y-1.5 text-sm">
            <div className="flex justify-between text-stone-500">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-stone-900">Bs {subtotal}</span>
            </div>
            {processingFee > 0 && (
              <div className="flex justify-between text-stone-500">
                <span>Procesamiento tarjeta</span>
                <span className="font-mono tabular-nums text-stone-900">Bs {processingFee}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Checkout Form */}
        <div className="bg-stone-900 p-6 rounded-2xl text-stone-100">
          <h2 className="text-base font-medium text-white mb-5">Entrega y pago</h2>

          <form onSubmit={proceedToCheckout} className="space-y-5">
            <div>
              <label className="!text-stone-300">Horario de recogida</label>
              <select
                value={selectedTime}
                onChange={ev => setSelectedTime(ev.target.value)}
                className="!mb-0 !bg-stone-800 !border-stone-700 !text-white"
                required
              >
                <option value="" disabled>Selecciona un horario</option>
                {timeSlots.map(slot => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>

            <div className="bg-stone-800/60 p-4 rounded-xl border border-stone-800">
              <p className="text-xs font-medium text-stone-300 mb-3">Información de contacto</p>
              <AddressInputs
                addressProps={address}
                setAddressProp={handleAddressChange}
              />
            </div>

            {/* Payment Method */}
            <div>
              <p className="text-xs font-medium text-stone-300 mb-2.5">Método de pago</p>

              {isLargeOrder && (
                <div className="mb-3 bg-amber-950/60 border border-amber-700/50 text-amber-200 px-3.5 py-2.5 rounded-lg text-xs">
                  Pedido grande ({cartProducts.length} platos): requiere pago electrónico o adelanto del 30%.
                </div>
              )}

              <div className="space-y-2">
                <label className={`!flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors !mb-0 ${
                  paymentMethod === 'qr_simple'
                    ? 'border-primary-500 bg-primary-950/50 text-white'
                    : 'border-stone-700 bg-stone-800/40 text-stone-300 hover:border-stone-600'
                }`}>
                  <span className="flex items-center gap-2.5 text-sm font-medium">
                    <input
                      type="radio"
                      name="payment"
                      value="qr_simple"
                      checked={paymentMethod === 'qr_simple'}
                      onChange={() => setPaymentMethod('qr_simple')}
                      className="accent-primary-500"
                    />
                    QR Simple (Bolivia)
                  </span>
                  <span className="text-[11px] font-mono text-primary-300">Sandbox</span>
                </label>

                {isLargeOrder && (
                  <label className={`!flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors !mb-0 ${
                    paymentMethod === 'qr_advance'
                      ? 'border-primary-500 bg-primary-950/50 text-white'
                      : 'border-stone-700 bg-stone-800/40 text-stone-300 hover:border-stone-600'
                  }`}>
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <input
                        type="radio"
                        name="payment"
                        value="qr_advance"
                        checked={paymentMethod === 'qr_advance'}
                        onChange={() => setPaymentMethod('qr_advance')}
                        className="accent-primary-500"
                      />
                      QR Simple — Adelanto 30%
                    </span>
                    <span className="text-[11px] font-mono text-stone-400 tabular-nums">Bs {advanceAmount}</span>
                  </label>
                )}

                <label className={`!flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors !mb-0 ${
                  paymentMethod === 'total'
                    ? 'border-primary-500 bg-primary-950/50 text-white'
                    : 'border-stone-700 bg-stone-800/40 text-stone-300 hover:border-stone-600'
                }`}>
                  <span className="flex items-center gap-2.5 text-sm font-medium">
                    <input
                      type="radio"
                      name="payment"
                      value="total"
                      checked={paymentMethod === 'total'}
                      onChange={() => setPaymentMethod('total')}
                      className="accent-primary-500"
                    />
                    Tarjeta de crédito / débito
                  </span>
                  <span className="text-[11px] font-mono text-stone-400">Test</span>
                </label>

                {isLargeOrder && (
                  <label className={`!flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors !mb-0 ${
                    paymentMethod === 'advance'
                      ? 'border-primary-500 bg-primary-950/50 text-white'
                      : 'border-stone-700 bg-stone-800/40 text-stone-300 hover:border-stone-600'
                  }`}>
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <input
                        type="radio"
                        name="payment"
                        value="advance"
                        checked={paymentMethod === 'advance'}
                        onChange={() => setPaymentMethod('advance')}
                        className="accent-primary-500"
                      />
                      Tarjeta — Adelanto 30%
                    </span>
                    <span className="text-[11px] font-mono text-stone-400 tabular-nums">Bs {advanceAmount}</span>
                  </label>
                )}

                {!isLargeOrder && (
                  <label className={`!flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors !mb-0 ${
                    paymentMethod === 'cash'
                      ? 'border-primary-500 bg-primary-950/50 text-white'
                      : 'border-stone-700 bg-stone-800/40 text-stone-300 hover:border-stone-600'
                  }`}>
                    <input
                      type="radio"
                      name="payment"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={() => setPaymentMethod('cash')}
                      className="accent-primary-500"
                    />
                    <span className="text-sm font-medium">Efectivo al recoger</span>
                  </label>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-stone-800">
              <div className="flex justify-between items-baseline mb-4">
                <span className="text-xs text-stone-400">Monto a pagar ahora</span>
                <span className="text-2xl font-medium font-mono tabular-nums text-white">
                  Bs {amountToPay + processingFee}
                </span>
              </div>
              <button
                type="submit"
                className="w-full bg-primary-600 hover:bg-primary-500 text-white font-medium py-3 rounded-lg transition-colors"
              >
                {paymentMethod === 'qr_simple' || paymentMethod === 'qr_advance'
                  ? 'Generar código QR Simple'
                  : 'Confirmar pedido'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* QR Simple Sandbox Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-stone-200 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary-600" />
                  <h3 className="text-base font-medium text-stone-900">QR Simple · Bolivia</h3>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Escanea desde tu app bancaria o verifica el pago en modo sandbox.
                </p>
              </div>
              <span className="text-[11px] font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200 shrink-0">
                Sandbox
              </span>
            </div>

            <div className="bg-[#faf9f6] rounded-xl p-5 border border-stone-200/80 text-center space-y-3">
              <QrCodeSvg value={qrModal.payload} size={200} />
              <div>
                <p className="text-xs text-stone-500">Monto a pagar</p>
                <p className="text-2xl font-medium font-mono tabular-nums text-stone-900">
                  Bs {qrModal.amount}
                </p>
              </div>
            </div>

            <div className="text-xs text-stone-600 space-y-1.5 border-t border-b border-stone-100 py-3 tabular-nums">
              <div className="flex justify-between">
                <span className="text-stone-400">Comercio</span>
                <span className="font-medium text-stone-900">Restaurante Bambú</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Orden</span>
                <span className="font-mono text-stone-900">{qrModal.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Referencia</span>
                <span className="font-mono text-stone-900">{qrModal.qrReference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Vigencia</span>
                <span className="text-stone-700">30 minutos</span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setQrModal(null)}
                disabled={verifyingQr}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium border border-stone-200 text-stone-700 hover:bg-stone-50"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={handleVerifyQr}
                disabled={verifyingQr}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white"
              >
                {verifyingQr ? 'Verificando...' : 'Verificar pago QR'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

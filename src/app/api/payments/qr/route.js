import {authOptions} from "@/app/api/auth/[...nextauth]/route";
import {calculateOrderTotal} from "@/libs/rewards";
import {Order} from "@/models/Order";
import mongoose from "mongoose";
import {getServerSession} from "next-auth";

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const {cartProducts, address, selectedTime, isLargeOrder, isAdvance = false} = await req.json();
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email || address?.email || 'cliente@bambu.bo';

  if (!Array.isArray(cartProducts) || cartProducts.length === 0) {
    return Response.json({error: 'El carrito está vacío'}, {status: 400});
  }

  const subtotal = calculateOrderTotal(cartProducts);
  const amount = isAdvance && isLargeOrder ? Math.round(subtotal * 0.3) : subtotal;
  const orderNumber = `BMB-${Date.now().toString().slice(-5)}`;
  const qrReference = `QR-BOB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  const orderDoc = await Order.create({
    orderNumber,
    userEmail,
    ...address,
    cartProducts,
    selectedTime,
    paymentMethod: 'qr_simple',
    advanceAmount: isAdvance && isLargeOrder ? amount : undefined,
    qrReference,
    orderType: 'TAKEOUT',
    status: 'PENDING',
    total: subtotal,
    paid: false,
  });

  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  return Response.json({
    orderId: orderDoc._id.toString(),
    orderNumber,
    qrReference,
    amount,
    total: subtotal,
    currency: 'BOB',
    expiresAt,
    payload: `BO.QRSIMPLE|BAMBU|${qrReference}|BOB|${amount}|${orderNumber}`,
  }, {status: 201});
}

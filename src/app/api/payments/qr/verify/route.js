import {awardPointsForOrder, calculateOrderTotal} from "@/libs/rewards";
import {Order} from "@/models/Order";
import mongoose from "mongoose";

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const {orderId, qrReference} = await req.json();
  if (!orderId || !qrReference) {
    return Response.json({error: 'Faltan datos de verificación QR'}, {status: 400});
  }

  const order = await Order.findById(orderId);
  if (!order || (order.qrReference && order.qrReference !== qrReference)) {
    return Response.json({error: 'Referencia QR no encontrada'}, {status: 404});
  }

  let pointsAwarded = 0;
  if (!order.paid) {
    order.paid = true;
    await order.save();

    if (order.userEmail) {
      const total = order.total || calculateOrderTotal(order.cartProducts);
      pointsAwarded = await awardPointsForOrder(order.userEmail, total);
    }
  }

  return Response.json({
    verified: true,
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    qrReference: order.qrReference,
    pointsAwarded,
  });
}

import {awardPointsForOrder, calculateOrderTotal} from "@/libs/rewards";
import {Order} from "@/models/Order";
import mongoose from "mongoose";

const stripe = require('stripe')(process.env.STRIPE_SK);

export async function POST(req) {
  const sig = req.headers.get('stripe-signature');
  let event;

  try {
    const reqBuffer = await req.text();
    const signSecret = process.env.STRIPE_SIGN_SECRET;
    event = stripe.webhooks.constructEvent(reqBuffer, sig, signSecret);
  } catch (e) {
    console.error('stripe error', e);
    return Response.json(e, {status: 400});
  }

  if (event.type === 'checkout.session.completed') {
    await mongoose.connect(process.env.MONGO_URL);
    const orderId = event?.data?.object?.metadata?.orderId;
    const isPaid = event?.data?.object?.payment_status === 'paid';
    if (isPaid && orderId) {
      const order = await Order.findByIdAndUpdate(orderId, {paid: true}, {new: true});
      if (order?.userEmail) {
        const total = order.total || calculateOrderTotal(order.cartProducts);
        await awardPointsForOrder(order.userEmail, total);
      }
    }
  }

  return Response.json('ok', {status: 200});
}

import {authOptions} from "@/app/api/auth/[...nextauth]/route";
import {awardPointsForOrder, calculateOrderTotal} from "@/libs/rewards";
import {Order} from "@/models/Order";
import mongoose from "mongoose";
import {getServerSession} from "next-auth";

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const {cartProducts, address, selectedTime, paymentMethod} = await req.json();
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;

  const total = calculateOrderTotal(cartProducts);
  const orderNumber = `BMB-${Date.now().toString().slice(-5)}`;

  const orderDoc = await Order.create({
    orderNumber,
    userEmail,
    ...address,
    cartProducts,
    selectedTime,
    paymentMethod,
    orderType: 'TAKEOUT',
    status: 'PENDING',
    total,
    paid: false,
  });

  if (userEmail && total > 0) {
    await awardPointsForOrder(userEmail, total);
  }

  return Response.json(orderDoc);
}

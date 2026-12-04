import {authOptions, isAdmin} from "@/app/api/auth/[...nextauth]/route";
import {awardPointsForOrder, calculateOrderTotal} from "@/libs/rewards";
import {Order} from "@/models/Order";
import mongoose from "mongoose";
import {getServerSession} from "next-auth";

export async function GET(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  const admin = await isAdmin();

  const url = new URL(req.url);
  const _id = url.searchParams.get('_id');
  if (_id) {
    return Response.json(await Order.findById(_id));
  }

  if (admin) {
    return Response.json(await Order.find().sort({createdAt: 1}));
  }

  if (userEmail) {
    return Response.json(await Order.find({userEmail}).sort({createdAt: 1}));
  }

  return Response.json([]);
}

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const admin = await isAdmin();
  if (!admin) {
    return Response.json({error: 'No autorizado'}, {status: 403});
  }

  const session = await getServerSession(authOptions);
  const body = await req.json();
  const {
    cartProducts = [],
    orderType = 'DINE_IN',
    tableNumber = null,
    paymentMethod = 'cash',
    paid = false,
    customerEmail = '',
    notes = '',
  } = body;

  if (!Array.isArray(cartProducts) || cartProducts.length === 0) {
    return Response.json({error: 'Agrega al menos un producto a la comanda.'}, {status: 400});
  }

  const total = calculateOrderTotal(cartProducts);
  const orderNumber = `POS-${Date.now().toString().slice(-5)}`;
  const targetEmail = customerEmail?.trim() || session?.user?.email || 'pos@bambu.bo';

  const orderDoc = await Order.create({
    orderNumber,
    userEmail: targetEmail,
    cartProducts,
    orderType,
    tableNumber: orderType === 'DINE_IN' && tableNumber ? Number(tableNumber) : undefined,
    paymentMethod,
    paid: Boolean(paid),
    status: 'PENDING',
    notes: notes.trim(),
    total,
  });

  if (customerEmail?.trim() && paid && total > 0) {
    await awardPointsForOrder(customerEmail.trim(), total);
  }

  return Response.json(orderDoc, {status: 201});
}

export async function PATCH(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const admin = await isAdmin();
  if (!admin) {
    return Response.json({error: 'No autorizado'}, {status: 403});
  }

  const {_id, status, paid} = await req.json();
  if (!_id) {
    return Response.json({error: 'ID de pedido requerido'}, {status: 400});
  }

  const update = {};
  const validStatuses = ['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'];
  if (status && validStatuses.includes(status)) {
    update.status = status;
  }
  if (typeof paid === 'boolean') {
    update.paid = paid;
  }

  const updated = await Order.findByIdAndUpdate(_id, update, {new: true});
  if (!updated) {
    return Response.json({error: 'Pedido no encontrado'}, {status: 404});
  }

  return Response.json(updated);
}

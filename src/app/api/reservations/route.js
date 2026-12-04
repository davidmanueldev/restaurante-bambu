import {authOptions, isAdmin} from "@/app/api/auth/[...nextauth]/route";
import {Reservation} from "@/models/Reservation";
import {Table} from "@/models/Table";
import mongoose from "mongoose";
import {getServerSession} from "next-auth";

export async function GET(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  const admin = await isAdmin();

  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');

  if (scope === 'all' && admin) {
    const reservations = await Reservation.find()
      .sort({ date: -1, timeSlot: -1, createdAt: -1 })
      .lean();
    return Response.json(reservations);
  }

  if (userEmail) {
    const reservations = await Reservation.find({ userEmail })
      .sort({ date: -1, timeSlot: -1, createdAt: -1 })
      .lean();
    return Response.json(reservations);
  }

  return Response.json([]);
}

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const body = await req.json();
  const {
    tableId,
    date,
    timeSlot,
    partySize,
    customerName,
    phone,
    email,
    notes = '',
  } = body;

  const userEmail = session?.user?.email || email?.trim();

  if (!tableId || !date || !timeSlot || !partySize || !customerName?.trim() || !phone?.trim() || !userEmail) {
    return Response.json(
      { error: 'Por favor completa todos los campos requeridos (mesa, fecha, hora, personas, nombre, teléfono y correo).' },
      { status: 400 }
    );
  }

  const table = await Table.findById(tableId);
  if (!table || !table.active) {
    return Response.json({ error: 'La mesa seleccionada no está disponible.' }, { status: 404 });
  }

  if (Number(partySize) > table.capacity) {
    return Response.json(
      { error: `La Mesa #${table.number} tiene capacidad máxima para ${table.capacity} personas.` },
      { status: 400 }
    );
  }

  // Validación de conflicto de horario
  const conflict = await Reservation.findOne({
    tableId: table._id,
    date,
    timeSlot,
    status: { $in: ['PENDING', 'CONFIRMED'] },
  });

  if (conflict) {
    return Response.json(
      { error: `La Mesa #${table.number} ya está reservada para el ${date} a las ${timeSlot}. Por favor elige otra mesa u horario.` },
      { status: 409 }
    );
  }

  const reservationCode = `RES-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-3)}`;

  const reservation = await Reservation.create({
    reservationCode,
    userEmail,
    customerName: customerName.trim(),
    phone: phone.trim(),
    tableId: table._id,
    tableNumber: table.number,
    date,
    timeSlot,
    partySize: Number(partySize),
    status: 'PENDING',
    notes: notes.trim(),
  });

  return Response.json(reservation, { status: 201 });
}

export async function PATCH(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  const admin = await isAdmin();

  if (!userEmail) {
    return Response.json({ error: 'No autenticado' }, { status: 401 });
  }

  const { _id, status } = await req.json();
  const validStatuses = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];
  if (!_id || !validStatuses.includes(status)) {
    return Response.json({ error: 'Datos de actualización inválidos' }, { status: 400 });
  }

  const reservation = await Reservation.findById(_id);
  if (!reservation) {
    return Response.json({ error: 'Reservación no encontrada' }, { status: 404 });
  }

  if (!admin) {
    if (reservation.userEmail !== userEmail || status !== 'CANCELLED') {
      return Response.json({ error: 'No autorizado' }, { status: 403 });
    }
  }

  reservation.status = status;
  await reservation.save();

  return Response.json(reservation);
}

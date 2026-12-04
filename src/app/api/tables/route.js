import {isAdmin} from "@/app/api/auth/[...nextauth]/route";
import {Reservation} from "@/models/Reservation";
import {ensureDefaultTables, Table} from "@/models/Table";
import mongoose from "mongoose";

export async function GET(req) {
  await mongoose.connect(process.env.MONGO_URL);
  await ensureDefaultTables();

  const url = new URL(req.url);
  const date = url.searchParams.get('date');
  const timeSlot = url.searchParams.get('timeSlot');
  const includeInactive = url.searchParams.get('all') === '1';

  const filter = includeInactive ? {} : { active: true };
  const tables = await Table.find(filter).sort({ number: 1 }).lean();

  if (date && timeSlot) {
    const busyReservations = await Reservation.find({
      date,
      timeSlot,
      status: { $in: ['PENDING', 'CONFIRMED'] },
    }).lean();

    const busyTableIds = new Set(busyReservations.map(r => r.tableId.toString()));

    return Response.json(
      tables.map(t => ({
        ...t,
        available: !busyTableIds.has(t._id.toString()),
      }))
    );
  }

  return Response.json(tables.map(t => ({ ...t, available: true })));
}

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);
  if (!(await isAdmin())) {
    return Response.json({ error: 'No autorizado' }, { status: 403 });
  }

  const { number, capacity, location } = await req.json();
  if (!number || !capacity) {
    return Response.json({ error: 'Número y capacidad son requeridos' }, { status: 400 });
  }

  const existing = await Table.findOne({ number: Number(number) });
  if (existing) {
    return Response.json({ error: `La mesa #${number} ya existe` }, { status: 409 });
  }

  const table = await Table.create({
    number: Number(number),
    capacity: Number(capacity),
    location: location || 'Salón Principal',
    active: true,
  });

  return Response.json(table, { status: 201 });
}

export async function PUT(req) {
  await mongoose.connect(process.env.MONGO_URL);
  if (!(await isAdmin())) {
    return Response.json({ error: 'No autorizado' }, { status: 403 });
  }

  const { _id, capacity, location, active } = await req.json();
  const updated = await Table.findByIdAndUpdate(
    _id,
    { capacity: Number(capacity), location, active },
    { new: true }
  );

  return Response.json(updated);
}

export async function DELETE(req) {
  await mongoose.connect(process.env.MONGO_URL);
  if (!(await isAdmin())) {
    return Response.json({ error: 'No autorizado' }, { status: 403 });
  }

  const url = new URL(req.url);
  const _id = url.searchParams.get('_id');
  if (_id) {
    await Table.deleteOne({ _id });
  }
  return Response.json({ ok: true });
}

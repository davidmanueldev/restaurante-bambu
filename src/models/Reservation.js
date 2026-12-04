import mongoose, {model, models, Schema} from "mongoose";

const ReservationSchema = new Schema({
  reservationCode: {type: String, required: true, unique: true},
  userEmail: {type: String, required: true, index: true},
  customerName: {type: String, required: true},
  phone: {type: String, required: true},
  tableId: {type: mongoose.Types.ObjectId, ref: 'Table', required: true},
  tableNumber: {type: Number, required: true},
  date: {type: String, required: true, index: true}, // YYYY-MM-DD
  timeSlot: {type: String, required: true},          // HH:mm
  partySize: {type: Number, required: true, min: 1},
  status: {
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'],
    default: 'PENDING',
  },
  notes: {type: String, default: ''},
}, {timestamps: true});

export const Reservation = models?.Reservation || model('Reservation', ReservationSchema);

import {model, models, Schema} from "mongoose";

const OrderSchema = new Schema({
  orderNumber: String,
  userEmail: String,
  phone: String,
  streetAddress: String,
  postalCode: String,
  city: String,
  country: String,
  cartProducts: Object,
  selectedTime: String,
  paymentMethod: String,
  advanceAmount: Number,
  qrReference: String,
  orderType: {
    type: String,
    enum: ['DINE_IN', 'TAKEOUT'],
    default: 'TAKEOUT',
  },
  tableNumber: Number,
  status: {
    type: String,
    enum: ['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'],
    default: 'PENDING',
  },
  notes: String,
  total: Number,
  paid: {type: Boolean, default: false},
}, {timestamps: true});

export const Order = models?.Order || model('Order', OrderSchema);

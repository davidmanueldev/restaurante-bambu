import {model, models, Schema} from "mongoose";

const TableSchema = new Schema({
  number: {type: Number, required: true, unique: true},
  capacity: {type: Number, required: true, min: 1},
  location: {type: String, default: 'Salón Principal'},
  active: {type: Boolean, default: true},
}, {timestamps: true});

export const Table = models?.Table || model('Table', TableSchema);

const DEFAULT_TABLES = [
  { number: 1, capacity: 2, location: 'Salón Principal', active: true },
  { number: 2, capacity: 2, location: 'Salón Principal', active: true },
  { number: 3, capacity: 4, location: 'Salón Principal', active: true },
  { number: 4, capacity: 4, location: 'Salón Principal', active: true },
  { number: 5, capacity: 4, location: 'Terraza', active: true },
  { number: 6, capacity: 6, location: 'Terraza', active: true },
  { number: 7, capacity: 6, location: 'Zona VIP', active: true },
  { number: 8, capacity: 8, location: 'Zona VIP', active: true },
];

export async function ensureDefaultTables() {
  const count = await Table.countDocuments();
  if (count === 0) {
    await Table.insertMany(DEFAULT_TABLES);
  }
}

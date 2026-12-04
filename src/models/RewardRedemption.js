import {model, models, Schema} from "mongoose";

const RewardRedemptionSchema = new Schema({
  userEmail: {type: String, required: true, index: true},
  rewardId: {type: Number, required: true},
  rewardName: {type: String, required: true},
  pointsSpent: {type: Number, required: true},
  code: {type: String, required: true, unique: true},
  status: {
    type: String,
    enum: ['PENDING', 'DELIVERED'],
    default: 'PENDING',
  },
}, {timestamps: true});

export const RewardRedemption = models?.RewardRedemption || model('RewardRedemption', RewardRedemptionSchema);
